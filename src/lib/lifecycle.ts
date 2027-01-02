// Everything that moves a fax from "paid" to "delivered" or "failed + refunded".
// Each step is safe to run twice (webhooks and page reloads can repeat), so a
// fax is never sent or refunded twice.
import type { Fax } from "@prisma/client";
import { prisma } from "./db";
import { MAX_ATTEMPTS, UNPAID_DOCUMENT_LIFETIME_MS, appUrl, faxProviderName, stripeEnabled } from "./config";
import { getProvider } from "./fax";
import { mockOutcome } from "./fax/mock";
import { findTelnyxFax, telnyxOutcome } from "./fax/telnyx";
import { RETRYABLE_REASONS } from "./fax/types";
import { refundPayment } from "./payments";
import { alertOwner, emailDelivered, emailFailed, emailSending } from "./email";

const RETRY_DELAY_MS = faxProviderName() === "mock" ? 3000 : 2 * 60 * 1000; // wait before redialing a busy line

export async function logEvent(faxId: string, type: string, detail?: string) {
  await prisma.faxEvent.create({ data: { faxId, type, detail: detail?.slice(0, 1000) } });
}

/** Called once payment is confirmed (Stripe webhook, return page, or simulated pay). */
export async function markPaidAndSend(token: string, payment: { sessionId?: string; paymentIntent?: string | null }) {
  const claimed = await prisma.fax.updateMany({
    where: { token, status: "DRAFT" },
    data: {
      status: "PAID",
      paidAt: new Date(),
      stripeSessionId: payment.sessionId ?? undefined,
      stripePaymentIntent: payment.paymentIntent ?? undefined,
    },
  });
  if (claimed.count === 0) {
    // Usually a repeat notification. If it's a different payment, they paid twice.
    await refundDuplicate(token, payment.paymentIntent);
    return;
  }
  const fax = await prisma.fax.findUniqueOrThrow({ where: { token } });
  await logEvent(fax.id, "paid", payment.paymentIntent ? `payment ${payment.paymentIntent}` : "simulated payment");
  if (!fax.pdf) {
    await failExpired(fax.id);
    return;
  }
  await emailSending(fax);
  await dispatch(fax.id);
}

/** Paid after the unpaid document was cleaned up (checkout left open too long). */
async function failExpired(faxId: string) {
  const failed = await prisma.fax.updateMany({
    where: { id: faxId, status: "PAID", pdf: null },
    data: { status: "FAILED", failedAt: new Date(), failureReason: "expired" },
  });
  if (!failed.count) return;
  await logEvent(faxId, "failed", "expired");
  await refund(faxId);
  await emailFailed(await prisma.fax.findUniqueOrThrow({ where: { id: faxId } }));
}

/** Gives back a second payment for a fax that was already paid for (two checkout tabs, for example). */
async function refundDuplicate(token: string, paymentIntent?: string | null) {
  if (!paymentIntent || !stripeEnabled()) return;
  const fax = await prisma.fax.findUnique({ where: { token } });
  if (!fax?.stripePaymentIntent || fax.stripePaymentIntent === paymentIntent) return;
  if (await prisma.faxEvent.findFirst({ where: { faxId: fax.id, type: "duplicate_refunded", detail: paymentIntent } })) return;
  try {
    await refundPayment(paymentIntent);
    await logEvent(fax.id, "duplicate_refunded", paymentIntent);
  } catch (err) {
    await logEvent(fax.id, "refund_error", `duplicate ${paymentIntent}: ${err instanceof Error ? err.message : String(err)}`);
    await alertOwner(fax, "second payment not refunded", `This customer paid twice and the extra payment (${paymentIntent}) couldn't be refunded. Stripe's webhook will retry; check it in Stripe.`);
    throw err; // makes the webhook answer with an error, so Stripe sends it again later
  }
}

/** Deletes the document from uploads that were never paid for. Runs hourly (see instrumentation-node.ts). */
export async function purgeAbandonedDrafts(): Promise<number> {
  const { count } = await prisma.fax.updateMany({
    where: { status: "DRAFT", pdf: { not: null }, createdAt: { lt: new Date(Date.now() - UNPAID_DOCUMENT_LIFETIME_MS) } },
    data: { pdf: null },
  });
  return count;
}

