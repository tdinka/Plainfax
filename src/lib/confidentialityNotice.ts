// The free confidentiality notice tool (/fax-confidentiality-notice). Writes the short
// "if this fax reached you by mistake" wording people put at the bottom of a cover sheet.
// It runs in the visitor's browser: nothing they type is sent to the server.
// The wording is general and makes no legal or compliance promise.

export type NoticeKind = "general" | "health" | "legal" | "financial";

export const NOTICE_KINDS: { key: NoticeKind; label: string }[] = [
  { key: "general", label: "General" },
  { key: "health", label: "Health records" },
  { key: "legal", label: "Legal papers" },
  { key: "financial", label: "Financial or ID papers" },
];

export type NoticeOptions = {
  kind: NoticeKind;
  short: boolean;
  sender: string; // name or office, optional
  contact: string; // phone or email to reach if the fax went astray, optional
};

const CONTAINS: Record<NoticeKind, string> = {
  general: "may contain confidential information",
  health: "may contain private health information",
  legal: "may contain information that is confidential or legally privileged",
  financial: "may contain confidential financial or personal information",
};

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, 80);
}

export function buildNotice({ kind, short, sender, contact }: NoticeOptions): string {
  const who = clean(sender) || "the sender";
  const at = clean(contact);
  const reach = at ? `contact ${who} right away at ${at}` : `tell ${who} right away`;

  if (short) {
    return `CONFIDENTIAL: This fax is only for the person or office it is addressed to. If it reached you by mistake, please ${reach} and destroy all pages.`;
  }
  return [
    `CONFIDENTIALITY NOTICE: This fax and any pages with it are only for the person or office it is addressed to, and ${CONTAINS[kind]}.`,
    "If you are not that person or office, please do not read, copy, share or act on these pages.",
    `If this fax reached you by mistake, please ${reach} and destroy all pages.`,
  ].join(" ");
}
