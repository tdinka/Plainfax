// The free photos-to-PDF tool (/photos-to-pdf). Turns photos of pages into one PDF,
// entirely in the visitor's browser: the photos are never sent to the server.
import { PDFDocument } from "pdf-lib";
import { photoToJpeg } from "@/lib/photoToJpeg";

export { UnreadablePhoto } from "@/lib/photoToJpeg";

const MARGIN = 18; // quarter inch, in points

/** One letter-size page per photo, in the order given. Wide photos get a sideways page. */
export async function buildPhotoPdf(files: File[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Scanned pages");
  for (const file of files) {
    const photo = await photoToJpeg(file);
    const image = await doc.embedJpg(await photo.blob.arrayBuffer());
    const size: [number, number] = photo.width > photo.height ? [792, 612] : [612, 792];
    const page = doc.addPage(size);
    const fit = Math.min((size[0] - 2 * MARGIN) / photo.width, (size[1] - 2 * MARGIN) / photo.height);
    const w = photo.width * fit;
    const h = photo.height * fit;
    page.drawImage(image, { x: (size[0] - w) / 2, y: (size[1] - h) / 2, width: w, height: h });
  }
  return doc.save();
}
