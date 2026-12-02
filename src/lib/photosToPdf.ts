// The free photos-to-PDF tool (/photos-to-pdf). Turns photos of pages into one PDF,
// entirely in the visitor's browser: the photos are never sent to the server.
import { PDFDocument } from "pdf-lib";

const MAX_SIDE = 2200; // pixels on the long side: sharp enough to read, small enough to send
const MARGIN = 18; // quarter inch, in points

export class UnreadablePhoto extends Error {
  constructor(readonly fileName: string) {
    super(`${fileName} couldn't be read as a photo.`);
  }
}

/**
 * Redraws a photo the right way up (phones store a "turn me" tag that PDFs ignore),
 * shrinks very large ones, and returns it as a JPEG.
 */
export async function photoToJpeg(file: File): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new UnreadablePhoto(file.name);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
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
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new UnreadablePhoto(file.name);
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
}

/** One letter-size page per photo, in the order given. Wide photos get a sideways page. */
export async function buildPhotoPdf(files: File[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Scanned pages");
  for (const file of files) {
    const photo = await photoToJpeg(file);
    const image = await doc.embedJpg(photo.bytes);
    const size: [number, number] = photo.width > photo.height ? [792, 612] : [612, 792];
    const page = doc.addPage(size);
    const fit = Math.min((size[0] - 2 * MARGIN) / photo.width, (size[1] - 2 * MARGIN) / photo.height);
    const w = photo.width * fit;
    const h = photo.height * fit;
    page.drawImage(image, { x: (size[0] - w) / 2, y: (size[1] - h) / 2, width: w, height: h });
  }
  return doc.save();
}
