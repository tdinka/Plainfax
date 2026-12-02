import type { Metadata } from "next";
import Link from "next/link";
import PhotosToPdfMaker from "@/components/PhotosToPdfMaker";
import { APP_NAME, MAX_DOC_PAGES, PRICE_TIERS, formatPrice } from "@/lib/config";

// A free tool rather than a guide: people turning photos of paperwork into a PDF often
// need to send it somewhere next, so the page makes the PDF first and offers faxing second.
const price = formatPrice(PRICE_TIERS[0].cents);

export const metadata: Metadata = {
  title: `Turn photos into one PDF, free and private | ${APP_NAME}`,
  description:
    "Combine photos of your pages into a single PDF, right in your browser. Free, no sign-up, no watermark, and your photos are never uploaded.",
  alternates: { canonical: "/photos-to-pdf" },
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "How it works",
    body: [
      "Take a photo of each page, or pick photos you already have.",
      "Put them in order. Each photo becomes one page.",
      "Press Make PDF. Then save it, share it, or fax it straight from this page.",
    ],
  },
  {
    heading: "Tips for clear pages",
    body: [
      "Lay the page flat in good light, with no shadow from your hand or phone across it.",
      "Hold the phone straight above the page so all four corners are in the picture.",
      "Take one photo per page, in order.",
    ],
  },
  {
    heading: "Faxing the pages",
    body: [
      `If the PDF is for an office that asked you to fax it, you can send it from this site for ${price}. You can also skip this step: the fax form takes photos directly.`,
    ],
  },
];

const faqs: [string, string][] = [
  ["Is it really free?", "Yes. There's no sign-up, nothing to pay, and no watermark on the PDF."],
  ["Are my photos uploaded?", "No. The PDF is made on your own phone or computer. Your photos are not sent to us."],
  ["How many photos can I add?", `Up to ${MAX_DOC_PAGES} at a time. Each photo becomes one letter-size page.`],
  ["My photo was sideways. Will the page be?", "Photos are turned the way your phone shows them. A wide photo gets a sideways page so nothing is cut off."],
];

export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-[1fr,minmax(0,460px)] lg:gap-14 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">Photos to PDF</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">Turn photos into one PDF</h1>
          <p className="mt-5 max-w-[52ch] text-lg">
            <strong className="font-semibold">Have photos of a form or letter?</strong> Add them here and get a single PDF with one page per
            photo.
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">It&apos;s made on your device, so your photos stay with you.</p>
          <p className="mt-6 text-sm text-ink-soft">
            Need to fax the pages?{" "}
            <Link href="/" className="font-medium text-ink underline">
              Send a fax online for {price}
            </Link>
            , no subscription.
          </p>
        </div>

        <div className="min-w-0">
          <PhotosToPdfMaker />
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
