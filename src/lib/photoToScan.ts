// The free photo-to-scan tool (/photo-to-scan). Turns a photo of a page into plain black
// on white, the way a fax prints, entirely in the visitor's browser: nothing is sent to the server.
import { PDFDocument, PDFName, drawObject, popGraphicsState, pushGraphicsState, concatTransformationMatrix } from "pdf-lib";
import { UnreadablePhoto, photoToJpeg } from "@/lib/photoToJpeg";

export { UnreadablePhoto } from "@/lib/photoToJpeg";

export type Darkness = "lighter" | "normal" | "darker";

/** A cleaned page: one bit per pixel (1 = white), each row padded to a whole byte, as PDFs store it. */
export type ScanPage = { width: number; height: number; bits: Uint8Array; preview: Blob };

// A dot turns black when it is darker than this share of the paper around it.
const CUTOFF: Record<Darkness, number> = { lighter: 0.6, normal: 0.74, darker: 0.84 };
const MAX_SIDE = 2200; // 11 inches at 200 dots per inch, about what a fax can carry
const TILE = 32;
const MARGIN = 18; // quarter inch, in points

/** How bright the paper is around each tile, so a shadow is compared with itself, not with the bright side. */
function paperBrightness(grey: Uint8Array, width: number, height: number) {
  const cols = Math.ceil(width / TILE);
  const rows = Math.ceil(height / TILE);
  const raw = new Float32Array(cols * rows);
  const counts = new Uint32Array(256);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      counts.fill(0);
      const x1 = Math.min(width, (c + 1) * TILE);
      const y1 = Math.min(height, (r + 1) * TILE);
      let n = 0;
      for (let y = r * TILE; y < y1; y++) for (let x = c * TILE; x < x1; x++, n++) counts[grey[y * width + x]]++;
      // The brightest tenth of a tile is paper, even where the tile is full of writing.
      let level = 255;
      for (let left = n * 0.1; level > 0 && (left -= counts[level]) > 0; level--);
      raw[r * cols + c] = level;
    }
  }
  // A tile that is dark all over is ink or the table, not paper: don't let it pass as white.
  const floor = [...raw].sort((a, b) => a - b)[Math.floor(raw.length * 0.9)] * 0.4;
  const smooth = new Float32Array(raw.length);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      let n = 0;
      for (let y = Math.max(0, r - 1); y <= Math.min(rows - 1, r + 1); y++) {
        for (let x = Math.max(0, c - 1); x <= Math.min(cols - 1, c + 1); x++, n++) sum += Math.max(floor, raw[y * cols + x]);
      }
      smooth[r * cols + c] = sum / n;
    }
  }
  return { cols, rows, level: smooth };
}

/** True for each dot that should print black. */
function findInk(grey: Uint8Array, width: number, height: number, cutoff: number): Uint8Array {
  const { cols, rows, level } = paperBrightness(grey, width, height);
  const ink = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const ty = Math.min(rows - 1, Math.max(0, (y + 0.5) / TILE - 0.5));
    const r0 = Math.floor(ty);
    const r1 = Math.min(rows - 1, r0 + 1);
    const fy = ty - r0;
    for (let x = 0; x < width; x++) {
      const tx = Math.min(cols - 1, Math.max(0, (x + 0.5) / TILE - 0.5));
      const c0 = Math.floor(tx);
      const c1 = Math.min(cols - 1, c0 + 1);
      const fx = tx - c0;
      const top = level[r0 * cols + c0] * (1 - fx) + level[r0 * cols + c1] * fx;
      const bottom = level[r1 * cols + c0] * (1 - fx) + level[r1 * cols + c1] * fx;
      if (grey[y * width + x] < (top * (1 - fy) + bottom * fy) * cutoff) ink[y * width + x] = 1;
    }
  }
  return ink;
}

/** Camera grain shows up as single black dots with nothing next to them. */
function isSpeck(ink: Uint8Array, width: number, height: number, x: number, y: number): boolean {
  for (let j = Math.max(0, y - 1); j <= Math.min(height - 1, y + 1); j++) {
    for (let i = Math.max(0, x - 1); i <= Math.min(width - 1, x + 1); i++) {
      if ((i !== x || j !== y) && ink[j * width + i]) return false;
    }
  }
  return true;
}

export async function cleanPhoto(file: File, darkness: Darkness): Promise<ScanPage> {
  // photoToJpeg turns the photo the right way up and limits its size.
  const photo = await photoToJpeg(file, { maxSide: MAX_SIDE, qualities: [0.95] });
  const { width, height } = photo;
  const bitmap = await createImageBitmap(photo.blob);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new UnreadablePhoto(file.name);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const pixels = ctx.getImageData(0, 0, width, height);
  const d = pixels.data;
  const grey = new Uint8Array(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000;

  const ink = findInk(grey, width, height, CUTOFF[darkness]);
  const rowBytes = Math.ceil(width / 8);
  const bits = new Uint8Array(rowBytes * height).fill(255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const black = ink[i] === 1 && !isSpeck(ink, width, height, x, y);
      if (black) bits[y * rowBytes + (x >> 3)] &= ~(0x80 >> (x & 7));
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = black ? 0 : 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const preview = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  canvas.width = canvas.height = 0; // iPhones run out of memory if old canvases pile up
  if (!preview) throw new UnreadablePhoto(file.name);
  return { width, height, bits, preview };
}

/** One letter-size page per photo, in the order given. Wide photos get a sideways page. */
export async function buildScanPdf(pages: ScanPage[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Scanned pages");
  for (const { width, height, bits } of pages) {
    // Stored as real one-bit black and white, which keeps the file small.
    const image = doc.context.register(
      doc.context.flateStream(bits, {
        Type: "XObject",
        Subtype: "Image",
        Width: width,
        Height: height,
        ColorSpace: "DeviceGray",
        BitsPerComponent: 1,
      }),
    );
    const size: [number, number] = width > height ? [792, 612] : [612, 792];
    const page = doc.addPage(size);
    const fit = Math.min((size[0] - 2 * MARGIN) / width, (size[1] - 2 * MARGIN) / height);
    const w = width * fit;
    const h = height * fit;
    const name = PDFName.of("Scan");
    page.node.setXObject(name, image);
    page.pushOperators(
      pushGraphicsState(),
      concatTransformationMatrix(w, 0, 0, h, (size[0] - w) / 2, (size[1] - h) / 2),
      drawObject(name),
      popGraphicsState(),
    );
  }
  return doc.save();
}
