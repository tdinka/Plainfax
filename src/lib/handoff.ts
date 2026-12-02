// Lets a free tool page (for example /photos-to-pdf) pass the file it just made to the
// fax form on the next page, so the visitor doesn't have to find and re-attach it.
// The file is held in the browser's memory only; nothing is uploaded by this.
let pending: File | null = null;

export function handOffFile(file: File) {
  pending = file;
}

/** Returns the waiting file once, then forgets it. */
export function takeHandedOffFile(): File | null {
  const file = pending;
  pending = null;
  return file;
}
