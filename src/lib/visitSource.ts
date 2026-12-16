// Where a visitor came from ("gads" for a Google ad, "fax-cost-calculator" for that page's button...),
// saved with the fax so the stats report can count sales by source.
//
// The tag is read from the address of the page the visitor lands on and kept for the rest of the
// visit (sessionStorage: this tab only, gone when the tab closes). Without that, moving to another
// page on the site, or an ad link that Google built without our ?ref=gads, lost it.
// The first source of a visit wins, so a later click on an internal "?ref=" link doesn't hide an ad.

const KEY = "fjo-source";
const VALID = /^[a-z0-9_-]{1,20}$/;
// Google Ads adds these to every ad click when auto-tagging is on, sitelinks included.
const GOOGLE_AD_MARKERS = ["gclid", "gbraid", "wbraid", "gad_source"];

function fromAddress(search: string): string | null {
  const params = new URLSearchParams(search);
  const ref = params.get("ref");
  if (ref && VALID.test(ref)) return ref;
  if (GOOGLE_AD_MARKERS.some((m) => params.has(m))) return "gads";
  return null;
}

function stored(): string | null {
  try {
    const value = sessionStorage.getItem(KEY);
    return value && VALID.test(value) ? value : null;
  } catch {
    return null; // storage blocked (some private modes)
  }
}

// Call on every page view.
export function rememberSource(): void {
  const source = fromAddress(window.location.search);
  if (!source || stored()) return;
  try {
    sessionStorage.setItem(KEY, source);
  } catch {
    // storage blocked: the current page's address still works in visitSource()
  }
}

// The source to save with a fax started now.
export function visitSource(): string | null {
  return stored() ?? fromAddress(window.location.search);
}
