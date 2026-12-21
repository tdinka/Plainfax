"use client";
// The form on /fax-confidentiality-notice. The wording is put together in the browser
// as the visitor picks options, so nothing typed here reaches the server.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PRICE_TIERS, formatPrice } from "@/lib/config";
import { NOTICE_KINDS, buildNotice, type NoticeKind } from "@/lib/confidentialityNotice";
import { handOffNote } from "@/lib/handoff";

export default function ConfidentialityNoticeMaker() {
  const [kind, setKind] = useState<NoticeKind>("general");
  const [short, setShort] = useState(false);
  const [sender, setSender] = useState("");
  const [contact, setContact] = useState("");
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const router = useRouter();

  const notice = buildNotice({ kind, short, sender, contact });

  // Any change makes a new notice, so the "Copied" word no longer applies.
  function change<T>(setter: (value: T) => void, value: T) {
    setter(value);
    setCopied(null);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(notice);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  // Carries the wording to the message box of the free cover sheet maker.
  function toCoverSheet() {
    handOffNote(notice);
    router.push("/fax-cover-sheet");
  }

  return (
    <form className="sheet p-5 sm:p-6" onSubmit={(e) => e.preventDefault()}>
      <p className="eyebrow">Notice maker</p>

      <fieldset className="mt-4">
        <legend className="label">What are you faxing?</legend>
        <div className="grid grid-cols-2 gap-2">
          {NOTICE_KINDS.map((k) => (
            <label
              key={k.key}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                kind === k.key ? "border-ink bg-paper-50 font-medium" : "border-line"
              }`}
            >
              <input
                type="radio"
                name="cn-kind"
                className="h-4 w-4 flex-none accent-signal"
                checked={kind === k.key}
                onChange={() => change(setKind, k.key)}
              />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="cn-sender" className="label text-xs">
            Your name or office <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <input
            id="cn-sender"
            className="field py-2 text-sm"
            value={sender}
            onChange={(e) => change(setSender, e.target.value)}
            placeholder="Jordan Smith"
            autoComplete="off"
            maxLength={80}
          />
        </div>
        <div>
          <label htmlFor="cn-contact" className="label text-xs">
            Phone or email <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <input
            id="cn-contact"
            className="field py-2 text-sm"
            value={contact}
            onChange={(e) => change(setContact, e.target.value)}
            placeholder="(555) 555-0199"
            autoComplete="off"
            maxLength={80}
          />
        </div>
      </div>

      <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-signal" checked={short} onChange={(e) => change(setShort, e.target.checked)} />
        Make it short (one or two lines)
      </label>

      <div className="mt-3 rounded-lg border border-line bg-signal-50 p-4 text-sm">
        <p className="font-display text-base font-semibold">Your notice</p>
        <p className="mt-2 break-words rounded-lg border border-line bg-white p-3 text-ink" aria-live="polite" data-testid="notice">
          {notice}
        </p>
        <div className="mt-3 grid gap-2">
          <button type="button" className="btn-send w-full" onClick={copy}>
            {copied === "yes" ? "Copied" : "Copy the notice"}
          </button>
          {copied === "failed" && (
            <p role="alert" className="text-xs font-medium text-alert">
              Copying didn&apos;t work here. Press and hold the wording above to select and copy it.
            </p>
          )}
          <button type="button" className="btn-quiet w-full" onClick={toCoverSheet}>
            Put it on a free cover sheet
          </button>
          <p className="text-xs text-ink-soft">Opens the cover sheet maker with this wording already in the message box.</p>
        </div>

        <p className="mt-4 border-t border-line pt-4 text-ink-soft">
          Ready to send? Fax your pages from here for {formatPrice(PRICE_TIERS[0].cents)}. Tick &quot;Add a cover page&quot; on the fax form
          and paste the notice into its message box.
        </p>
        <Link href="/?ref=fax-confidentiality-notice" className="mt-1 inline-flex min-h-11 items-center font-medium underline">
          Send a fax online
        </Link>
      </div>

      <p className="mt-3 text-xs text-ink-faint">
        Free, no sign-up. Made on your device: what you type isn&apos;t sent to us. General wording, not legal advice.
      </p>
    </form>
  );
}
