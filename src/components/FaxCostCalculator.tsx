"use client";
// The form on /fax-cost-calculator. The sums happen in the browser: the page count typed
// here is not sent to the server.
import Link from "next/link";
import { useState } from "react";
import { MAX_DOC_PAGES, formatPrice } from "@/lib/config";
import { estimateFaxCost, type StoreEstimate } from "@/lib/faxCost";

// Estimates of $10 or more are shown in whole dollars: cents would look more exact than they are.
function roughPrice(cents: number): string {
  return cents < 1000 ? formatPrice(cents) : `$${Math.round(cents / 100).toLocaleString("en-US")}`;
}

function range(s: StoreEstimate): string {
  return s.low === s.high ? `about ${roughPrice(s.low)}` : `about ${roughPrice(s.low)} to ${roughPrice(s.high)}`;
}

export default function FaxCostCalculator() {
  const [value, setValue] = useState("3");
  const result = value.trim() === "" ? null : estimateFaxCost(value);

  return (
    <form className="sheet p-5 sm:p-6" onSubmit={(e) => e.preventDefault()}>
      <p className="eyebrow">Fax cost calculator</p>

      <div className="mt-4">
        <label htmlFor="fcc-pages" className="label">
          How many pages is your fax?
        </label>
        <input
          id="fcc-pages"
          className="field"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="3"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          aria-describedby="fcc-hint"
        />
        <p id="fcc-hint" className="mt-1.5 text-xs text-ink-soft">
          Count the pages of your document. A store may count a cover sheet as a page; here the cover page is free.
        </p>
      </div>

      {result && !result.ok && (
        <div className="mt-5 rounded-lg border border-line bg-alert-50 p-4 text-sm" role="alert">
          <p className="font-medium text-alert">{result.problem}</p>
        </div>
      )}

      {result && result.ok && (
        <div className="mt-5 text-sm" role="status">
          <p className="font-display text-base font-semibold">
            What it costs to fax {result.pages} {result.pages === 1 ? "page" : "pages"}
          </p>

          <div className="mt-3 rounded-lg border border-line bg-signal-50 p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-medium">Online, here</p>
              <p className="font-mono text-base">{result.hereCents === null ? "Not available" : formatPrice(result.hereCents)}</p>
            </div>
            <p className="mt-1 text-xs text-ink-soft">
              {result.hereCents === null
                ? `One fax here can be up to ${MAX_DOC_PAGES} pages.`
                : `One price for up to ${result.hereUpTo} pages. Free cover page, and a refund if it can't be delivered.`}
            </p>
          </div>

          <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
            {result.stores.map((s) => (
              <li key={s.name} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-right font-mono">{range(s)}</p>
                </div>
                {s.note && <p className="mt-1 text-xs text-ink-soft">{s.note}</p>}
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs text-ink-soft">
            Store and library figures are estimates for a local fax, from published price surveys. Long distance can cost more and prices
            vary by location, so call ahead for the exact price.
          </p>

          {result.hereCents !== null && (
            <div className="mt-4 border-t border-line pt-4">
              <p className="font-medium">Ready to send?</p>
              <Link href="/?ref=fax-cost-calculator" className="btn-quiet mt-2 w-full">
                Send this fax online · {formatPrice(result.hereCents)}
              </Link>
              <p className="mt-2 text-xs text-ink-soft">
                Takes you to the fax form. You see the exact price before you pay, and nothing renews.
              </p>
            </div>
          )}
        </div>
      )}

      <p className="mt-3 text-xs text-ink-faint">Free, no sign-up. Worked out on your device: what you type isn&apos;t sent to us.</p>
    </form>
  );
}
