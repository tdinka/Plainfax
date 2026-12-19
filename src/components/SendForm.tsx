"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import WebcamCapture from "@/components/WebcamCapture";
import { MAX_DOC_PAGES, MAX_LETTER_CHARS, MAX_UPLOAD_BYTES } from "@/lib/config";
import { takeHandedOffFile } from "@/lib/handoff";
import { shrinkForFax } from "@/lib/photoToJpeg";
import { visitSource } from "@/lib/visitSource";

// thumb: a preview of a photo, so people can check it before sending (PDFs have none).
type Picked = { id: string; file: File; thumb?: string };

function formatAsTyped(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

// Counts an error the form caught before uploading (kind only), for the stats page.
function report(kind: "no_file" | "number_incomplete" | "too_many_files" | "too_big" | "network") {
  fetch("/api/form-errors", { method: "POST", body: JSON.stringify({ kind }), keepalive: true }).catch(() => {});
}

// Counts a step on the way to adding a document (kind only), to see where visitors stop.
// Each kind is counted at most once per page load, so repeat clicks don't inflate it.
const stepsSent = new Set<string>();
function step(kind: string) {
  if (stepsSent.has(kind)) return;
  stepsSent.add(kind);
  fetch("/api/form-errors", { method: "POST", body: JSON.stringify({ kind: `step:${kind}` }), keepalive: true }).catch(() => {});
}
function fileKind(f: File): string {
  const n = f.name.toLowerCase();
  if (f.type === "application/pdf" || n.endsWith(".pdf")) return "added_pdf";
  if (/hei[cf]/.test(f.type) || /\.hei[cf]$/.test(n)) return "added_heic";
  if (f.type.startsWith("image/")) return "added_image";
  if (/\.(docx?|odt|rtf|pages)$/.test(n) || f.type.includes("word")) return "added_word";
  return "added_other";
}
const onPhone = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

function size(bytes: number): string {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// Line icons for the three ways to add a document. Decorative: the button text says it all.
const ICONS = {
  file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 18v-6M9 15l3-3 3 3",
  camera: "M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  type: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4M13 20h7",
};
function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 flex-none text-signal" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

export default function SendForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const dropZone = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<Picked[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const [preparing, setPreparing] = useState(0); // photos still being shrunk
  const [leftOut, setLeftOut] = useState(0); // files over the limit that were not added
  const [wordFiles, setWordFiles] = useState<string[]>([]); // Word files picked, which we can't fax as they are
  const typedInput = useRef<HTMLTextAreaElement>(null);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [webcam, setWebcam] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [to, setTo] = useState("");
  const [email, setEmail] = useState("");
  const [cover, setCover] = useState(false);
  const [coverDetails, setCoverDetails] = useState({ toName: "", fromName: "", fromContact: "", subject: "", message: "" });
  const [error, setError] = useState<string | null>(null);
  const [needDoc, setNeedDoc] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fromLink, setFromLink] = useState(false);

  // An office's "fax us" link (made on /fax-us-link) ends in ?to=2125550123, so the
  // number is already filled in. The visitor can still see it and change it.
  useEffect(() => {
    const given = (new URLSearchParams(window.location.search).get("to") || "").replace(/\D/g, "");
    const ten = given.length === 11 && given.startsWith("1") ? given.slice(1) : given;
    if (ten.length !== 10) return;
    setTo((cur) => cur || formatAsTyped(ten));
    setFromLink(true);
  }, []);

  // A free tool page (such as /photos-to-pdf) can hand over the PDF it just made, so it
  // is already attached here. Nothing is uploaded until the visitor presses the send button.
  useEffect(() => {
    const handed = takeHandedOffFile();
    if (!handed) return;
    setFiles((cur) => (cur.length ? cur : [{ id: `${handed.name}-${handed.size}-handoff`, file: handed }]));
    dropZone.current?.scrollIntoView({ block: "center" });
  }, []);

  const add = (list: FileList | File[] | null) => {
    if (!list) return;
    let chosen = Array.from(list);
    if (!chosen.length) return;
    chosen.forEach((f) => step(fileKind(f)));
    // Word files can be picked (so they aren't greyed out with no reason given), but they
    // need to be saved as PDF first. Say so right here instead of after uploading.
    const words = chosen.filter((f) => fileKind(f) === "added_word");
    setWordFiles(words.map((f) => f.name));
    chosen = chosen.filter((f) => fileKind(f) !== "added_word");
    if (!chosen.length) return;
    const taken = chosen.slice(0, Math.max(0, MAX_DOC_PAGES - files.length - preparing));
    setLeftOut(chosen.length - taken.length);
    if (taken.length < chosen.length) report("too_many_files");
    setError(null);
    setNeedDoc(false);
    setPreparing((n) => n + taken.length);
    // One at a time, in the order chosen: phones can't hold many full-size photos at once.
    queue.current = queue.current.then(async () => {
      for (const original of taken) {
        const file = await shrinkForFax(original);
        const picked = {
          id: `${file.name}-${file.size}-${Math.random()}`,
          file,
          thumb: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        };
        setFiles((cur) => [...cur, picked]);
        setPreparing((n) => n - 1);
      }
    });
  };
  const remove = (id: string) => {
    setLeftOut(0);
    setFiles((cur) => {
      const gone = cur.find((f) => f.id === id);
      if (gone?.thumb) URL.revokeObjectURL(gone.thumb);
      return cur.filter((f) => f.id !== id);
    });
  };
  const moveUp = (i: number) =>
    setFiles((cur) => {
      if (i === 0) return cur;
      const copy = [...cur];
      [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
      return copy;
    });

  const digits = to.replace(/\D/g, "");
  const total = files.reduce((n, f) => n + f.file.size, 0);
  const tooBig = total > MAX_UPLOAD_BYTES;
  // Until there's something to fax, adding it is the main action: "Choose files" gets the
  // send-button look and the send button steps back. Most form errors were people pressing
  // send before adding anything.
  const hasDoc = files.length > 0 || preparing > 0 || typed.trim().length > 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preparing) return;
    if (tooBig) {
      // The reminder is already showing under the document box; bring it into view.
      report("too_big");
      dropZone.current?.scrollIntoView({ block: "center" });
      return;
    }
    if (!files.length && !typed.trim()) {
      // People often press the main button first, before adding anything. Show the
      // document box with a reminder. It doesn't open the file chooser by itself,
      // because that would cover the "Type it instead" choice.
      report("no_file");
      step(onPhone() ? "no_file_phone" : "no_file_computer");
      setError(null);
      setNeedDoc(true);
      dropZone.current?.scrollIntoView({ block: "center" });
      typedInput.current?.focus({ preventScroll: true });
      return;
    }
    if (digits.length !== 10) {
      report("number_incomplete");
      return setError("Enter the 10-digit fax number you're sending to.");
    }
    setBusy(true);
    setError(null);
    const form = new FormData();
    files.forEach((f) => form.append("files", f.file));
    if (typed.trim()) form.append("typed", typed);
    form.append("to", to);
    form.append("email", email);
    // Where this visit came from (e.g. "gads"), saved with the fax so stats can count sales by source.
    const ref = visitSource();
    if (ref) form.append("ref", ref);
    if (cover) {
      form.append("cover", "1");
      form.append("coverDetails", JSON.stringify(coverDetails));
    }
    try {
      const res = await fetch("/api/faxes", { method: "POST", body: form }).catch((err) => {
        // Never reached the server (connection dropped), so the server didn't count it.
        report("network");
        throw err;
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong. Please try again.");
      router.push(`/f/${body.token}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="sheet p-5 sm:p-6" noValidate>
      <p className="eyebrow">New fax</p>

      {/* 1. Document */}
      <div className="mt-4">
        <span className="label">Document</span>
        <div
          ref={dropZone}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            add(e.dataTransfer.files);
          }}
          className={`rounded-lg border-2 border-dashed px-4 py-6 text-center transition ${
            dragging ? "border-signal bg-signal-50" : needDoc ? "border-alert bg-alert-50" : "border-line bg-paper-50"
          }`}
        >
          {needDoc && (
            <p role="alert" className="mb-2 text-sm font-medium text-alert">
              {typing ? "First, type your fax or add a file." : "First, add your document, or type your fax here."}
            </p>
          )}
          <p className="hidden text-sm text-ink-soft sm:block">Drop a PDF or photos here, or</p>
          <p className="text-sm font-medium sm:hidden">Add your document</p>
          <div className="mx-auto mt-3 flex max-w-[240px] flex-col gap-2">
            <button
              type="button"
              className={hasDoc ? "btn-quiet !justify-start !gap-3" : "btn-send !justify-start !gap-3 !px-4 !py-2.5 !text-sm [&_svg]:!text-white"}
              onClick={() => {
                step("picker");
                fileInput.current?.click();
              }}
            >
              <Icon name="file" />
              {files.length ? "Add more files" : "Choose files"}
            </button>
            {/* One photo per page, so after the first it asks for the next one. Phones and tablets
                open their own camera; computers use the webcam panel below. */}
            {!webcam && (
              <button
                type="button"
                className="btn-quiet !justify-start !gap-3"
                onClick={() => {
                  step("camera");
                  if (window.matchMedia("(pointer: coarse)").matches) return cameraInput.current?.click();
                  setWebcam(true);
                  setNeedDoc(false);
                }}
              >
                <Icon name="camera" />
                {files.length ? "Photograph next page" : "Take a photo"}
              </button>
            )}
            {!typing && (
              <button
                type="button"
                className="btn-quiet !justify-start !gap-3"
                onClick={() => {
                  step("typing");
                  setTyping(true);
                  setNeedDoc(false);
                }}
              >
                <Icon name="type" />
                Type it instead
              </button>
            )}
          </div>
          <p className="mt-3 text-xs text-ink-faint">PDF, JPG or PNG · up to 50 pages · 20 MB total</p>
          <p className="mt-1 text-xs text-ink-faint">
            Word or Google Doc? Save it as a PDF first: in Word, File › Save As › PDF; in Google Docs, File › Download › PDF.
          </p>
          <input
            ref={fileInput}
            id="files"
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png,image/heic,image/heif,.pdf,.jpg,.jpeg,.png,.heic,.heif,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.doc,.docx"
            className="hidden"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={cameraInput}
            id="camera"
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        {preparing > 0 && (
          <p role="status" className="mt-2 text-sm text-ink-soft">
            Getting your files ready… {preparing} to go
          </p>
        )}
        {wordFiles.length > 0 && (
          <p role="alert" className="mt-2 rounded-lg bg-alert-50 px-3 py-2 text-sm text-alert">
            {wordFiles.join(", ")} {wordFiles.length === 1 ? "is a Word file" : "are Word files"}, and a fax needs a PDF. Open it
            in Word, Pages or Google Docs and save or download it as a PDF, then choose that. Or use &ldquo;Type it
            instead&rdquo; for a short letter.
          </p>
        )}
        {leftOut > 0 && (
          <p role="alert" className="mt-2 rounded-lg bg-alert-50 px-3 py-2 text-sm text-alert">
            A fax can have up to {MAX_DOC_PAGES} files, so {leftOut === 1 ? "the last one wasn't added" : `the last ${leftOut} weren't added`}. Send the rest as a second fax.
          </p>
        )}
        {tooBig && (
          <p role="alert" className="mt-2 rounded-lg bg-alert-50 px-3 py-2 text-sm text-alert">
            Your files add up to {size(total)}, and the limit is {size(MAX_UPLOAD_BYTES)}. Remove some, or split them into two faxes.
          </p>
        )}

        {webcam && <WebcamCapture pages={files.length + preparing} onPicture={(file) => add([file])} onClose={() => setWebcam(false)} />}

        {typing && (
          <div className="mt-3">
            <div className="flex items-center justify-between">
              <label htmlFor="typed" className="label mb-0">
                Type your fax
              </label>
              <button
                type="button"
                className="flex h-11 items-center rounded-md px-2 text-xs text-alert hover:bg-alert-50"
                onClick={() => {
                  setTyped("");
                  setTyping(false);
                }}
              >
                Remove
              </button>
            </div>
            <textarea
              ref={typedInput}
              id="typed"
              rows={9}
              autoFocus
              maxLength={MAX_LETTER_CHARS}
              className="field"
              placeholder={"To whom it may concern,\n\n..."}
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                setNeedDoc(false);
                setError(null);
              }}
            />
            <p className="mt-1 text-xs text-ink-faint">
              {files.length ? "Sent as plain typed pages, before your files." : "Sent as a plain typed page. No file needed."}
            </p>
          </div>
        )}

        {files.length > 0 && (
          <>
            <ol className="mt-3 divide-y divide-line rounded-lg border border-line">
              {files.map((f, i) => (
                <li key={f.id} className="flex items-center gap-2 py-1.5 pl-2 pr-1 text-sm">
                  <span className="w-4 text-center font-mono text-xs text-ink-faint">{i + 1}</span>
                  {f.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image
                    <img src={f.thumb} alt="" className="h-12 w-10 flex-none rounded border border-line bg-white object-cover" />
                  ) : (
                    <span aria-hidden className="flex h-12 w-10 flex-none items-center justify-center rounded border border-line bg-paper-50 font-mono text-[10px] text-ink-faint">
                      PDF
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{f.file.name}</span>
                    <span className="block font-mono text-xs text-ink-faint">{size(f.file.size)}</span>
                  </span>
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => moveUp(i)}
                      className="flex h-11 w-11 flex-none items-center justify-center rounded-md text-base text-ink-soft hover:bg-paper-50 hover:text-ink"
                      aria-label={`Move ${f.file.name} up`}
                    >
                      ↑
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(f.id)}
                    className="flex h-11 flex-none items-center rounded-md px-2 text-xs text-alert hover:bg-alert-50"
                    aria-label={`Remove ${f.file.name}`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ol>
            {files.length > 1 && <p className="mt-1 text-xs text-ink-faint">Faxed in this order. Use ↑ to move a page up.</p>}
          </>
        )}
      </div>

      {/* 2. Number */}
      <div className="mt-5">
        <label htmlFor="to" className="label">
          Fax number to send to
        </label>
        <input
          id="to"
          inputMode="tel"
          autoComplete="off"
          placeholder="(212) 555-0123"
          className="field font-mono tracking-wide"
          value={to}
          onChange={(e) => {
            setTo(formatAsTyped(e.target.value));
            setFromLink(false);
          }}
        />
        <p className="mt-1 text-xs text-ink-faint">
          {fromLink ? "Filled in from the link you followed. Check it matches the office's fax number." : "US and Canada numbers."}
        </p>
      </div>

      {/* 3. Cover page */}
      <div className="mt-5 rounded-lg border border-line">
        <label className="flex cursor-pointer items-center gap-3 px-3 py-3 text-sm">
          <input id="cover" type="checkbox" checked={cover} onChange={(e) => setCover(e.target.checked)} className="h-4 w-4 accent-signal" />
          <span className="font-medium">Add a cover page</span>
          <span className="ml-auto text-xs text-ink-faint">free</span>
        </label>
        {cover && (
          <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-2">
            {(
              [
                ["toName", "To (name or office)", "Dr. Lee's office"],
                ["fromName", "From (your name)", "Jordan Smith"],
                ["fromContact", "Reply to (phone or email)", "(555) 555-0199"],
                ["subject", "Subject", "Signed lease"],
              ] as const
            ).map(([key, label, ph]) => (
              <div key={key}>
                <label htmlFor={`cover-${key}`} className="label text-xs">
                  {label}
                </label>
                <input
                  id={`cover-${key}`}
                  className="field py-2 text-sm"
                  placeholder={ph}
                  maxLength={key === "subject" ? 90 : 80}
                  value={coverDetails[key]}
                  onChange={(e) => setCoverDetails({ ...coverDetails, [key]: e.target.value })}
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label htmlFor="cover-message" className="label text-xs">
                Message
              </label>
              <textarea
                id="cover-message"
                rows={3}
                maxLength={1500}
                className="field py-2 text-sm"
                placeholder="Please see the attached pages."
                value={coverDetails.message}
                onChange={(e) => setCoverDetails({ ...coverDetails, message: e.target.value })}
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. Email */}
      <div className="mt-5">
        <label htmlFor="email" className="label">
          Email for updates <span className="font-normal text-ink-faint">(optional)</span>
        </label>
        <input id="email" type="email" autoComplete="email" className="field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <p className="mt-1 text-xs text-ink-faint">We'll email your status link, your receipt, and the delivery confirmation. Nothing else.</p>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-alert-50 px-3 py-2 text-sm text-alert">
          {error}
        </p>
      )}

      <button type="submit" className={`${hasDoc ? "btn-send" : "btn-quiet !py-3 text-ink-soft"} mt-5 w-full`} disabled={busy || preparing > 0}>
        {preparing > 0 ? "Getting your files ready…" : busy ? "Preparing your fax…" : hasDoc ? "Review price and send" : "Add your document above to continue"}
      </button>
      <p className="mt-2 text-center text-xs text-ink-faint">You'll see the exact page count and price before paying.</p>
      <p className="mt-1 text-center text-xs text-ink-faint">
        <span className="inline-block">Card payment by Stripe ·</span> <span className="inline-block">Full refund if it can't be delivered ·</span>{" "}
        <span className="inline-block">Your document is deleted after sending</span>
      </p>
    </form>
  );
}
