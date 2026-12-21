"use client";
// The form on /fax-cover-sheet. The PDF is made in the browser (the PDF code is only
// loaded when a button is pressed), so nothing typed here reaches the server.
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CoverSheetFields } from "@/lib/coverSheet";
import { PRICE_TIERS, formatPrice } from "@/lib/config";
import { takeHandedOffNote } from "@/lib/handoff";

const today = () => new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

const EMPTY: CoverSheetFields = { toName: "", toFax: "", fromName: "", fromContact: "", date: "", pages: "", subject: "", message: "" };

const INPUTS: { key: keyof CoverSheetFields; label: string; placeholder: string; mode?: "tel" | "numeric" }[] = [
  { key: "toName", label: "To", placeholder: "Dr. Rivera's office" },
  { key: "toFax", label: "Their fax number", placeholder: "(212) 555-0123", mode: "tel" },
  { key: "fromName", label: "From", placeholder: "Your name" },
  { key: "fromContact", label: "Reply to", placeholder: "Your phone or email" },
  { key: "pages", label: "Pages, counting this one", placeholder: "3", mode: "numeric" },
  { key: "subject", label: "Subject", placeholder: "Signed authorization form" },
];

export default function CoverSheetMaker() {
  const [fields, setFields] = useState<CoverSheetFields>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof CoverSheetFields, value: string) => setFields((f) => ({ ...f, [key]: value }));

  // A notice written on /fax-confidentiality-notice arrives here, already in the message box.
  useEffect(() => {
    const note = takeHandedOffNote();
    if (note) setFields((f) => (f.message ? f : { ...f, message: note }));
  }, []);

  async function download(blank: boolean) {
    setBusy(true);
    setError("");
    try {
      const { buildCoverSheet } = await import("@/lib/coverSheet");
      const bytes = await buildCoverSheet(blank ? null : { ...fields, date: fields.date || today() });
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = blank ? "blank-fax-cover-sheet.pdf" : "fax-cover-sheet.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMade(true);
    } catch {
      setError("The cover sheet couldn't be made. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="sheet p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        download(false);
      }}
    >
      <p className="eyebrow">Cover sheet</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {INPUTS.map(({ key, label, placeholder, mode }) => (
          <div key={key}>
            <label htmlFor={`cs-${key}`} className="label text-xs">
              {label}
            </label>
            <input
              id={`cs-${key}`}
              className="field py-2 text-sm"
              value={fields[key]}
              onChange={(e) => set(key, e.target.value)}
              placeholder={placeholder}
              inputMode={mode}
              maxLength={90}
            />
          </div>
        ))}
        <div className="sm:col-span-2">
          <label htmlFor="cs-message" className="label text-xs">
            Message <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <textarea
            id="cs-message"
            className="field py-2 text-sm"
            rows={3}
            value={fields.message}
            onChange={(e) => set("message", e.target.value)}
            maxLength={1500}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-alert">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="submit" className="btn-send" disabled={busy}>
          Download cover sheet
        </button>
        <button type="button" className="btn-quiet" disabled={busy} onClick={() => download(true)}>
          Blank one to fill in by pen
        </button>
      </div>
      <p className="mt-3 text-xs text-ink-faint">A one-page PDF. Free, no sign-up, no logo on the page. Made on your device: what you type isn&apos;t sent to us.</p>

      {made && (
        <div className="mt-5 rounded-lg border border-line bg-signal-50 p-4 text-sm" role="status">
          <p className="font-medium">Your cover sheet is in your downloads.</p>
          <p className="mt-1 text-ink-soft">
            No fax machine nearby? Send the document from here for {formatPrice(PRICE_TIERS[0].cents)}, and a cover page like this one is added free.
          </p>
          <Link href="/" className="mt-2 inline-flex min-h-11 items-center font-medium underline">
            Send a fax online
          </Link>
        </div>
      )}
    </form>
  );
}
