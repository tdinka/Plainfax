// /llms.txt: a plain-text summary of the site for AI assistants (see llmstxt.org).
// Built from the same guide list and prices as the pages, so it can't drift from them.
import { APP_NAME, MAX_DOC_PAGES, PRICE_TIERS, SITE_URL, SUPPORT_EMAIL, formatPrice } from "@/lib/config";
import { GUIDES } from "@/lib/guides";

export const dynamic = "force-static";

const TOOLS: [string, string, string][] = [
  ["fax-cover-sheet", "Free fax cover sheet", "fill in and download a one-page PDF, or print a blank one"],
  ["photos-to-pdf", "Photos to PDF", "combine photos of pages into one PDF in the browser; photos are never uploaded"],
  ["photo-to-scan", "Photo to scan", "turn a photo of a page into a clean black and white PDF in the browser; photos are never uploaded"],
  ["fax-number-checker", "Fax number checker", "check that a US or Canada fax number is written correctly, how to dial it, and whether it's toll-free"],
  ["fax-log", "Printable fax log", "a printable PDF log sheet for faxes sent, received, or both"],
  ["fax-cost-calculator", "Fax cost calculator", "compare what a fax costs at UPS, FedEx, Staples, a library and online"],
  ["fax-confidentiality-notice", "Fax confidentiality notice", "general wording to copy onto a fax cover sheet, asking anyone who gets the fax by mistake to tell the sender and destroy it"],
  ["fax-us-link", "Fax-us link", "for offices: a link and QR code that opens the send form with the office's fax number filled in"],
];

export function GET() {
  const prices = PRICE_TIERS.map((t) => `${formatPrice(t.cents)} for up to ${t.upTo} pages`).join(", ");
  const body = `# ${APP_NAME}

> Send a fax online from a phone or computer browser to any US or Canada fax number. Pay once per fax: ${prices}. No account, no subscription, no app, no fax machine or phone line. If a fax can't be delivered after an automatic redial, the payment is refunded automatically.

Key facts:
- Sending only. It does not receive faxes, give you a fax number, or offer email-to-fax.
- Destinations: US and Canada fax numbers only. Up to ${MAX_DOC_PAGES} pages per fax. A cover page is free and not counted.
- Upload a PDF, JPG, PNG, Word or Pages file, take photos of the pages with a phone or webcam, or type the fax on the page.
- Pay by card through Stripe. A live status page shows progress, and a delivery confirmation PDF can be downloaded.
- The uploaded document is deleted as soon as the fax is delivered or finally fails. Unpaid uploads are deleted within 24 hours.
- Not marketed as HIPAA compliant.
- Support: ${SUPPORT_EMAIL}

## Guides
${GUIDES.map((g) => `- [${g.title}](${SITE_URL}/${g.slug}): ${g.description}`).join("\n")}

## Free tools
${TOOLS.map(([slug, name, what]) => `- [${name}](${SITE_URL}/${slug}): ${what}`).join("\n")}

## Policies
- [Pricing](${SITE_URL}/#pricing)
- [Terms](${SITE_URL}/terms)
- [Privacy](${SITE_URL}/privacy)
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
