"use client";
// The form on /fax-log. The PDF is made in the browser (the PDF code is only loaded when
// the button is pressed), so nothing typed here reaches the server.
import Link from "next/link";
import { useState } from "react";
import type { FaxLogKind } from "@/lib/faxLog";
import { PRICE_TIERS, formatPrice } from "@/lib/config";

const KINDS: { value: FaxLogKind; label: string; hint: string }[] = [
  { value: "sent", label: "Faxes sent", hint: "Date, time, sent to, fax number, pages, result, sent by" },
  { value: "received", label: "Faxes received", hint: "Date, time, from, their fax number, pages, given to, received by" },
  { value: "both", label: "Both on one sheet", hint: "Adds a sent / received column" },
];

const SHEET_CHOICES = [1, 2, 3, 5, 10];

export default function FaxLogMaker() {
  const [kind, setKind] = useState<FaxLogKind>("sent");
  const [heading, setHeading] = useState("");
  const [sheets, setSheets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setBusy(true);
    setError("");
    try {
      const { buildFaxLog } = await import("@/lib/faxLog");
      const bytes = await buildFaxLog({ kind, heading, sheets });
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "fax-log.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMade(true);
    } catch {
      setError("The fax log couldn't be made. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="sheet p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        download();
      }}
    >
      <p className="eyebrow">Fax log</p>

      <fieldset className="mt-4">
        <legend className="label text-xs">What will you write down?</legend>
        <div className="space-y-2">
          {KINDS.map((k) => (
            <label
              key={k.value}
              className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                kind === k.value ? "border-ink bg-signal-50" : "border-line bg-white"
              }`}
            >
              <input
                type="radio"
                name="fl-kind"
                value={k.value}
                checked={kind === k.value}
                onChange={() => setKind(k.value)}
                className="mt-1 accent-current"
              />
              <span className="min-w-0">
                <span className="block font-medium">{k.label}</span>
                <span className="block text-xs text-ink-soft">{k.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr,auto]">
        <div>
          <label htmlFor="fl-heading" className="label text-xs">
            Name at the top <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <input
            id="fl-heading"
            className="field py-2 text-sm"
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder="Front desk, Maple Street office"
            maxLength={60}
          />
        </div>
        <div>
          <label htmlFor="fl-sheets" className="label text-xs">
            Sheets
          </label>
          <select id="fl-sheets" className="field py-2 text-sm" value={sheets} onChange={(e) => setSheets(Number(e.target.value))}>
            {SHEET_CHOICES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-alert">
          {error}
        </p>
      )}

      <div className="mt-5">
        <button type="submit" className="btn-send w-full sm:w-auto" disabled={busy}>
          Download fax log
        </button>
      </div>
      <p className="mt-3 text-xs text-ink-faint">
        A PDF to print on letter paper, turned sideways. 18 lines a sheet. Free, no sign-up, no logo on the page. Made on your device: what you
        type isn&apos;t sent to us.
      </p>

      {made && (
        <div className="mt-5 rounded-lg border border-line bg-signal-50 p-4 text-sm" role="status">
          <p className="font-medium">Your fax log is in your downloads.</p>
          <p className="mt-1 text-ink-soft">
            Have a fax to send and no machine nearby? Send it from here for {formatPrice(PRICE_TIERS[0].cents)}. You get a delivery confirmation
            to keep with your log.
          </p>
          <Link href="/?ref=fax-log" className="mt-2 inline-flex min-h-11 items-center font-medium underline">
            Send a fax online
          </Link>
        </div>
      )}
    </form>
  );
}
