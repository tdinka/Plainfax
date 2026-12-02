import type { Metadata } from "next";
import Link from "next/link";
import FaxUsLinkMaker from "@/components/FaxUsLinkMaker";
import { APP_NAME, PRICE_TIERS, formatPrice } from "@/lib/config";

// A free tool for offices that receive faxes: it makes a link their clients can use to
// send one, with the office's number already filled in on the fax form.
const price = formatPrice(PRICE_TIERS[0].cents);

export const metadata: Metadata = {
  title: `Free "fax us" link and QR code for your office | ${APP_NAME}`,
  description:
    "Clients without a fax machine? Make a free link and QR code that opens an online fax form with your office's fax number already filled in. No account, nothing to install.",
  alternates: { canonical: "/fax-us-link" },
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "Where to put it",
    body: [
      "On your contact page, next to your fax number.",
      "In emails and letters that ask for something to be returned by fax.",
      "On printed forms, as the QR code.",
    ],
  },
  {
    heading: "What the person sending sees",
    body: [
      `A short fax form with your number already filled in. They add their document from a phone or computer, pay ${price} once for up to 10 pages, and get a delivery confirmation, or an automatic refund if the fax can't be delivered.`,
    ],
  },
  {
    heading: "What it costs your office",
    body: [
      "Nothing. There's no account and nothing to install. The fax arrives on your existing fax line like any other fax.",
    ],
  },
];

const faqs: [string, string][] = [
  ["Does my office need an account?", "No. Type your fax number, copy the link, and use it wherever you like."],
  ["Where do the faxes go?", "To the fax number in the link, on your existing fax line. We don't receive faxes on your behalf."],
  ["Can the person sending change the number?", "Yes. The number is filled in for them, and they can see it and correct it before paying."],
  ["What happens to the document they send?", "It's deleted as soon as the fax is delivered, or as soon as it finally can't be."],
  [
    "Is this for healthcare offices?",
    `People can fax their own forms. ${APP_NAME} isn't set up for healthcare offices that need a HIPAA business associate agreement.`,
  ],
];

export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-[1fr,minmax(0,460px)] lg:gap-14 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">For offices</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            A &ldquo;fax us&rdquo; link for your office
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg">
            <strong className="font-semibold">Clients say they don&apos;t have a fax machine?</strong> Give them a link that opens a fax form
            with your number already filled in.
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">Free for your office. You also get a QR code for printed forms.</p>
          <p className="mt-6 text-sm text-ink-soft">
            Need to send a fax yourself?{" "}
            <Link href="/" className="font-medium text-ink underline">
              Send a fax online for {price}
            </Link>
            , no subscription.
          </p>
        </div>

        <div className="min-w-0">
          <FaxUsLinkMaker />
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
