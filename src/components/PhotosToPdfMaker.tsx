"use client";
// The form on /photos-to-pdf. The PDF is made in the browser (the PDF code is only
// loaded when the button is pressed), so the photos never reach the server.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MAX_DOC_PAGES, PRICE_TIERS, formatPrice } from "@/lib/config";
import { handOffFile } from "@/lib/handoff";

type Picked = { id: number; file: File; thumb: string };
type Result = { file: File; pages: number };

function size(bytes: number): string {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

let nextId = 1;

export default function PhotosToPdfMaker() {
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  // The finished PDF. It is cleared whenever the photos change, so the buttons below
  // never offer a PDF that no longer matches the list.
  const [result, setResult] = useState<Result | null>(null);
  // Phones get their share menu (Save to Files, Mail, Print); computers get a download.
  const [canShare, setCanShare] = useState(false);
  const [onPhone, setOnPhone] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef<Picked[]>([]);
  latest.current = photos;

  // Free the preview pictures when the visitor leaves the page.
  useEffect(() => () => latest.current.forEach((p) => URL.revokeObjectURL(p.thumb)), []);

  function add(list: FileList | null) {
    if (!list) return;
    setError("");
    setResult(null);
    const room = MAX_DOC_PAGES - photos.length;
    const chosen = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (chosen.length < list.length) setError("Only photos can be added here (JPG or PNG).");
    if (chosen.length > room) setError(`Up to ${MAX_DOC_PAGES} photos at a time.`);
    setPhotos((p) => [...p, ...chosen.slice(0, Math.max(room, 0)).map((file) => ({ id: nextId++, file, thumb: URL.createObjectURL(file) }))]);
  }

  function remove(id: number) {
    setResult(null);
    setPhotos((p) => {
      const gone = p.find((x) => x.id === id);
      if (gone) URL.revokeObjectURL(gone.thumb);
      return p.filter((x) => x.id !== id);
    });
  }

  function moveUp(i: number) {
    setResult(null);
    setPhotos((p) => {
      const next = [...p];
      [next[i - 1], next[i]] = [next[i], next[i - 1]];
      return next;
    });
  }

  async function make() {
    if (photos.length === 0) {
      setError("Add at least one photo first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { buildPhotoPdf } = await import("@/lib/photosToPdf");
      const bytes = await buildPhotoPdf(photos.map((p) => p.file));
      const file = new File([bytes as BlobPart], "pages.pdf", { type: "application/pdf" });
      const phone = window.matchMedia("(pointer: coarse)").matches;
      setOnPhone(phone);
      setCanShare(phone && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] }));
      setSaved(false);
      setResult({ file, pages: photos.length });
    } catch (e) {
      const name = e instanceof Error && "fileName" in e ? String((e as { fileName: unknown }).fileName) : "";
      setError(
        name
          ? `${name} couldn't be read. JPG and PNG photos work; remove that one and try again.`
          : "The PDF couldn't be made. Please try again.",
      );
    } finally {
      setBusy(false);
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

  async function saveOrShare() {
    if (!result) return;
    if (!canShare) return download(result.file);
    try {
      await navigator.share({ files: [result.file], title: "Scanned pages" });
      setSaved(true);
    } catch (e) {
      // Closing the share menu without choosing anything is not an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) download(result.file);
    }
  }

  // Carries the PDF to the fax form on the home page, already attached.
  function fax() {
    if (!result) return;
    handOffFile(result.file);
    router.push("/?ref=photos-to-pdf");
  }

  return (
    <form
      className="sheet p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        make();
      }}
    >
      <p className="eyebrow">Photos to PDF</p>

      <div className="mt-4 rounded-lg border-2 border-dashed border-line px-4 py-6 text-center">
        <p className="text-sm font-medium">Add a photo of each page</p>
        <div className="mt-3 flex justify-center">
          <button type="button" className="btn-quiet" onClick={() => input.current?.click()}>
            Choose photos
          </button>
        </div>
        <p className="mt-3 text-xs text-ink-faint">JPG or PNG · up to {MAX_DOC_PAGES} photos · one page per photo</p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {photos.length > 0 && (
        <>
          <ol className="mt-3 divide-y divide-line rounded-lg border border-line">
            {photos.map((p, i) => (
              <li key={p.id} className="flex items-center gap-2 py-1.5 pl-2 pr-1 text-sm">
                <span className="w-4 text-center font-mono text-xs text-ink-faint">{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image */}
                <img src={p.thumb} alt="" className="h-12 w-10 flex-none rounded border border-line bg-white object-cover" />
                <span className="min-w-0 flex-1 truncate">{p.file.name}</span>
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => moveUp(i)}
                    className="flex h-11 w-11 flex-none items-center justify-center rounded-md text-base text-ink-soft hover:bg-paper-50 hover:text-ink"
                    aria-label={`Move ${p.file.name} up`}
                  >
                    ↑
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(p.id)}
                  className="flex h-11 flex-none items-center rounded-md px-2 text-xs text-alert hover:bg-alert-50"
                  aria-label={`Remove ${p.file.name}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>
          {photos.length > 1 && <p className="mt-1 text-xs text-ink-faint">Pages go in this order. Use ↑ to move a page up.</p>}
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-alert">
          {error}
        </p>
      )}

      {!result && (
        <div className="mt-5">
          <button type="submit" className="btn-send" disabled={busy}>
            {busy ? "Making your PDF…" : "Make PDF"}
          </button>
        </div>
      )}

      {result && (
        <div className="mt-5 rounded-lg border border-line bg-signal-50 p-4 text-sm" role="status">
          <p className="font-display text-base font-semibold">Your PDF is ready</p>
          <p className="mt-0.5 font-mono text-xs text-ink-soft">
            {result.pages} {result.pages === 1 ? "page" : "pages"} · {size(result.file.size)}
          </p>

          <p className="mt-4 font-medium">What would you like to do with it?</p>
          <div className="mt-2 grid gap-2">
            <button type="button" className="btn-send w-full" onClick={saveOrShare}>
              {canShare ? "Save or share the PDF" : "Download the PDF"}
            </button>
            <p className="text-xs text-ink-soft">
              {canShare
                ? "Opens your phone's share menu. Choose Save to Files to keep it, or Mail, Messages or Print to send it on."
                : onPhone
                  ? "Saves pages.pdf to your phone's downloads. On an iPhone, look in the Files app under Downloads."
                  : "Saves pages.pdf to your Downloads folder."}
            </p>
            {saved && <p className="text-xs font-medium text-signal-dark">{canShare ? "Done." : "Saved to your downloads."}</p>}

            <button type="button" className="btn-quiet mt-2 w-full" onClick={fax}>
              Fax it now · {formatPrice(PRICE_TIERS[0].cents)}
            </button>
            <p className="text-xs text-ink-soft">
              Takes you to the fax form with this PDF already attached. You enter the fax number there; nothing is uploaded or charged until
              you press send.
            </p>
          </div>
        </div>
      )}

      <p className="mt-3 text-xs text-ink-faint">Free, no sign-up, no watermark. Made on your device: your photos aren&apos;t sent to us.</p>
    </form>
  );
}
