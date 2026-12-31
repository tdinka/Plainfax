import type { Metadata } from "next";
import Link from "next/link";
import PhotoToScanMaker from "@/components/PhotoToScanMaker";
import { APP_NAME, PRICE_TIERS, formatPrice } from "@/lib/config";

// A free tool rather than a guide: someone turning a photo of paperwork into a scan often
// has to send it somewhere next, so the page cleans the photo first and offers faxing second.
const price = formatPrice(PRICE_TIERS[0].cents);

export const metadata: Metadata = {
  title: `Photo to scan: make a black and white PDF, free | ${APP_NAME}`,
  description:
    "Turn a phone photo of a page into a clean black and white scan, ready to print, email or fax. Free, no sign-up, no watermark, and your photos are never uploaded.",
  alternates: { canonical: "/photo-to-scan" },
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "Why it helps before a fax",
    body: [
      "Faxes print in black and white, with no greys. A page that looks fine on your phone is often light grey with a shadow across it, and a fax machine has to turn that grey into black dots. Cleaning the photo first leaves the paper white and the writing easy to read.",
    ],
  },
  {
    heading: "How to get a good result",
    body: [
      "Hold the phone straight above the page, and fill the picture with the page. The tool doesn't crop or straighten it.",
      "Use even light. A soft shadow is cleaned up; a sharp-edged one can leave a dark band that hides words.",
      "Look at the preview before you send it. If you can't read a word there, the other end won't be able to either.",
    ],
  },
  {
    heading: "What it isn't for",
    body: [
      "Pictures of people, places or ID cards with a photo. Everything becomes pure black or pure white, so faces lose their detail. Use it for typed or handwritten pages.",
    ],
  },
  {
    heading: "Faxing the page",
    body: [
      `If an office asked you to fax it, you can send it from this site for ${price}, to a US or Canada fax number. The cleaned-up PDF is attached for you.`,
    ],
  },
];

const faqs: [string, string][] = [
  ["Is it really free?", "Yes. There's no sign-up, nothing to pay, and no watermark on the PDF."],
  ["Are my photos uploaded?", "No. The work is done on your own phone or computer. A photo only reaches us if you choose to fax it and press send."],
  ["How many photos can I add?", `Up to ${PRICE_TIERS[0].upTo} at a time. Each photo becomes one letter-size page.`],
  ["The writing is too faint. What can I do?", "Choose Darker above the preview. If it's still faint, take the photo again in brighter light."],
  ["Can I search or copy the text in the PDF?", "No. Each page is a picture of your page, like a scan from an office copier."],
];

export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-[1fr,minmax(0,460px)] lg:gap-14 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">Photo to scan</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">Turn a photo into a clean scan</h1>
          <p className="mt-5 max-w-[52ch] text-lg">
            <strong className="font-semibold">No scanner?</strong> Add a photo of your page. Grey paper and soft shadows turn white, and the
            writing turns black.
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">It&apos;s done on your device, so your photos stay with you.</p>
          <p className="mt-6 text-sm text-ink-soft">
            Need to fax the page?{" "}
            <Link href="/" className="font-medium text-ink underline">
              Send a fax online for {price}
            </Link>
            , no subscription.
          </p>
        </div>

        <div className="min-w-0">
          <PhotoToScanMaker />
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
