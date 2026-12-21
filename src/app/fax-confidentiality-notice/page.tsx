import type { Metadata } from "next";
import Link from "next/link";
import ConfidentialityNoticeMaker from "@/components/ConfidentialityNoticeMaker";
import { APP_NAME, PRICE_TIERS, formatPrice } from "@/lib/config";

// A free tool rather than a guide: someone looking for cover sheet wording is about to
// send a fax, so the page gives the wording first and offers sending second.
// The wording is general. This page must not promise legal protection or HIPAA compliance.
const price = formatPrice(PRICE_TIERS[0].cents);

export const metadata: Metadata = {
  title: `Fax confidentiality notice: free wording to copy | ${APP_NAME}`,
  description:
    "Make a fax confidentiality notice for your cover sheet in a few seconds. Pick what you're faxing, add your name and number, and copy the wording. Free, no sign-up.",
  alternates: { canonical: "/fax-confidentiality-notice" },
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "What the notice is for",
    body: [
      "Fax numbers get mistyped, and office machines are shared. A confidentiality notice is a few lines that tell whoever picks up the pages who they were meant for, and what to do if that isn't them.",
    ],
  },
  {
    heading: "Where to put it",
    body: [
      "At the bottom of your cover sheet, below the message. That's where offices expect to find it.",
      "On the first page of the document, if you're not using a cover sheet.",
      "Keep it short enough to read at a glance. Long notices get skipped.",
    ],
  },
  {
    heading: "What makes a good one",
    body: [
      "It says who the fax is for.",
      "It asks anyone else not to read, copy or share the pages.",
      "It gives a name and a phone number or email, so a stranger who gets your fax can tell you.",
    ],
  },
  {
    heading: "What a notice can't do",
    body: [
      "It's a request, not a lock. It can't stop someone reading a fax that went to the wrong number. Check the fax number twice before you send; that protects you more than any wording.",
    ],
  },
];

const faqs: [string, string][] = [
  ["Is it free?", "Yes. There's no sign-up and nothing to pay."],
  ["Do you save what I type?", "No. The wording is put together on your own phone or computer. Your name and number aren't sent to us."],
  [
    "Do I have to put a confidentiality notice on a fax?",
    "For an ordinary personal fax, it's your choice. Some workplaces and professions have their own rules about it. If yours does, use the wording it gives you.",
  ],
  [
    "Is this a HIPAA notice?",
    `No. This is general wording, not legal or compliance advice, and ${APP_NAME} is not a HIPAA service. If your office has to follow HIPAA, use the wording your compliance officer approves.`,
  ],
  [
    "Can I change the wording?",
    "Yes. Copy it and edit it however you like. It's yours to use, with no credit needed.",
  ],
];

export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-[1fr,minmax(0,460px)] lg:gap-14 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">Fax confidentiality notice</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            A confidentiality notice for your fax
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg">
            <strong className="font-semibold">Faxing something private?</strong> Pick what you&apos;re sending and copy a short notice for
            your cover sheet.
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">
            It asks anyone who gets the fax by mistake to tell you and destroy the pages. Need the sheet too? Make a{" "}
            <Link href="/fax-cover-sheet" className="underline hover:text-ink">
              free fax cover sheet
            </Link>
            .
          </p>
          <p className="mt-6 text-sm text-ink-soft">
            No fax machine?{" "}
            <Link href="/" className="font-medium text-ink underline">
              Send a fax online for {price}
            </Link>
            , no subscription.
          </p>
        </div>

        <div className="min-w-0">
          <ConfidentialityNoticeMaker />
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
