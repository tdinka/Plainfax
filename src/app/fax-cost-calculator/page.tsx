import type { Metadata } from "next";
import Link from "next/link";
import FaxCostCalculator from "@/components/FaxCostCalculator";
import { APP_NAME, MAX_DOC_PAGES, PRICE_TIERS, formatPrice } from "@/lib/config";

// A free tool rather than a guide: someone working out what a fax will cost is about to
// send one, so the page gives the number first and offers sending second.
// Store prices are the same survey figures as /cost-to-fax (see src/lib/faxCost.ts).
const price = formatPrice(PRICE_TIERS[0].cents);

export const metadata: Metadata = {
  title: `Fax cost calculator: what will your fax cost by page count? | ${APP_NAME}`,
  description: `Type how many pages your fax is and see what it typically costs at The UPS Store, FedEx Office, Staples or a library, and online. Free, no sign-up.`,
  alternates: { canonical: "/fax-cost-calculator" },
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "How stores charge for a fax",
    body: [
      "Print and shipping stores charge by the page: one price for the first page, and a slightly lower price for each page after it.",
      "That means the cost grows with every page. A one-page fax is cheap at a store; a ten-page fax is not.",
      "Prices are set store by store, and a long-distance fax can cost more. Call ahead for the exact price.",
    ],
  },
  {
    heading: "What it costs here",
    body: PRICE_TIERS.map(
      (t, i) => `${i === 0 ? 1 : PRICE_TIERS[i - 1].upTo + 1} to ${t.upTo} pages: ${formatPrice(t.cents)}. The cover page is free.`,
    ),
  },
  {
    heading: "When a store or library is the better choice",
    body: [
      "Your library sends faxes free or for a few cents a page, and it's open when you need it.",
      "You want to pay in cash.",
      "You have the paper in your hand and no phone, scanner or computer to send it from.",
    ],
  },
  {
    heading: "Where these numbers come from",
    body: [
      "The store and library figures come from published price surveys, not the stores themselves, so treat them as estimates. Our own prices are exact: you see the price before you pay.",
    ],
  },
];

const faqs: [string, string][] = [
  ["Is the calculator free?", "Yes. There's no sign-up and nothing to pay."],
  ["Do you save what I type?", "No. The sums are done on your own phone or computer. The page count isn't sent to us."],
  ["Does a cover page cost extra?", "Here, no: the cover page is free and doesn't count toward your pages. At a store, ask, because some count it as a page."],
  [
    "What does it cost to fax online here?",
    `Up to 10 pages cost ${price} once, to any US or Canada fax number, with a refund if the fax can't be delivered. One fax can be up to ${MAX_DOC_PAGES} pages.`,
  ],
];

export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-[1fr,minmax(0,460px)] lg:gap-14 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">Fax cost calculator</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">What will your fax cost?</h1>
          <p className="mt-5 max-w-[52ch] text-lg">
            <strong className="font-semibold">Stores charge by the page.</strong> Type how many pages you&apos;re sending and see what it
            typically costs at a store or library, and what it costs online.
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">
            Store figures are for a local fax, and vary by location. See{" "}
            <Link href="/cost-to-fax" className="underline hover:text-ink">
              how much it costs to send a fax
            </Link>{" "}
            for the per-page prices.
          </p>
          <p className="mt-6 text-sm text-ink-soft">
            Not near a store?{" "}
            <Link href="/" className="font-medium text-ink underline">
              Send a fax online for {price}
            </Link>
            , no subscription.
          </p>
        </div>

        <div className="min-w-0">
          <FaxCostCalculator />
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
