// Which kinds of error the send form showed, for the stats page. Only the kind
// and the time are saved: never file names, numbers or emails.
import { prisma } from "@/lib/db";

export const FORM_ERROR_KINDS = {
  no_file: "No document added",
  number_incomplete: "Fax number too short",
  number_invalid: "Fax number not accepted",
  email_invalid: "Email address not valid",
  too_many_files: "Too many files",
  too_big: "Files over 20 MB",
  too_many_pages: "Over 50 pages",
  heic: "iPhone HEIC photo",
  wrong_type: "Not a PDF, JPG or PNG",
  office_failed: "Word or Pages file couldn't be converted",
  damaged: "Damaged file",
  password_pdf: "Password-protected PDF",
  unreadable_pdf: "PDF couldn't be read",
  cover_too_long: "Cover page text too long",
  letter_too_long: "Typed fax too long",
  letter_characters: "Typed fax had characters we can't print",
  rate_limit: "Too many faxes in an hour",
  bad_upload: "Upload couldn't be read",
  server: "Something broke on our side",
  network: "Upload didn't reach us",
} as const;

export type FormErrorKind = keyof typeof FORM_ERROR_KINDS;

// Errors only the browser sees (the form stops before uploading), reported via /api/form-errors.
export const BROWSER_ERROR_KINDS: FormErrorKind[] = ["no_file", "number_incomplete", "too_many_files", "too_big", "network"];

// Steps on the way to adding a document, counted in the same table so no schema change is
// needed. They all start with "step:" and the stats script keeps them out of the error
// counts. Kind only: never file names, contents, numbers or emails.
export const STEP_KINDS = {
  "step:picker": "Opened Choose files",
  "step:camera": "Opened Take a photo",
  "step:typing": "Opened Type it instead",
  "step:added_pdf": "Added a PDF",
  "step:added_image": "Added a JPG or PNG",
  "step:added_heic": "Added an iPhone HEIC photo",
  "step:added_word": "Added a Word or Pages file",
  "step:added_other": "Added another kind of file",
  "step:no_file_phone": "No document added (phone)",
  "step:no_file_computer": "No document added (computer)",
} as const;

export type StepKind = keyof typeof STEP_KINDS;

// Never throws: counting an error must not get in the way of the visitor.
export async function recordFormError(kind: FormErrorKind | StepKind): Promise<void> {
  try {
    await prisma.formError.create({ data: { kind } });
  } catch (err) {
    console.error("record form error failed", err);
  }
}
