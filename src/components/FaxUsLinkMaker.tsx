"use client";
// The form on /fax-us-link. An office types its fax number and gets a link (and a QR
// code for printed forms) that opens the fax form with that number already filled in.
// Everything is made in the browser: the number is not sent to the server.
import { useState } from "react";
import { PRICE_TIERS, formatPrice } from "@/lib/config";
import { checkFaxNumber } from "@/lib/faxNumberCheck";

type Made = { written: string; link: string; line: string; qr: string };
type Problem = { problem: string; tip: string };

// Draws the QR code as a picture. The QR code is loaded only when the button is pressed.
async function drawQr(text: string): Promise<string> {
  const { default: qrcode } = await import("qrcode-generator");
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const count = code.getModuleCount();
  const cell = 10;
  const quiet = 4; // the white border a QR code needs to be readable
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = (count + quiet * 2) * cell;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (code.isDark(row, col)) ctx.fillRect((col + quiet) * cell, (row + quiet) * cell, cell, cell);
    }
  }
  return canvas.toDataURL("image/png");
}

export default function FaxUsLinkMaker() {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [made, setMade] = useState<Made | null>(null);
  const [copied, setCopied] = useState<"link" | "line" | null>(null);

  async function make() {
    setProblem(null);
    setMade(null);
    setCopied(null);
    const check = checkFaxNumber(value);
    if (!check.ok) return setProblem(check);
    if (check.outside) {
      return setProblem({ problem: `This number is in ${check.outside}.`, tip: "Fax links work for US and Canada fax numbers." });
    }
    if (check.example) {
      return setProblem({ problem: "That's an example number.", tip: "Type your office's real fax number." });
    }
    setBusy(true);
    try {
      const digits = check.written.replace(/\D/g, "");
      const base = `${window.location.origin}/?to=${digits}`;
      // The two endings only tell the stats page whether a fax came from the link or the QR code.
      const link = `${base}&ref=office-link`;
      const qr = await drawQr(`${base}&ref=office-qr`);
      setMade({ written: check.written, link, line: `No fax machine? Fax it to us online: ${link}`, qr });
    } catch {
      setProblem({ problem: "The link couldn't be made.", tip: "Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function copy(what: "link" | "line") {
    if (!made) return;
    try {
      await navigator.clipboard.writeText(made[what]);
      setCopied(what);
    } catch {
      setCopied(null);
    }
  }

  function downloadQr() {
    if (!made) return;
    const a = document.createElement("a");
    a.href = made.qr;
    a.download = "fax-us-qr-code.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return (
    <form
      className="sheet p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        make();
      }}
    >
      <p className="eyebrow">Fax link maker</p>

      <div className="mt-4">
        <label htmlFor="ful-number" className="label">
          Your office&apos;s fax number
        </label>
        <input
          id="ful-number"
          className="field"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setProblem(null);
            setMade(null);
          }}
          placeholder="(212) 555-0123"
          inputMode="tel"
          autoComplete="off"
          maxLength={60}
        />
      </div>

      <div className="mt-4">
        <button type="submit" className="btn-send" disabled={busy}>
          Make my link
        </button>
      </div>

      {problem && (
        <div className="mt-5 rounded-lg border border-line bg-alert-50 p-4 text-sm" role="alert">
          <p className="font-display text-base font-semibold text-alert">{problem.problem}</p>
          <p className="mt-1 text-ink-soft">{problem.tip}</p>
        </div>
      )}

      {made && (
        <div className="mt-5 rounded-lg border border-line bg-signal-50 p-4 text-sm" role="status">
          <p className="font-display text-base font-semibold">Your fax link is ready</p>
          <p className="mt-0.5 text-ink-soft">
            Faxes sent with it go to <span className="font-mono">{made.written}</span>.
          </p>

          <p className="mt-4 font-medium">1. A link for your website or emails</p>
          <input
            readOnly
            aria-label="Your fax link"
            className="field mt-2 font-mono text-xs"
            value={made.link}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-quiet" onClick={() => copy("link")}>
              {copied === "link" ? "Copied" : "Copy link"}
            </button>
            <a href={made.link} target="_blank" rel="noopener" className="btn-quiet">
              Try it
            </a>
          </div>

          <p className="mt-5 font-medium">2. A sentence you can paste</p>
          <p className="mt-2 break-words rounded-lg border border-line bg-white p-3 text-ink-soft">{made.line}</p>
          <div className="mt-2">
            <button type="button" className="btn-quiet" onClick={() => copy("line")}>
              {copied === "line" ? "Copied" : "Copy sentence"}
            </button>
          </div>

          <p className="mt-5 font-medium">3. A QR code for printed forms and letters</p>
          <div className="mt-2 flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- a picture made in the browser, not a hosted image */}
            <img src={made.qr} alt={`QR code that opens a fax form for ${made.written}`} className="h-32 w-32 flex-none rounded border border-line bg-white" />
            <div>
              <p className="text-ink-soft">Scanning it with a phone camera opens the same fax form.</p>
              <button type="button" className="btn-quiet mt-2" onClick={downloadQr}>
                Download QR code
              </button>
            </div>
          </div>

          <p className="mt-5 border-t border-line pt-4 text-xs text-ink-soft">
            Free for your office, with no account. The person sending pays from {formatPrice(PRICE_TIERS[0].cents)} per fax and can check
            the number before paying.
          </p>
        </div>
      )}

      <p className="mt-3 text-xs text-ink-faint">Free, no sign-up. Made on your device: the number you type isn&apos;t sent to us.</p>
    </form>
  );
}
