// Builds the one PDF that gets faxed: optional cover page + every uploaded file.
// Also makes the delivery confirmation PDF people can download afterwards.
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { FormErrorKind } from "@/lib/formErrors";
import { isOfficeFile, officeToPdf } from "@/lib/officeToPdf";

const LETTER: [number, number] = [612, 792]; // 8.5 x 11 in, in points
const MARGIN = 36;

export type UploadedFile = { name: string; type: string; bytes: Uint8Array };

export type CoverDetails = {
  toName?: string;
  fromName?: string;
  fromContact?: string; // phone or email for replies
  subject?: string;
  message?: string;
};

export class UserFacingError extends Error {
  constructor(message: string, readonly kind?: FormErrorKind) {
    super(message);
  }
}

/**
 * The fax cover page uses the built-in Helvetica font, which only covers
 * Western European letters. Swap curly quotes and dashes for plain ones and
 * replace anything else it can't draw with "?", so a stray emoji never crashes a send.
 */
export function toFaxSafeText(input: string | undefined, max = 2000): string {
  if (!input) return "";
  return input
    .slice(0, max)
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—−]/g, "-")
    .replace(/…/g, "...")
    .replace(/ /g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\n\x20-\x7E\u00A1-\u00FF]/gu, "?"); // one "?" per emoji or non-Latin letter
}

