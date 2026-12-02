import type { Metadata } from "next";
import Link from "next/link";
import FaxNumberChecker from "@/components/FaxNumberChecker";
import { APP_NAME, PRICE_TIERS, formatPrice } from "@/lib/config";

// A free tool rather than a guide: someone checking a fax number is about to send to it,
// so the page answers the question first and offers sending second.
const price = formatPrice(PRICE_TIERS[0].cents);

export const metadata: Metadata = {
  title: `Fax number checker: is it written right, and do you dial 1? | ${APP_NAME}`,
  description:
    "Type a US or Canada fax number to see if it's written correctly, how to dial it from a fax machine, and whether it's toll-free. Free, no sign-up, nothing is dialed.",
  alternates: { canonical: "/fax-number-checker" },
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "How a US or Canada fax number is written",
    body: [
      "Ten digits: a 3-digit area code, then a 7-digit number. For example, (212) 555-0123.",
      "The area code and the 7-digit number each start with a digit from 2 to 9, never 0 or 1.",
      "A fax number looks exactly like a phone number. Offices usually label it Fax or F on letterhead and forms.",
    ],
  },
  {
    heading: "Do you dial 1 first?",
    body: [
      "On most fax machines, yes: dial 1, then the area code, then the number.",
      "In an office, you may need to press 9 first to get an outside line.",
      "When you send a fax online, the 1 is added for you. Type the ten digits.",
    ],
  },
  {
    heading: "What a check can't tell you",
    body: [
      "This checks how the number is written. It doesn't call it, so it can't tell whether a fax machine answers. If your fax matters, confirm the number with the office, and keep the delivery confirmation after you send.",
    ],
  },
];

const faqs: [string, string][] = [
  ["Is it really free?", "Yes. There's no sign-up and nothing to pay."],
  ["Do you save the number I type?", "No. The check runs on your own phone or computer. The number isn't sent to us, and nothing is dialed."],
  [
    "Which fax numbers are toll-free?",
    "Numbers with the area codes 800, 833, 844, 855, 866, 877 and 888. The office that owns the number pays for the call.",
  ],
  [
    "Can I fax to this number from here?",
    `Yes, if it's a US or Canada number. Up to 10 pages cost ${price} once, with a refund if the fax can't be delivered.`,
  ],
];

export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-[1fr,minmax(0,460px)] lg:gap-14 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">Fax number checker</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">Check a fax number before you send</h1>
          <p className="mt-5 max-w-[52ch] text-lg">
            <strong className="font-semibold">Not sure you copied it right?</strong> Type the number the way it was given to you and see
            whether it&apos;s written correctly and how to dial it.
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">Works for US and Canada numbers. Nothing is dialed and nothing is saved.</p>
          <p className="mt-6 text-sm text-ink-soft">
            No fax machine?{" "}
            <Link href="/" className="font-medium text-ink underline">
              Send a fax online for {price}
            </Link>
            , no subscription.
          </p>
        </div>

        <div className="min-w-0">
          <FaxNumberChecker />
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
