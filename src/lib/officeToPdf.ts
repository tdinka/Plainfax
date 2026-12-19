// Turns a Word, Pages, OpenDocument or RTF file into a PDF with LibreOffice, so people
// can fax the document they already have instead of being told to save it as PDF first.
// The server image installs LibreOffice (see railpack.json). The file only exists in a
// private temp folder while it converts, and that folder is deleted straight after.
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const OFFICE_EXT = /\.(docx?|odt|rtf|pages)$/i;
const OFFICE_TYPES = [
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.oasis.opendocument.text",
  "application/rtf",
  "text/rtf",
  "application/vnd.apple.pages",
  "application/x-iwork-pages-sffpages",
];

export function isOfficeFile(name: string, type: string): boolean {
  return OFFICE_EXT.test(name) || OFFICE_TYPES.includes(type.toLowerCase());
}

function sofficePath(): string | null {
  const candidates = [
    process.env.SOFFICE_PATH,
    "/usr/bin/soffice",
    "/usr/bin/libreoffice",
    "/usr/lib/libreoffice/program/soffice",
    "/Applications/LibreOffice.app/Contents/MacOS/soffice", // a Mac, for local testing
  ];
  return candidates.find((p) => p && existsSync(p)) ?? null;
}

export function officeConversionAvailable(): boolean {
  return sofficePath() !== null;
}

// The importer to use for each kind. Naming it stops LibreOffice from falling back to
// reading an unknown or broken file as plain text, which would fax pages of junk.
const FILTERS: Record<string, string> = {
  docx: "MS Word 2007 XML",
  doc: "MS Word 97",
  rtf: "Rich Text Format",
  odt: "writer8",
  pages: "Apple Pages",
};

/** Checks the first bytes match the kind of file the name claims. */
function looksRight(ext: string, b: Uint8Array): boolean {
  const zip = b[0] === 0x50 && b[1] === 0x4b; // "PK": docx, odt and pages are zip files
  if (ext === "doc") return b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;
  if (ext === "rtf") return new TextDecoder().decode(b.slice(0, 5)) === "{\\rtf";
  return zip;
}

export function officeExtension(name: string, type: string): string {
  const fromName = name.match(OFFICE_EXT)?.[1]?.toLowerCase();
  if (fromName) return fromName;
  const t = type.toLowerCase();
  if (t.includes("wordprocessingml")) return "docx";
  if (t === "application/msword") return "doc";
  if (t.includes("rtf")) return "rtf";
  if (t.includes("opendocument")) return "odt";
  return "pages";
}

// One conversion at a time: each LibreOffice run uses a few hundred MB of memory.
let queue: Promise<unknown> = Promise.resolve();

/** Returns the PDF bytes, or null if LibreOffice is missing or couldn't read the file. */
export function officeToPdf(name: string, type: string, bytes: Uint8Array): Promise<Uint8Array | null> {
  const ext = officeExtension(name, type);
  if (!looksRight(ext, bytes)) return Promise.resolve(null);
  const run = queue.then(() => convert(ext, bytes));
  queue = run.catch(() => null);
  return run;
}

async function convert(ext: string, bytes: Uint8Array): Promise<Uint8Array | null> {
  const soffice = sofficePath();
  if (!soffice) return null;
  const dir = await mkdtemp(path.join(tmpdir(), "fjo-convert-"));
  try {
    // Never use the visitor's file name on disk; keep only a known extension.
    const input = path.join(dir, `document.${ext}`);
    await writeFile(input, bytes);
    await new Promise<void>((resolve, reject) => {
      execFile(
        soffice,
        [
          "--headless",
          "--norestore",
          "--nolockcheck",
          `-env:UserInstallation=file://${path.join(dir, "profile")}`,
          `--infilter=${FILTERS[ext]}`,
          "--convert-to",
          "pdf",
          "--outdir",
          dir,
          input,
        ],
        { timeout: 90_000, env: { ...process.env, HOME: dir } },
        (err) => (err ? reject(err) : resolve()),
      );
    });
    const pdfName = (await readdir(dir)).find((f) => f.endsWith(".pdf"));
    if (!pdfName) return null;
    const pdf = new Uint8Array(await readFile(path.join(dir, pdfName)));
    return pdf.length > 4 && pdf[0] === 0x25 && pdf[1] === 0x50 ? pdf : null; // %P
  } catch (err) {
    console.error("office conversion failed", err instanceof Error ? err.message : err);
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
