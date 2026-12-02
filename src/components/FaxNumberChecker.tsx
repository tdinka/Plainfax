"use client";
// The form on /fax-number-checker. The check happens in the browser: the number typed
// here is not sent to the server, and nothing is dialed.
import Link from "next/link";
import { useState } from "react";
import { PRICE_TIERS, formatPrice } from "@/lib/config";
import { checkFaxNumber, type NumberCheck } from "@/lib/faxNumberCheck";

export default function FaxNumberChecker() {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<NumberCheck | null>(null);

  return (
    <form
      className="sheet p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        setResult(checkFaxNumber(value));
      }}
    >
      <p className="eyebrow">Fax number checker</p>

      <div className="mt-4">
        <label htmlFor="fnc-number" className="label">
          The fax number, as it was given to you
        </label>
        <input
          id="fnc-number"
          className="field"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setResult(null);
          }}
          placeholder="(212) 555-0123"
          inputMode="tel"
          autoComplete="off"
          maxLength={60}
        />
      </div>

      <div className="mt-4">
        <button type="submit" className="btn-send">
          Check number
        </button>
      </div>

      {result && !result.ok && (
        <div className="mt-5 rounded-lg border border-line bg-alert-50 p-4 text-sm" role="alert">
          <p className="font-display text-base font-semibold text-alert">{result.problem}</p>
          <p className="mt-1 text-ink-soft">{result.tip}</p>
        </div>
      )}

      {result && result.ok && (
        <div className="mt-5 rounded-lg border border-line bg-signal-50 p-4 text-sm" role="status">
          <p className="font-display text-base font-semibold">
            {result.outside ? `Written correctly, but it's in ${result.outside}` : "This is written like a real US or Canada number"}
          </p>

          <dl className="mt-3 grid gap-2">
            <div>
              <dt className="text-xs text-ink-soft">How to write it</dt>
              <dd className="font-mono text-base">{result.written}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">What to dial on a fax machine</dt>
              <dd className="font-mono text-base">{result.dialed}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">For someone outside the US and Canada</dt>
              <dd className="font-mono text-base">{result.international}</dd>
            </div>
          </dl>

          {result.outside && (
            <p className="mt-3 text-ink-soft">
              It starts with 1 like a US number, but it&apos;s another country, so a fax machine or office line may charge international
              rates.
            </p>
          )}
          {result.notes.map((note) => (
            <p key={note} className="mt-3 text-ink-soft">
              {note}
            </p>
          ))}

          <p className="mt-3 text-xs text-ink-soft">
            This checks how the number is written. It can&apos;t tell whether a fax machine answers on it.
          </p>

          {!result.outside && !result.example && (
            <div className="mt-4 border-t border-line pt-4">
              <p className="font-medium">Ready to send?</p>
              <Link href="/?ref=fax-number-checker" className="btn-quiet mt-2 w-full">
                Fax to this number · {formatPrice(PRICE_TIERS[0].cents)}
              </Link>
              <p className="mt-2 text-xs text-ink-soft">
                Takes you to the fax form. Enter {result.written} there and add your document; you get an automatic refund if it can&apos;t be
                delivered.
              </p>
            </div>
          )}
        </div>
      )}

      <p className="mt-3 text-xs text-ink-faint">Free, no sign-up. Checked on your device: the number isn&apos;t sent to us and nothing is dialed.</p>
    </form>
  );
}
