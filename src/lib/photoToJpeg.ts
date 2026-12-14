// Redraws photos in the visitor's browser. Used by the send form (to keep photo faxes
// under the upload limit) and by the free photos-to-PDF tool.
import { MAX_DOC_PAGES, MAX_UPLOAD_BYTES } from "@/lib/config";

export class UnreadablePhoto extends Error {
  constructor(readonly fileName: string) {
    super(`${fileName} couldn't be read as a photo.`);
  }
}

/**
 * Redraws a photo the right way up (phones store a "turn me" tag that PDFs ignore),
 * shrinks very large ones, and returns it as a JPEG. With maxBytes, it lowers the
 * JPEG quality step by step until the photo fits, stopping while text is still clear.
 */
export async function photoToJpeg(
  file: File,
  { maxSide = 2200, qualities = [0.85], maxBytes = Infinity }: { maxSide?: number; qualities?: number[]; maxBytes?: number } = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new UnreadablePhoto(file.name);
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new UnreadablePhoto(file.name);
  ctx.fillStyle = "#fff"; // see-through PNG areas become white paper, not black
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let blob: Blob | null = null;
  for (const quality of qualities) {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= maxBytes) break;
  }
  canvas.width = canvas.height = 0; // iPhones run out of memory if old canvases pile up
  if (!blob) throw new UnreadablePhoto(file.name);
  return { blob, width, height };
}

// An equal share of the upload limit, so a fax made of 50 photos still fits.
const PHOTO_BYTES = Math.floor(MAX_UPLOAD_BYTES / MAX_DOC_PAGES);

/**
 * Makes a large photo small enough to send. 2000 pixels on the long side is about what a
 * fax machine can print on a page. PDFs, small photos, and anything the browser can't
 * open come back unchanged (the server explains what's wrong with a bad file).
 */
export async function shrinkForFax(file: File): Promise<File> {
  const heic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (!heic && (!file.type.startsWith("image/") || file.size <= PHOTO_BYTES)) return file;
  try {
    const { blob } = await photoToJpeg(file, { maxSide: 2000, qualities: [0.8, 0.65, 0.5], maxBytes: PHOTO_BYTES });
    if (!heic && blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