function kind(file: UploadedFile): "pdf" | "jpg" | "png" | "heic" | "office" | "other" {
  const n = file.name.toLowerCase();
  const t = file.type.toLowerCase();
  if (t === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (isOfficeFile(n, t)) return "office";
  if (t === "image/jpeg" || /\.jpe?g$/.test(n)) return "jpg";
  if (t === "image/png" || n.endsWith(".png")) return "png";
  if (t.includes("heic") || t.includes("heif") || /\.hei[cf]$/.test(n)) return "heic";
  return "other";
}

/** Sniff the first bytes so a renamed file can't sneak through. */
function looksLike(bytes: Uint8Array, k: "pdf" | "jpg" | "png"): boolean {
  if (k === "pdf") return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
  if (k === "jpg") return bytes[0] === 0xff && bytes[1] === 0xd8;
  return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47; // .PNG
}

/**
 * Phone cameras save photos the way the sensor captured them, plus an EXIF
 * "orientation" tag saying how to turn them for viewing. Browsers follow the
 * tag (so the form's thumbnail looks right), but the PDF doesn't, so we read it
 * and turn the photo ourselves. Returns how far to turn it clockwise.
 * Mirrored orientations (2, 4, 5, 7), which cameras don't produce, are treated
 * as their nearest plain rotation.
 */
export function jpegRotation(bytes: Uint8Array): 0 | 90 | 180 | 270 {
  const u16 = (i: number, le: boolean) => (le ? bytes[i] | (bytes[i + 1] << 8) : (bytes[i] << 8) | bytes[i + 1]);
  const u32 = (i: number, le: boolean) => (le ? u16(i, true) + u16(i + 2, true) * 0x10000 : u16(i, false) * 0x10000 + u16(i + 2, false));
  let i = 2; // after the FFD8 start marker
  while (i + 4 <= bytes.length && bytes[i] === 0xff) {
    const marker = bytes[i + 1];
    if (marker === 0xda || marker === 0xd9) break; // image data starts; no EXIF before it
    const len = u16(i + 2, false);
    // APP1 segment that starts with "Exif\0\0", followed by a TIFF header.
    if (marker === 0xe1 && bytes[i + 4] === 0x45 && bytes[i + 5] === 0x78 && bytes[i + 6] === 0x69 && bytes[i + 7] === 0x66) {
      const tiff = i + 10;
      const le = bytes[tiff] === 0x49; // "II" = little-endian, "MM" = big-endian
      const ifd = tiff + u32(tiff + 4, le);
      const count = ifd + 2 <= bytes.length ? u16(ifd, le) : 0;
      for (let e = 0; e < count; e++) {
        const entry = ifd + 2 + e * 12;
        if (entry + 12 > bytes.length) break;
        if (u16(entry, le) === 0x0112) {
          const o = u16(entry + 8, le);
          return o === 3 || o === 4 ? 180 : o === 6 || o === 7 ? 90 : o === 8 || o === 5 ? 270 : 0;
        }
      }
      return 0;
    }
    i += 2 + len;
  }
  return 0;
}

export async function buildDocument(files: UploadedFile[]): Promise<{ doc: PDFDocument; pageCount: number }> {
  const out = await PDFDocument.create();

  for (const original of files) {
    let file = original;
    let k = kind(file);
    if (k === "office") {
      // Word, Pages, OpenDocument or RTF: turn it into a PDF first, then fax that.
      const pdf = await officeToPdf(file.name, file.type, file.bytes);
      if (!pdf) {
        throw new UserFacingError(
          `We couldn't open ${file.name}. Save it as a PDF and upload that instead: in Word or Pages, use File › Export or Save As › PDF.`,
          "office_failed",
        );
      }
      file = { name: file.name, type: "application/pdf", bytes: pdf };
      k = "pdf";
    }
    if (k === "heic") {
      throw new UserFacingError(
        `${file.name} is an iPhone HEIC photo. Choose it from your Photos library instead of Files (iPhone converts it to JPG), or save it as JPG first.`,
        "heic",
      );
    }
    if (k === "other") {
      throw new UserFacingError(`${file.name} isn't a file type we can fax. Use a PDF, a photo (JPG or PNG), or a Word or Pages document.`, "wrong_type");
    }
    if (!looksLike(file.bytes, k)) {
      throw new UserFacingError(`${file.name} looks damaged or isn't really a ${k.toUpperCase()} file.`, "damaged");
    }

    if (k === "pdf") {
      let src: PDFDocument;
      try {
        src = await PDFDocument.load(file.bytes);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (/encrypt/i.test(msg)) {
          throw new UserFacingError(`${file.name} is password-protected. Remove the password and upload it again.`, "password_pdf");
        }
        throw new UserFacingError(`We couldn't read ${file.name}. Try saving it as a new PDF and uploading again.`, "unreadable_pdf");
      }
      const pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach((p) => out.addPage(p));
    } else {
      const img = k === "jpg" ? await out.embedJpg(file.bytes) : await out.embedPng(file.bytes);
      const turn = k === "jpg" ? jpegRotation(file.bytes) : 0;
      // Size as it will look once turned upright.
      const [uw, uh] = turn === 90 || turn === 270 ? [img.height, img.width] : [img.width, img.height];
      const page = out.addPage(LETTER);
      // Wide photos go on a landscape page so they print bigger.
      if (uw > uh) page.setSize(LETTER[1], LETTER[0]);
      const { width: pw, height: ph } = page.getSize();
      // Fit inside the margins, scaling small images up and large ones down.
      const scale = Math.min((pw - MARGIN * 2) / uw, (ph - MARGIN * 2) / uh);
      const w = img.width * scale;
      const h = img.height * scale;
      // Bottom-left corner of the upright photo, centered on the page.
      const bx = (pw - uw * scale) / 2;
      const by = (ph - uh * scale) / 2;
      // pdf-lib turns counter-clockwise around the point it draws from, so that
      // point moves to whichever corner ends up at the bottom-left.
      if (turn === 90) page.drawImage(img, { x: bx, y: by + w, width: w, height: h, rotate: degrees(-90) });
      else if (turn === 180) page.drawImage(img, { x: bx + w, y: by + h, width: w, height: h, rotate: degrees(180) });
      else if (turn === 270) page.drawImage(img, { x: bx + h, y: by, width: w, height: h, rotate: degrees(90) });
      else page.drawImage(img, { x: bx, y: by, width: w, height: h });
    }
  }

  return { doc: out, pageCount: out.getPageCount() };
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) {
        line = next;
      } else {
        if (line) lines.push(line);
        // A single word longer than the line gets hard-broken.
        let rest = word;
        while (font.widthOfTextAtSize(rest, size) > width) {
          let cut = rest.length - 1;
          while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--;
          lines.push(rest.slice(0, cut));
          rest = rest.slice(cut);
        }
        line = rest;
      }
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Turns a fax typed on the page into plain letter-size pages at the front of the
 * document. Unlike the cover page, letters the font can't draw are refused instead
 * of becoming "?", so nobody pays to send a garbled letter.
 */
export async function addTypedPages(doc: PDFDocument, typed: string) {
  const clean = typed
    .normalize("NFC")
    .replace(/\t/g, "    ")
    .replace(/[\u2022\u25CF\u25E6]/g, "-")
    .replace(/[\u2000-\u200A\u202F]/g, " ")
    .replace(/[\u200B-\u200D\u2060\uFE0F\uFEFF\u00AD]/g, "")
    .trim();
  const text = toFaxSafeText(clean, Infinity);
  const bad = [...new Set([...clean].filter((c) => c !== "?" && toFaxSafeText(c) === "?"))];
  if (bad.length) {
    throw new UserFacingError(
      `We can't print these characters in a typed fax: ${bad.slice(0, 8).join(" ")}. Remove them, or upload your letter as a PDF.`,
      "letter_characters",
    );
  }
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const lines = wrap(text, reg, 12, 468);
  const perPage = 40;
  for (let start = 0, at = 0; start < lines.length; start += perPage, at++) {
    const page = doc.insertPage(at, LETTER);
    lines.slice(start, start + perPage).forEach((line, i) => page.drawText(line, { x: 72, y: 708 - i * 16, size: 12, font: reg }));
  }
}

function field(page: PDFPage, label: string, value: string, y: number, fonts: { bold: PDFFont; reg: PDFFont }) {
  page.drawText(label.toUpperCase(), { x: 72, y, size: 9, font: fonts.bold, color: rgb(0.35, 0.35, 0.35) });
  page.drawText(value || "-", { x: 180, y, size: 13, font: fonts.reg });
  page.drawLine({ start: { x: 72, y: y - 8 }, end: { x: 540, y: y - 8 }, thickness: 0.5, color: rgb(0.7, 0.7, 0.7) });
}

export async function addCoverPage(
  doc: PDFDocument,
  cover: CoverDetails,
  info: { toNumber: string; totalPages: number; date: Date },
) {
  const page = doc.insertPage(0, LETTER);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const fonts = { bold, reg };

  page.drawText("FAX", { x: 72, y: 690, size: 48, font: bold });
  page.drawRectangle({ x: 72, y: 676, width: 468, height: 3, color: rgb(0, 0, 0) });

  let y = 630;
  const rows: [string, string][] = [
    ["To", toFaxSafeText(cover.toName, 80)],
    ["Fax number", info.toNumber],
    ["From", toFaxSafeText(cover.fromName, 80)],
    ["Reply to", toFaxSafeText(cover.fromContact, 80)],
    ["Date", info.date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })],
    ["Pages", `${info.totalPages} (including this cover page)`],
    ["Subject", toFaxSafeText(cover.subject, 90)],
  ];
  for (const [label, value] of rows) {
    field(page, label, value, y, fonts);
    y -= 34;
  }

  const message = toFaxSafeText(cover.message, 1500);
  if (message) {
    y -= 10;
    page.drawText("MESSAGE", { x: 72, y, size: 9, font: bold, color: rgb(0.35, 0.35, 0.35) });
    y -= 20;
    for (const line of wrap(message, reg, 12, 468).slice(0, 22)) {
      page.drawText(line, { x: 72, y, size: 12, font: reg });
      y -= 16;
    }
  }

  page.drawText(
    "This fax may contain confidential information. If you received it by mistake, please notify the sender and destroy it.",
    { x: 72, y: 60, size: 8, font: reg, color: rgb(0.4, 0.4, 0.4), maxWidth: 468 },
  );
}

