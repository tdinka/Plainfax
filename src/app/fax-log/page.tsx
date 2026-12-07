import type { Metadata } from "next";
import Link from "next/link";
import FaxLogMaker from "@/components/FaxLogMaker";
import { APP_NAME, PRICE_TIERS, formatPrice } from "@/lib/config";

// A free tool rather than a guide: people looking for a fax log sheet send or receive
// faxes regularly, so the page gives them the sheet first and offers sending second.
const price = formatPrice(PRICE_TIERS[0].cents);

export const metadata: Metadata = {
  title: `Free printable fax log sheet (PDF) | ${APP_NAME}`,
  description:
    "Download a printable fax log sheet for faxes sent, received, or both. A clean PDF with date, time, fax number, pages and result columns. Free, no sign-up, no logo.",
  alternates: { canonical: "/fax-log" },
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "What to write in a fax log",
    body: [
      "The date and time the fax was sent or arrived.",
      "Who it went to or came from, and their fax number.",
      "The number of pages, so a missing page is easy to spot later.",
      "The result: delivered, busy, no answer, or sent again.",
      "Who sent it or picked it up, so there is someone to ask.",
    ],
  },
  {
    heading: "Why keep one",
    body: [
      "A fax log is a simple record that answers the question “did we send that, and when?” Offices keep one next to a shared fax machine. It also helps at home when you are sending forms with a deadline and want your own note of what went where.",
      "If your fax machine prints a confirmation page, staple it to the log or note the result on the line.",
    ],
  },
  {
    heading: "Sending without a fax machine",
    body: [
      `You can send a fax from this site for ${price}, to any US or Canada fax number. Once it is delivered you can download a confirmation PDF with the number, page count and delivery time, which you can keep with your log.`,
    ],
  },
];

const faqs: [string, string][] = [
  ["Is it really free?", "Yes. There's no sign-up and nothing to pay for the fax log. It has no logo or advertising on it."],
  ["Do you see what I type?", "No. The PDF is made on your own phone or computer, and the name you type is not sent to us."],
  ["What paper does it print on?", "US Letter paper (8.5 x 11 inches), turned sideways. Each sheet has 18 lines."],
  ["Can I send my fax from here too?", `Yes. Up to 10 pages cost ${price} once, to any US or Canada fax number, with a refund if it can't be delivered.`],
];

export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-[1fr,minmax(0,460px)] lg:gap-14 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">Fax log</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">Free printable fax log</h1>
          <p className="mt-5 max-w-[52ch] text-lg">
            <strong className="font-semibold">Need to keep track of faxes?</strong> Download a clean log sheet to print and fill in by pen, for
            faxes sent, faxes received, or both.
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">
            Add a name at the top if you like, such as your office or department. Leave it empty for a plain sheet.
          </p>
          <p className="mt-6 text-sm text-ink-soft">
            Not near a fax machine?{" "}
            <Link href="/" className="font-medium text-ink underline">
              Send your fax online for {price}
            </Link>
            , delivery confirmation included.
          </p>
        </div>

        <div className="min-w-0">
          <FaxLogMaker />
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {sections.map((s) => (
          <section key={s.heading} className="mt-10 first:mt-0">
            <h2 className="font-display text-2xl font-bold">{s.heading}</h2>
            {s.heading === "What to write in a fax log" ? (
              <ul className="mt-3 space-y-2 text-ink-soft">
                {s.body.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span aria-hidden className="mt-2.5 h-1.5 w-1.5 flex-none rounded-full bg-signal" />
                    {line}
                  </li>
                ))}
              </ul>
            ) : (
              s.body.map((line) => (
                <p key={line} className="mt-3 text-ink-soft">
                  {line}
                </p>
              ))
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