/** Hands the PDF to the fax line for one attempt. */
export async function dispatch(faxId: string) {
  // Claim this attempt so two requests can't dial at the same time.
  const fax = await prisma.fax.findUnique({ where: { id: faxId } });
  if (!fax || !fax.pdf) return;
  const claimed = await prisma.fax.updateMany({
    where: {
      id: faxId,
      OR: [{ status: "PAID" }, { status: "SENDING", providerFaxId: null, nextAttemptAt: { lte: new Date() } }],
    },
    data: { status: "SENDING", nextAttemptAt: null, attempts: { increment: 1 }, sentAt: new Date() },
  });
  if (claimed.count === 0) return;

  const provider = getProvider();
  try {
    const { providerFaxId } = await provider.send({
      to: fax.toNumber,
      mediaUrl: `${appUrl()}/api/media/${fax.mediaToken}`,
    });
    await prisma.fax.update({ where: { id: faxId }, data: { providerFaxId, provider: provider.name } });
    await logEvent(faxId, "sending", `attempt ${fax.attempts + 1} via ${provider.name} (${providerFaxId})`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await logEvent(faxId, "send_error", msg);
    await handleFailure(faxId, "send_error");
  }
}

/** A delivery report from the fax line. Ignores reports about older attempts. */
export async function applyProviderResult(
  providerFaxId: string,
  result: { status: "delivered"; pageCount?: number } | { status: "failed"; reason: string },
) {
  const fax = await prisma.fax.findUnique({ where: { providerFaxId } });
  if (!fax || fax.status !== "SENDING") return;

  if (result.status === "delivered") {
    const done = await prisma.fax.updateMany({
      where: { id: fax.id, status: "SENDING", providerFaxId },
      data: { status: "DELIVERED", deliveredAt: new Date(), pdf: null, failureReason: null },
    });
    if (done.count) {
      await logEvent(fax.id, "delivered", result.pageCount ? `${result.pageCount} pages` : undefined);
      await emailDelivered(await prisma.fax.findUniqueOrThrow({ where: { id: fax.id } }));
    }
    return;
  }
  await logEvent(fax.id, "attempt_failed", result.reason);
  await handleFailure(fax.id, result.reason);
}

async function handleFailure(faxId: string, reason: string) {
  const fax = await prisma.fax.findUnique({ where: { id: faxId } });
  if (!fax || fax.status !== "SENDING") return;

  if (RETRYABLE_REASONS.has(reason) && fax.attempts < MAX_ATTEMPTS) {
    const nextAttemptAt = new Date(Date.now() + RETRY_DELAY_MS);
    const scheduled = await prisma.fax.updateMany({
      where: { id: faxId, status: "SENDING", attempts: fax.attempts, providerFaxId: fax.providerFaxId, nextAttemptAt: null },
      data: { providerFaxId: null, failureReason: reason, nextAttemptAt },
    });
    if (!scheduled.count) return; // another report of the same failure got here first
    await logEvent(faxId, "retry_scheduled", `${reason}; retrying at ${nextAttemptAt.toISOString()}`);
    // Retry in the background; sweepStuck also picks it up if the server restarted.
    setTimeout(() => void dispatch(faxId).catch(() => {}), RETRY_DELAY_MS + 250);
    return;
  }

  const failed = await prisma.fax.updateMany({
    where: { id: faxId, status: "SENDING" },
    data: { status: "FAILED", failedAt: new Date(), failureReason: reason, pdf: null, providerFaxId: null, nextAttemptAt: null },
  });
  if (failed.count) {
    await logEvent(faxId, "failed", reason);
    await refund(faxId);
    await emailFailed(await prisma.fax.findUniqueOrThrow({ where: { id: faxId } }));
  }
}

/** Refunds a failed fax. Simulated payments are "refunded" instantly. */
export async function refund(faxId: string) {
  const fax = await prisma.fax.findUnique({ where: { id: faxId } });
  if (!fax || fax.refundedAt || fax.status !== "FAILED") return;
  try {
    let refundId = "simulated";
    if (fax.stripePaymentIntent && stripeEnabled()) refundId = await refundPayment(fax.stripePaymentIntent);
    await prisma.fax.update({ where: { id: faxId }, data: { refundedAt: new Date(), refundId } });
    await logEvent(faxId, "refunded", refundId);
  } catch (err) {
    // refundedAt stays empty, so sweepStuck tries again every hour.
    const msg = err instanceof Error ? err.message : String(err);
    await logEvent(faxId, "refund_error", msg);
    await alertOwner(fax, "refund failed", `A fax failed and its refund didn't go through: ${msg}\nWe retry every hour. You can also refund it in Stripe.`);
  }
}

const MINUTE = 60 * 1000;
let sweeping = false;

/**
 * Finishes paid faxes that got stuck: the server restarted at a bad moment, the
 * fax line's report never arrived, or a refund failed. Runs every minute (see
 * instrumentation-node.ts). Nothing here sends twice: dispatch() claims each attempt.
 */
export async function sweepStuck(): Promise<void> {
  if (sweeping) return;
  sweeping = true;
  try {
    const ago = (ms: number) => new Date(Date.now() - ms);
    const faxes = await prisma.fax.findMany({
      where: {
        paidAt: { gte: ago(30 * 24 * 60 * MINUTE) },
        OR: [
          { status: "PAID", paidAt: { lt: ago(2 * MINUTE) } },
          { status: "SENDING", nextAttemptAt: { lt: ago(10 * 1000) } },
          { status: "SENDING", nextAttemptAt: null, sentAt: { lt: ago(5 * MINUTE) } },
          { status: "FAILED", refundedAt: null, failedAt: { lt: ago(2 * MINUTE) } },
        ],
      },
      select: { id: true }, // documents are loaded one at a time below
      orderBy: { paidAt: "asc" },
      take: 50,
    });
    for (const { id } of faxes) {
      try {
        const fax = await prisma.fax.findUnique({ where: { id } });
        if (fax) await unstick(fax);
      } catch (err) {
        console.error(`sweep: fax ${id} still stuck`, err);
      }
      await alertIfVeryLate(id);
    }
  } finally {
    sweeping = false;
  }
}

async function unstick(fax: Fax) {
  if (fax.status === "PAID") {
    await dispatch(fax.id);
    await failExpired(fax.id); // only does anything if the document is gone
    return;
  }
  if (fax.status === "FAILED") {
    const lastError = await prisma.faxEvent.findFirst({
      where: { faxId: fax.id, type: "refund_error" },
      orderBy: { createdAt: "desc" },
    });
    if (!lastError || Date.now() - lastError.createdAt.getTime() > 60 * MINUTE) await refund(fax.id);
    return;
  }
  if (fax.nextAttemptAt) {
    await dispatch(fax.id);
    return;
  }
  if (fax.provider === "mock" && fax.providerFaxId) {
    await catchUp(fax);
    return;
  }
  if (fax.providerFaxId) {
    // No report after five minutes: ask the fax line directly.
    const outcome = await telnyxOutcome(fax.providerFaxId);
    if (outcome) await applyProviderResult(fax.providerFaxId, outcome);
    return;
  }
  // We started an attempt but never saved its id. Wait long enough that the
  // request can't still be running, then find out whether it reached the line.
  if (!fax.sentAt || Date.now() - fax.sentAt.getTime() < 10 * MINUTE) return;
  const found =
    faxProviderName() === "telnyx"
      ? await findTelnyxFax(fax.toNumber, fax.mediaToken, new Date(fax.sentAt.getTime() - 5000))
      : null;
  if (found) {
    await prisma.fax.updateMany({
      where: { id: fax.id, status: "SENDING", providerFaxId: null, attempts: fax.attempts },
      data: { providerFaxId: found, provider: "telnyx" },
    });
    await logEvent(fax.id, "sending", `found attempt ${fax.attempts} on the fax line (${found})`);
    return;
  }
  await logEvent(fax.id, "send_error", "the server stopped before the fax line got it");
  await handleFailure(fax.id, "send_error");
}

/** An hour after paying, a fax should be finished. If not, a person should look. */
async function alertIfVeryLate(faxId: string) {
  const fax = await prisma.fax.findUnique({ where: { id: faxId } });
  if (!fax || (fax.status !== "PAID" && fax.status !== "SENDING")) return;
  if (!fax.paidAt || Date.now() - fax.paidAt.getTime() < 60 * MINUTE) return;
  await alertOwner(fax, "fax stuck for over an hour", "This fax was paid for over an hour ago and still isn't delivered or refunded. Look it up in Telnyx, and refund it in Stripe if it didn't go through.");
}

/**
 * Run whenever someone checks a fax's status: catches up retries that were
 * due (e.g. after a server restart) and moves simulated faxes along.
 */
export async function catchUp(fax: Fax): Promise<void> {
  if (fax.status !== "SENDING") return;
  if (!fax.providerFaxId && fax.nextAttemptAt && fax.nextAttemptAt <= new Date()) {
    await dispatch(fax.id);
    return;
  }
  if (fax.provider === "mock" && fax.providerFaxId && fax.sentAt) {
    const outcome = mockOutcome(fax.toNumber, fax.sentAt);
    if (outcome) {
      await applyProviderResult(
        fax.providerFaxId,
        outcome.status === "delivered" ? { status: "delivered", pageCount: fax.totalPages } : outcome,
      );
    }
  }
}