export async function buildReceipt(r: {
  appName: string;
  reference: string;
  toNumber: string;
  totalPages: number;
  sentAt: Date | null;
  deliveredAt: Date;
  fileNames: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage(LETTER);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const fmt = (d: Date) =>
    d.toLocaleString("en-US", { dateStyle: "long", timeStyle: "long", timeZone: "America/New_York" });

  page.drawText(`${toFaxSafeText(r.appName)} - Fax delivery confirmation`, { x: 72, y: 700, size: 18, font: bold });
  page.drawRectangle({ x: 72, y: 688, width: 468, height: 2, color: rgb(0.04, 0.48, 0.32) });
  let y = 650;
  const rows: [string, string][] = [
    ["Result", "Delivered"],
    ["Sent to", r.toNumber],
    ["Pages delivered", String(r.totalPages)],
    ["Started", r.sentAt ? fmt(r.sentAt) : "-"],
    ["Delivered", fmt(r.deliveredAt)],
    ["Documents", toFaxSafeText(r.fileNames, 200)],
    ["Reference", r.reference],
  ];
  for (const [label, value] of rows) {
    page.drawText(label.toUpperCase(), { x: 72, y, size: 9, font: bold, color: rgb(0.35, 0.35, 0.35) });
    const lines = wrap(value, reg, 12, 340);
    lines.forEach((line, i) => page.drawText(line, { x: 200, y: y - i * 15, size: 12, font: reg }));
    y -= 30 + (lines.length - 1) * 15;
  }
  page.drawText(
    "Times are shown in US Eastern time. Keep this page as proof that your fax was delivered. For your privacy, we deleted the document from our servers after delivery.",
    { x: 72, y: y - 20, size: 10, font: reg, color: rgb(0.3, 0.3, 0.3), maxWidth: 468, lineHeight: 14 },
  );
  return doc.save();
}
