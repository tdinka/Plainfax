import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import SendForm from "@/components/SendForm";
import { APP_NAME, PRICE_LINE, SITE_URL } from "@/lib/config";
import { GUIDES, getGuide } from "@/lib/guides";

export function guideMetadata(slug: string): Metadata {
  const g = getGuide(slug);
  return { title: g.metaTitle, description: g.description, alternates: { canonical: `/${slug}` } };
}

export default function GuidePage({ slug }: { slug: string }) {
  const g = getGuide(slug);
  const others = GUIDES.filter((o) => o.slug !== slug);
  const faqs = [g.answer, ...g.faqs];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "FAQPage",
              url: `${SITE_URL}/${slug}`,
              mainEntity: faqs.map(([q, a]) => ({
                "@type": "Question",
                name: q,
                acceptedAnswer: { "@type": "Answer", text: a },
              })),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: APP_NAME, item: `${SITE_URL}/` },
                { "@type": "ListItem", position: 2, name: g.linkText, item: `${SITE_URL}/${slug}` },
              ],
            },
          ],
        }}
      />
      {/* Phones and tablets: headline, price line, form, then the explanation, so the upload
          buttons are on the first screen. Computers: text on the left, form on the right. */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-8 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[1fr,minmax(0,460px)] lg:grid-rows-[auto,1fr] lg:gap-x-14 lg:gap-y-0 lg:pt-16">
        <div className="min-w-0 lg:pt-6">
          <p className="eyebrow">{g.eyebrow}</p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl">{g.title}</h1>
          {!g.answerFirst && <p className="mt-3 text-ink-soft lg:hidden">{PRICE_LINE}</p>}
        </div>

        <div className={`min-w-0 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 ${g.answerFirst ? "order-last" : ""}`}>
          <SendForm />
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <p className="max-w-[52ch] text-lg lg:mt-5">
            <strong className="font-semibold">{g.answer[0]}</strong> {g.answer[1]}
          </p>
          <p className="mt-3 max-w-[52ch] text-ink-soft">{g.intro}</p>
          <ol className="mt-6 space-y-3">
            {g.steps.map((step, i) => (
              <li key={step} className="flex gap-3 text-sm">
                <span className="w-5 flex-none font-mono text-ink-faint">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {g.sections.map((s) => (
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
            {g.faqs.map(([q, a]) => (
              <div key={q} className="px-5 py-4">
                <h3 className="font-medium">{q}</h3>
                <p className="mt-1 text-sm text-ink-soft">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <p className="eyebrow">More ways to fax</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/${o.slug}`} className="text-ink-soft underline hover:text-ink">
                  {o.linkText}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/fax-cover-sheet" className="text-ink-soft underline hover:text-ink">
                Free fax cover sheet
              </Link>
            </li>
            <li>
              <Link href="/photos-to-pdf" className="text-ink-soft underline hover:text-ink">
                Photos to PDF
              </Link>
            </li>
            <li>
              <Link href="/photo-to-scan" className="text-ink-soft underline hover:text-ink">
                Photo to scan
              </Link>
            </li>
            <li>
              <Link href="/fax-number-checker" className="text-ink-soft underline hover:text-ink">
                Fax number checker
              </Link>
            </li>
            <li>
              <Link href="/fax-log" className="text-ink-soft underline hover:text-ink">
                Printable fax log
              </Link>
            </li>
            <li>
              <Link href="/fax-cost-calculator" className="text-ink-soft underline hover:text-ink">
                Fax cost calculator
              </Link>
            </li>
            <li>
              <Link href="/fax-confidentiality-notice" className="text-ink-soft underline hover:text-ink">
                Fax confidentiality notice
              </Link>
            </li>
            <li>
              <Link href="/#pricing" className="text-ink-soft underline hover:text-ink">
                Pricing
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
