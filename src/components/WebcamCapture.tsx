"use client";

import { useEffect, useRef, useState } from "react";

// Width divided by height of a Letter page. Webcams film sideways, so we keep only the
// page-shaped middle of the picture; otherwise the document would be faxed at half size.
const PAGE_SHAPE = 8.5 / 11;

function explain(err: unknown): string {
  const name = err instanceof Error ? err.name : "";
  if (name === "NotAllowedError") return "Your browser is blocking the camera. Allow it for this site and try again, or choose a file instead.";
  if (name === "NotFoundError") return "We couldn't find a camera on this computer. Choose a file, or open this page on your phone to take photos.";
  return "The camera didn't start. Close other apps that may be using it and try again, or choose a file instead.";
}

/**
 * Takes pictures of paper pages with a computer's camera. Phones and tablets use their own
 * camera app instead (see SendForm). Pictures stay in the browser until the form is sent.
 */
export default function WebcamCapture({ pages, onPicture, onClose }: { pages: number; onPicture: (file: File) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null);

  // Turn the camera on when this opens, and always off when it closes.
  useEffect(() => {
    let stream: MediaStream | null = null;
    let closed = false;
    setError(null);
    setReady(false);
    panel.current?.scrollIntoView({ block: "nearest" });
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera support");
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 3840 }, height: { ideal: 2160 } } });
        if (closed) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          await video.current.play().catch(() => {});
        }
      } catch (err) {
        if (!closed) setError(explain(err));
      }
    })();
    return () => {
      closed = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [attempt]);

  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);

  function take() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const w = Math.min(v.videoWidth, v.videoHeight * PAGE_SHAPE);
    const h = Math.min(v.videoHeight, v.videoWidth / PAGE_SHAPE);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w);
    canvas.height = Math.round(h);
    canvas.getContext("2d")?.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return setError("That picture didn't work. Please try again.");
        const file = new File([blob], `Photo ${pages + 1}.jpg`, { type: "image/jpeg" });
        setShot({ file, url: URL.createObjectURL(blob) });
      },
      "image/jpeg",
      0.9,
    );
  }

  return (
    <div ref={panel} className="mt-3 rounded-lg border border-line p-3" role="group" aria-label="Take a photo of your document">
      {error && (
        <p role="alert" className="text-sm text-alert">
          {error}
        </p>
      )}
      {/* Hidden, not removed, on an error: "Try again" needs the video element to still be here. */}
      <div className={error ? "hidden" : ""}>
        <p className="text-sm text-ink-soft" aria-live="polite">
          {shot ? "Can you read every word? If not, take it again." : "Hold one page up so it fills the frame, in good light."}
        </p>
        <div className="relative mx-auto mt-3 aspect-[17/22] max-w-[340px] overflow-hidden rounded border border-line bg-ink">
          <video ref={video} muted playsInline onLoadedData={() => setReady(true)} className="h-full w-full object-cover" />
          {shot && (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image
            <img src={shot.url} alt="The picture you just took" className="absolute inset-0 h-full w-full object-cover" />
          )}
          {!ready && <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white">Starting your camera. Your browser may ask you to allow it.</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {error && (
          <button type="button" className="btn-quiet" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        )}
        {!error && !shot && (
          <button type="button" className="btn-quiet" disabled={!ready} onClick={take}>
            {pages ? "Take next page" : "Take picture"}
          </button>
        )}
        {!error && shot && (
          <>
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                onPicture(shot.file);
                setShot(null);
              }}
            >
              Use this picture
            </button>
            <button type="button" className="btn-quiet" onClick={() => setShot(null)}>
              Retake
            </button>
          </>
        )}
        <button type="button" className="btn-quiet" onClick={onClose}>
          {pages && !shot ? "Done" : "Cancel"}
        </button>
      </div>
    </div>
  );
}
