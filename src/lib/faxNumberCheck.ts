// The free fax number checker (/fax-number-checker). It only looks at how a number is
// written: it never dials anything, and it runs in the visitor's browser.
import { parseFaxNumber } from "@/lib/phone";

const TOLL_FREE = new Set(["800", "833", "844", "855", "866", "877", "888"]);

// These share the +1 country code and are dialed like US numbers.
const US_TERRITORIES: Record<string, string> = {
  "340": "the US Virgin Islands",
  "670": "the Northern Mariana Islands",
  "671": "Guam",
  "684": "American Samoa",
  "787": "Puerto Rico",
  "939": "Puerto Rico",
};

// These also start with +1, but they are other countries, so the call is international.
const OUTSIDE_US_CANADA: Record<string, string> = {
  "242": "the Bahamas",
  "246": "Barbados",
  "264": "Anguilla",
  "268": "Antigua and Barbuda",
  "284": "the British Virgin Islands",
  "345": "the Cayman Islands",
  "441": "Bermuda",
  "473": "Grenada",
  "649": "the Turks and Caicos Islands",
  "658": "Jamaica",
  "664": "Montserrat",
  "721": "Sint Maarten",
  "758": "Saint Lucia",
  "767": "Dominica",
  "784": "Saint Vincent and the Grenadines",
  "809": "the Dominican Republic",
  "829": "the Dominican Republic",
  "849": "the Dominican Republic",
  "868": "Trinidad and Tobago",
  "869": "Saint Kitts and Nevis",
  "876": "Jamaica",
};

export type NumberCheck =
  | {
      ok: true;
      /** (212) 555-0123 */
      written: string;
      /** 1-212-555-0123 */
      dialed: string;
      /** +1 212 555 0123 */
      international: string;
      /** Set when the number is in another country that shares the +1 code. */
      outside: string | null;
      /** True for the 555-01xx numbers kept for examples, which no real machine answers. */
      example: boolean;
      notes: string[];
    }
  | { ok: false; problem: string; tip: string };

const EXTENSION = /[\s,;]*(?:ext\.?|extension|x)\s*\d{1,6}\s*$/i;
const LABEL = /^\s*(?:fax|facsimile|f|tel|phone|ph|p)\s*(?:number|no\.?|#)?\s*[:.#-]?\s*/i;

export function checkFaxNumber(input: string): NumberCheck {
  const notes: string[] = [];
  let text = (input || "").trim().replace(LABEL, "");
  if (!text) return { ok: false, problem: "Type a fax number first.", tip: "For example: (212) 555-0123." };

  if (EXTENSION.test(text)) {
    text = text.replace(EXTENSION, "");
    notes.push("Fax numbers don't have extensions, so the extension was left off. If it came from a phone number, ask the office for their fax number.");
  }

  if (/[a-z]/i.test(text)) {
    return {
      ok: false,
      problem: "This has letters in it.",
      tip: "Swap each letter for the digit it sits on (ABC is 2, DEF is 3, and so on), then check again.",
    };
  }

  const digits = text.replace(/\D/g, "");
  const abroad = (/^\s*\+/.test(text) && !digits.startsWith("1")) || digits.startsWith("011") || digits.startsWith("00");
  if (abroad) {
    return {
      ok: false,
      problem: "This looks like a number outside the US and Canada.",
      tip: "US and Canada numbers start with +1 or 1, then a 3-digit area code and a 7-digit number.",
    };
  }

  const core = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (core.length === 7) {
    return {
      ok: false,
      problem: "The area code is missing.",
      tip: "Add the 3-digit area code in front. It's usually printed on the office's letterhead or website.",
    };
  }
  if (core.length < 10) {
    return {
      ok: false,
      problem: `This has ${core.length} ${core.length === 1 ? "digit" : "digits"}. A fax number has 10.`,
      tip: "It should be a 3-digit area code followed by a 7-digit number. A digit may have been dropped when it was copied.",
    };
  }
  if (core.length > 10) {
    return {
      ok: false,
      problem: `This has ${digits.length} digits, which is too many.`,
      tip: "It should be 10 digits, or 11 with a 1 in front. Check for a digit typed twice, or an extension on the end.",
    };
  }

  const parsed = parseFaxNumber(core);
  if (!parsed.ok) {
    return { ok: false, problem: parsed.error, tip: "Compare it with the number the office gave you, one digit at a time." };
  }

  const area = core.slice(0, 3);
  const exchange = core.slice(3, 6);
  const line = core.slice(6);
  const outside = OUTSIDE_US_CANADA[area] ?? null;

  if (TOLL_FREE.has(area)) notes.push("This is a toll-free number: the office that owns it pays for the call.");
  if (US_TERRITORIES[area]) notes.push(`Area code ${area} is ${US_TERRITORIES[area]}. It's dialed like any other US number.`);
  const example = exchange === "555" && line.startsWith("01");
  if (example) {
    notes.push("Numbers from 555-0100 to 555-0199 are set aside for examples on forms and in films, so this one won't reach a real fax machine.");
  }

  return {
    ok: true,
    written: `(${area}) ${exchange}-${line}`,
    dialed: `1-${area}-${exchange}-${line}`,
    international: `+1 ${area} ${exchange} ${line}`,
    outside,
    example,
    notes,
  };
}
