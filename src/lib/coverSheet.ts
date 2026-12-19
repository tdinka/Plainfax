// The free cover sheet tool (/fax-cover-sheet). Draws a one-page cover sheet in the same
// style as the cover page the app adds to a fax. It runs in the visitor's browser:
// nothing they type is sent to the server. No name or logo goes on the sheet.
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { toFaxSafeText } from "@/lib/faxText";

export type CoverSheetFields = {
  toName: string;
  toFax: string;
  fromName: string;
  fromContact: string; // phone or email for replies
  date: string;
  pages: string; // total pages including the cover sheet
  subject: string;
  message: string;
};

const LEFT = 72;
const RIGHT = 540;
const GREY = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.7, 0.7, 0.7);

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) {
        line = next;
        continue;
      }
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
    lines.push(line);
  }
  return lines;
}

/** Pass the visitor's entries, or null for a blank sheet to fill in by pen. */
export async function buildCoverSheet(fields: CoverSheetFields | null): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Fax cover sheet");
  const page = doc.addPage([612, 792]); // 8.5 x 11 in, in points
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);

  page.drawText("FAX", { x: LEFT, y: 690, size: 48, font: bold });
  page.drawRectangle({ x: LEFT, y: 676, width: RIGHT - LEFT, height: 3, color: rgb(0, 0, 0) });

  const pages = toFaxSafeText(fields?.pages, 6).trim();
  const rows: [string, string][] = [
    ["To", toFaxSafeText(fields?.toName, 80)],
    ["Fax number", toFaxSafeText(fields?.toFax, 40)],
    ["From", toFaxSafeText(fields?.fromName, 80)],
    ["Reply to", toFaxSafeText(fields?.fromContact, 80)],
    ["Date", toFaxSafeText(fields?.date, 40)],
    ["Pages", pages ? `${pages} (including this cover sheet)` : ""],
    ["Subject", toFaxSafeText(fields?.subject, 90)],
  ];
  let y = 630;
  for (const [label, value] of rows) {
    page.drawText(label.toUpperCase(), { x: LEFT, y, size: 9, font: bold, color: GREY });
    if (value) page.drawText(value.replace(/\n/g, " "), { x: 180, y, size: 13, font: reg });
    page.drawLine({ start: { x: fields ? LEFT : 180, y: y - 8 }, end: { x: RIGHT, y: y - 8 }, thickness: 0.5, color: RULE });
    y -= 34;
  }

  y -= 10;
  const message = toFaxSafeText(fields?.message, 1500);
  if (message || !fields) {
    page.drawText("MESSAGE", { x: LEFT, y, size: 9, font: bold, color: GREY });
    y -= 20;
  }
  if (fields) {
    for (const line of wrap(message, reg, 12, RIGHT - LEFT).slice(0, 18)) {
      page.drawText(line, { x: LEFT, y, size: 12, font: reg });
      y -= 16;
    }
  } else {
    // Ruled lines to write on.
    for (let i = 0; i < 9; i++) {
      y -= 12;
      page.drawLine({ start: { x: LEFT, y }, end: { x: RIGHT, y }, thickness: 0.5, color: RULE });
      y -= 16;
    }
  }

  page.drawText(
    "This fax may contain confidential information. If you received it by mistake, please notify the sender and destroy it.",
    { x: LEFT, y: 60, size: 8, font: reg, color: rgb(0.4, 0.4, 0.4), maxWidth: RIGHT - LEFT },
  );
  return doc.save();
}
