"use client";
// The form on /photo-to-scan. Photos are cleaned up and the PDF is made in the browser
// (that code is only loaded once a photo is added), so the photos never reach the server.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PRICE_TIERS, formatPrice } from "@/lib/config";
import { handOffFile } from "@/lib/handoff";
import type { Darkness, ScanPage } from "@/lib/photoToScan";

// One 10-page fax, the lowest price. Each page is a full-size picture, so more would strain a phone.
const MAX_PHOTOS = PRICE_TIERS[0].upTo;

type Page = { id: number; file: File; original: string; scan: ScanPage; cleaned: string };

const LEVELS: { value: Darkness; label: string }[] = [
  { value: "lighter", label: "Lighter" },
  { value: "normal", label: "Normal" },
  { value: "darker", label: "Darker" },
];

let nextId = 1;

function freePictures(p: Page) {
  URL.revokeObjectURL(p.original);
  URL.revokeObjectURL(p.cleaned);
}

export default function PhotoToScanMaker() {
  const [pages, setPages] = useState<Page[]>([]);
  const [darkness, setDarkness] = useState<Darkness>("normal");
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(""); // what is being worked on, or empty
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  // Phones get their share menu (Save to Files, Mail, Print); computers get a download.
  const [canShare, setCanShare] = useState(false);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef<Page[]>([]);
  latest.current = pages;

  // Free the preview pictures when the visitor leaves the page.
  useEffect(() => () => latest.current.forEach(freePictures), []);

  useEffect(() => {
    const test = new File(["x"], "scan.pdf", { type: "application/pdf" });
    setCanShare(
      window.matchMedia("(pointer: coarse)").matches && typeof navigator.canShare === "function" && navigator.canShare({ files: [test] }),
    );
  }, []);

  async function add(list: File[]) {
    if (!list.length) return;
    setError("");
    setSaved(false);
    const photos = list.filter((f) => f.type.startsWith("image/"));
    const taken = photos.slice(0, MAX_PHOTOS - pages.length);
    const problems: string[] = [];
    if (photos.length < list.length) problems.push("Only photos can be added here (JPG or PNG).");
    if (taken.length < photos.length) problems.push(`Up to ${MAX_PHOTOS} photos at a time.`);
    try {
      // One at a time: phones can't hold many full-size photos at once.
      for (let i = 0; i < taken.length; i++) {
        setBusy(taken.length > 1 ? `Cleaning up photo ${i + 1} of ${taken.length}…` : "Cleaning up your photo…");
        try {
          const { cleanPhoto } = await import("@/lib/photoToScan");
          const scan = await cleanPhoto(taken[i], darkness);
          const page = { id: nextId++, file: taken[i], original: URL.createObjectURL(taken[i]), scan, cleaned: URL.createObjectURL(scan.preview) };
          setPages((p) => [...p, page]);
        } catch {
          problems.push(`${taken[i].name} couldn't be read. JPG and PNG photos work.`);
        }
      }
    } finally {
      setBusy("");
      setError(problems.join(" "));
    }
  }

  async function changeDarkness(level: Darkness) {
    const before = darkness;
    setDarkness(level);
    setError("");
    setSaved(false);
    if (!pages.length) return;
    setBusy("Updating…");
    const made: { scan: ScanPage; cleaned: string }[] = [];
    try {
      const { cleanPhoto } = await import("@/lib/photoToScan");
      for (const p of pages) {
        const scan = await cleanPhoto(p.file, level);
        made.push({ scan, cleaned: URL.createObjectURL(scan.preview) });
      }
      pages.forEach((p) => URL.revokeObjectURL(p.cleaned));
      setPages(pages.map((p, i) => ({ ...p, ...made[i] })));
    } catch {
      made.forEach((m) => URL.revokeObjectURL(m.cleaned));
      setDarkness(before);
      setError("That didn't work. Please try again.");
    } finally {
      setBusy("");
    }
  }

  function remove(page: Page) {
    freePictures(page);
    setSaved(false);
    setPages((p) => p.filter((x) => x.id !== page.id));
  }

  function moveUp(i: number) {
    setSaved(false);
    setPages((p) => {
      const next = [...p];
      [next[i - 1], next[i]] = [next[i], next[i - 1]];
      return next;
    });
  }

  async function makePdf(): Promise<File | null> {
    setError("");
    setBusy("Making your PDF…");
    try {
      const { buildScanPdf } = await import("@/lib/photoToScan");
      const bytes = await buildScanPdf(pages.map((p) => p.scan));
      return new File([bytes as BlobPart], "scan.pdf", { type: "application/pdf" });
    } catch {
      setError("The PDF couldn't be made. Please try again.");
      return null;
    } finally {
      setBusy("");
    }
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setSaved(true);
  }

  async function save() {
    const file = await makePdf();
    if (!file) return;
    if (!canShare) return download(file);
    try {
      await navigator.share({ files: [file], title: "Scanned pages" });
      setSaved(true);
    } catch (e) {
      // Closing the share menu without choosing anything is not an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) download(file);
    }
  }

  // Carries the PDF to the fax form on the home page, already attached.
  async function fax() {
    const file = await makePdf();
    if (!file) return;
    handOffFile(file);
    router.push("/?ref=photo-to-scan");
  }

  return (
    <form className="sheet p-5 sm:p-6" onSubmit={(e) => e.preventDefault()}>
      <p className="eyebrow">Photo to scan</p>

      <div className="mt-4 rounded-lg border-2 border-dashed border-line px-4 py-6 text-center">
        <p className="text-sm font-medium">{pages.length ? "Add another page" : "Add a photo of your page"}</p>
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            className={pages.length ? "btn-quiet" : "btn-send"}
            disabled={Boolean(busy) || pages.length >= MAX_PHOTOS}
            onClick={() => input.current?.click()}
          >
            Choose photos
          </button>
        </div>
        <p className="mt-3 text-xs text-ink-faint">JPG or PNG · up to {MAX_PHOTOS} photos · one page per photo</p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          aria-label="Photos of your pages"
          onChange={(e) => {
            const chosen = Array.from(e.target.files ?? []);
            e.target.value = "";
            add(chosen);
          }}
        />
      </div>

      <p role="status" className="mt-3 text-sm text-ink-soft empty:hidden">
        {busy}
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-alert">
          {error}
        </p>
      )}

      {pages.length > 0 && (
        <>
          <fieldset className="mt-4" disabled={Boolean(busy)}>
            <legend className="label text-xs">How dark should the writing be?</legend>
            <div className="grid grid-cols-3 gap-2">
              {LEVELS.map((l) => (
                <label
                  key={l.value}
                  className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-2 text-sm ${
                    darkness === l.value ? "border-ink bg-paper-50 font-medium" : "border-line"
                  }`}
                >
                  <input
                    type="radio"
                    name="ps-darkness"
                    value={l.value}
                    checked={darkness === l.value}
                    onChange={() => changeDarkness(l.value)}
                    className="accent-current"
                  />
                  {l.label}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-ink-faint">Faint pencil? Try Darker. Specks on the page? Try Lighter.</p>
          </fieldset>

          <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={showOriginal} onChange={(e) => setShowOriginal(e.target.checked)} className="accent-current" />
            Show the original photo
          </label>

          <ol className="mt-1 space-y-4">
            {pages.map((p, i) => (
              <li key={p.id} className="rounded-lg border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image */}
                <img
                  src={showOriginal ? p.original : p.cleaned}
                  alt={showOriginal ? `Page ${i + 1}, original photo` : `Page ${i + 1}, cleaned up in black and white`}
                  className="max-h-[28rem] w-full rounded-t-lg bg-white object-contain"
                />
                <div className="flex items-center gap-2 border-t border-line py-1 pl-3 pr-1 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    Page {i + 1} <span className="text-ink-faint">· {p.file.name}</span>
                  </span>
                  {i > 0 && (
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => moveUp(i)}
                      className="flex h-11 w-11 flex-none items-center justify-center rounded-md text-base text-ink-soft hover:bg-paper-50 hover:text-ink"
                      aria-label={`Move page ${i + 1} up`}
                    >
                      ↑
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => remove(p)}
                    className="flex h-11 flex-none items-center rounded-md px-2 text-xs text-alert hover:bg-alert-50"
                    aria-label={`Remove page ${i + 1}`}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-5 grid gap-2">
            <button type="button" className="btn-send w-full" disabled={Boolean(busy)} onClick={save}>
              {canShare ? "Save or share the PDF" : "Download the PDF"}
            </button>
            {saved && <p className="text-xs font-medium text-signal-dark">{canShare ? "Done." : "Saved as scan.pdf in your downloads."}</p>}
            <button type="button" className="btn-quiet mt-1 w-full" disabled={Boolean(busy)} onClick={fax}>
              Fax it now · {formatPrice(PRICE_TIERS[0].cents)}
            </button>
            <p className="text-xs text-ink-soft">
              Takes you to the fax form with this PDF already attached. You enter the fax number there; nothing is uploaded or charged until
              you press send.
            </p>
          </div>
        </>
      )}

      <p className="mt-3 text-xs text-ink-faint">Free, no sign-up, no watermark. Made on your device: your photos aren&apos;t sent to us.</p>
    </form>
  );
}
