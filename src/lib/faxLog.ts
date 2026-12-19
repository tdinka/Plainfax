// The free printable fax log (/fax-log). Draws a ruled log sheet to print and fill in by
// pen. It runs in the visitor's browser: nothing they type is sent to the server. No name
// or logo of ours goes on the sheet; the only heading is the one the visitor types.
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { toFaxSafeText } from "@/lib/faxText";

export type FaxLogKind = "sent" | "received" | "both";

export type FaxLogOptions = {
  kind: FaxLogKind;
  heading: string; // optional office or person name printed at the top
  sheets: number; // how many copies of the page
};

export const MAX_LOG_SHEETS = 10;

// Landscape US Letter, in points.
const WIDTH = 792;
const HEIGHT = 612;
const LEFT = 48;
const RIGHT = WIDTH - 48;
const TABLE_TOP = 506;
const HEADER_HEIGHT = 22;
const ROW_HEIGHT = 24;
const ROWS = 18;
const GREY = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.55, 0.55, 0.55);

// Column label and width. Each set of widths adds up to RIGHT - LEFT (696).
const COLUMNS: Record<FaxLogKind, [string, number][]> = {
  sent: [
    ["Date", 70],
    ["Time", 60],
    ["Sent to", 190],
    ["Fax number", 120],
    ["Pages", 50],
    ["Result", 116],
    ["Sent by", 90],
  ],
  received: [
    ["Date", 70],
    ["Time", 60],
    ["From", 190],
    ["Their fax number", 120],
    ["Pages", 50],
    ["Given to", 116],
    ["Received by", 90],
  ],
  both: [
    ["Date", 70],
    ["Time", 55],
    ["Sent / received", 80],
    ["To or from", 165],
    ["Fax number", 115],
    ["Pages", 45],
    ["Result", 96],
    ["Initials", 70],
  ],
};

const SUBTITLE: Record<FaxLogKind, string> = {
  sent: "Faxes sent",
  received: "Faxes received",
  both: "Faxes sent and received",
};

export async function buildFaxLog(options: FaxLogOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Fax log");
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);

  const columns = COLUMNS[options.kind];
  const heading = toFaxSafeText(options.heading, 60).replace(/\n/g, " ").trim();
  const sheets = Math.min(MAX_LOG_SHEETS, Math.max(1, Math.round(options.sheets) || 1));
  const tableBottom = TABLE_TOP - HEADER_HEIGHT - ROWS * ROW_HEIGHT;

  for (let n = 1; n <= sheets; n++) {
    const page = doc.addPage([WIDTH, HEIGHT]);

    page.drawText("FAX LOG", { x: LEFT, y: 540, size: 30, font: bold });
    page.drawText(SUBTITLE[options.kind], { x: LEFT + 150, y: 541, size: 13, font: reg, color: GREY });
    if (heading) {
      const size = 13;
      page.drawText(heading, { x: RIGHT - bold.widthOfTextAtSize(heading, size), y: 541, size, font: bold });
    }
    page.drawRectangle({ x: LEFT, y: 526, width: RIGHT - LEFT, height: 2.5, color: rgb(0, 0, 0) });

    // Column headings and the vertical lines between columns.
    let x = LEFT;
    for (const [label, width] of columns) {
      page.drawText(label.toUpperCase(), { x: x + 5, y: TABLE_TOP - 15, size: 8, font: bold, color: GREY });
      page.drawLine({ start: { x, y: TABLE_TOP }, end: { x, y: tableBottom }, thickness: 0.5, color: RULE });
      x += width;
    }
    page.drawLine({ start: { x: RIGHT, y: TABLE_TOP }, end: { x: RIGHT, y: tableBottom }, thickness: 0.5, color: RULE });

    // Horizontal lines: top of the table, under the headings, then one per row.
    page.drawLine({ start: { x: LEFT, y: TABLE_TOP }, end: { x: RIGHT, y: TABLE_TOP }, thickness: 0.5, color: RULE });
    for (let row = 0; row <= ROWS; row++) {
      const y = TABLE_TOP - HEADER_HEIGHT - row * ROW_HEIGHT;
      page.drawLine({ start: { x: LEFT, y }, end: { x: RIGHT, y }, thickness: row === 0 ? 1 : 0.5, color: row === 0 ? rgb(0, 0, 0) : RULE });
    }

    const footer = sheets > 1 ? `Sheet ${n} of ${sheets}` : "Sheet ____ of ____";
    page.drawText(footer, { x: RIGHT - reg.widthOfTextAtSize(footer, 9), y: 32, size: 9, font: reg, color: GREY });
  }
  return doc.save();
}
