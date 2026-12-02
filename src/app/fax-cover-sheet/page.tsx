import type { Metadata } from "next";
import Link from "next/link";
import CoverSheetMaker from "@/components/CoverSheetMaker";
import { APP_NAME, PRICE_TIERS, formatPrice } from "@/lib/config";

// A free tool rather than a guide: people searching for a cover sheet are about to send a
// fax, so the page gives them the sheet first and offers sending second.
const price = formatPrice(PRICE_TIERS[0].cents);

export const metadata: Metadata = {
  title: `Free fax cover sheet: fill in and download, or print blank | ${APP_NAME}`,
  description:
    "Make a fax cover sheet in a few seconds. Type the details and download a clean one-page PDF, or print a blank one to fill in by pen. Free, no sign-up, no logo.",
  alternates: { canonical: "/fax-cover-sheet" },
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "What goes on a fax cover sheet",
    body: [
      "To: the person or department the fax is for.",
      "Their fax number, so a misdialed fax is easy to spot.",
      "From and Reply to: your name and a phone number or email, in case a page is missing or unreadable.",
      "The date, and the total number of pages counting the cover sheet, so they can tell if any are missing.",
      "A subject and a short message: what the document is and what you'd like done with it.",
    ],
  },
  {
    heading: "Do you need one?",
    body: [
      "It isn't required, but it helps. Many offices share one fax machine, and the cover sheet tells whoever picks up the pages who they are for and who to call if something is missing.",
    ],
  },
  {
    heading: "Sending without a fax machine",
    body: [
      `You can skip printing altogether. Upload your document on this site, tick Add a cover page, and it's faxed for ${price}. The cover page is free and isn't counted in the price.`,
    ],
  },
];

const faqs: [string, string][] = [
  ["Is it really free?", "Yes. There's no sign-up and nothing to pay for the cover sheet. It has no logo or advertising on it."],
  ["Do you see what I type?", "No. The PDF is made on your own phone or computer, and what you type is not sent to us."],
  ["Does the cover sheet count as a page?", `When you count pages for the person receiving the fax, include it. When you send a fax here, the cover page is free and not counted toward the price.`],
  ["Can I send my fax from here too?", `Yes. Up to 10 pages cost ${price} once, to any US or Canada fax number, with a refund if it can't be delivered.`],
];

export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-[1fr,minmax(0,460px)] lg:gap-14 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">Fax cover sheet</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">Free fax cover sheet</h1>
          <p className="mt-5 max-w-[52ch] text-lg">
            <strong className="font-semibold">Need a cover sheet for a fax?</strong> Fill in the boxes and download a clean one-page PDF, or
            download a blank one to print and fill in by pen.
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">
            Leave any box empty and it stays empty on the sheet. Today&apos;s date is added for you.
          </p>
          <p className="mt-6 text-sm text-ink-soft">
            Not near a fax machine?{" "}
            <Link href="/" className="font-medium text-ink underline">
              Send your fax online for {price}
            </Link>
            , cover page included.
          </p>
        </div>

        <div className="min-w-0">
          <CoverSheetMaker />
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {sections.map((s) => (
          <section key={s.heading} className="mt-10 first:mt-0">
            <h2 className="font-display text-2xl font-bold">{s.heading}</h2>
            {s.body.length === 1 ? (
              <p className="mt-3 text-ink-soft">{s.body[0]}</p>
            ) : (
              <ul className="mt-3 space-y-2 text-ink-soft">
                {s.body.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span aria-hidden className="mt-2.5 h-1.5 w-1.5 flex-none rounded-full bg-signal" />
                    {line}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold">Questions</h2>
          <div className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
            {faqs.map(([q, a]) => (
              <div key={q} className="px-5 py-4">
                <h3 className="font-medium">{q}</h3>
                <p className="mt-1 text-sm text-ink-soft">{a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
