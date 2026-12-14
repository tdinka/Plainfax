// The sums behind /fax-cost-calculator. They run in the visitor's browser: the page count
// typed there is not sent to the server.
//
// The store figures are the same ones written out on /cost-to-fax and /fax-near-me
// (src/lib/guides.ts). They come from third-party price surveys, not the stores themselves.
// When those pages are rechecked, change the numbers here too, so the site never shows
// two different prices for the same store.
import { MAX_DOC_PAGES, PRICE_TIERS, priceForPages } from "./config";

type StorePrice = {
  name: string;
  // Cents, low and high end of the surveyed range.
  first: [number, number];
  after: [number, number];
  note?: string;
};

const STORES: StorePrice[] = [
  { name: "The UPS Store", first: [200, 300], after: [100, 200], note: "Each store sets its own prices." },
  { name: "FedEx Office", first: [189, 249], after: [159, 219] },
  { name: "Staples", first: [179, 179], after: [159, 159], note: "Long distance costs more." },
  { name: "Public library", first: [25, 200], after: [25, 200], note: "Free at some branches. Many limit pages per day." },
];

export const MAX_ESTIMATE_PAGES = 500;

export type StoreEstimate = { name: string; low: number; high: number; note?: string };

export type CostEstimate =
  | { ok: false; problem: string }
  | {
      ok: true;
      pages: number;
      // Null when the fax is over the page limit here.
      hereCents: number | null;
      // The top of the price tier the fax falls in, for "up to N pages".
      hereUpTo: number | null;
      stores: StoreEstimate[];
    };

export function estimateFaxCost(input: string): CostEstimate {
  const text = input.trim();
  if (!/^\d+$/.test(text)) return { ok: false, problem: "Type the number of pages as a whole number, like 3." };
  const pages = Number(text);
  if (pages < 1) return { ok: false, problem: "A fax has at least 1 page." };
  if (pages > MAX_ESTIMATE_PAGES) return { ok: false, problem: `This estimates faxes of up to ${MAX_ESTIMATE_PAGES} pages.` };

  const withinLimit = pages <= MAX_DOC_PAGES;
  return {
    ok: true,
    pages,
    hereCents: withinLimit ? priceForPages(pages) : null,
    hereUpTo: withinLimit ? (PRICE_TIERS.find((t) => pages <= t.upTo)?.upTo ?? null) : null,
    stores: STORES.map((s) => ({
      name: s.name,
      low: s.first[0] + (pages - 1) * s.after[0],
      high: s.first[1] + (pages - 1) * s.after[1],
      note: s.note,
    })),
  };
}
