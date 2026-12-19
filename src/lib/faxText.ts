// Text helpers shared by the server PDF builder and browser tools (no server-only imports here).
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
