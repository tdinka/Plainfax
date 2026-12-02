"use client";
// The form on /photos-to-pdf. The PDF is made in the browser (the PDF code is only
// loaded when the button is pressed), so the photos never reach the server.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAX_DOC_PAGES, PRICE_TIERS, formatPrice } from "@/lib/config";

type Picked = { id: number; file: File; thumb: string };

let nextId = 1;

export default function PhotosToPdfMaker() {
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef<Picked[]>([]);
  latest.current = photos;

  // Free the preview pictures when the visitor leaves the page.
  useEffect(() => () => latest.current.forEach((p) => URL.revokeObjectURL(p.thumb)), []);

  function add(list: FileList | null) {
    if (!list) return;
    setError("");
    setMade(false);
    const room = MAX_DOC_PAGES - photos.length;
    const chosen = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (chosen.length < list.length) setError("Only photos can be added here (JPG or PNG).");
    if (chosen.length > room) setError(`Up to ${MAX_DOC_PAGES} photos at a time.`);
    setPhotos((p) => [...p, ...chosen.slice(0, Math.max(room, 0)).map((file) => ({ id: nextId++, file, thumb: URL.createObjectURL(file) }))]);
  }

  function remove(id: number) {
    setMade(false);
    setPhotos((p) => {
      const gone = p.find((x) => x.id === id);
      if (gone) URL.revokeObjectURL(gone.thumb);
      return p.filter((x) => x.id !== id);
    });
  }

  function moveUp(i: number) {
    setMade(false);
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
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "pages.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMade(true);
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

      <div className="mt-5">
        <button type="submit" className="btn-send" disabled={busy}>
          {busy ? "Making your PDF…" : "Make PDF"}
        </button>
      </div>
      <p className="mt-3 text-xs text-ink-faint">Free, no sign-up, no watermark. Made on your device: your photos aren&apos;t sent to us.</p>

      {made && (
        <div className="mt-5 rounded-lg border border-line bg-signal-50 p-4 text-sm" role="status">
          <p className="font-medium">Your PDF is in your downloads.</p>
          <p className="mt-1 text-ink-soft">
            Need to fax it? Send it from here for {formatPrice(PRICE_TIERS[0].cents)}, with no subscription and a free cover page.
          </p>
          <Link href="/" className="mt-2 inline-flex min-h-11 items-center font-medium underline">
            Send a fax online
          </Link>
        </div>
      )}
    </form>
  );
}
