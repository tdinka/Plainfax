// Owner-only numbers for the 90-day review: visits, uploads, paid, delivered, refunded.
// This replaced the old /stats web page. Claude runs it and shows the result in chat:
//
//   railway run node scripts/stats.mjs      the live numbers (Railway supplies the settings)
//   node scripts/stats.mjs --local          the practice database on this Mac, for testing
//
// It only reads. The database connection is opened read-only, and the script stops if
// the database doesn't confirm that. Nothing is saved to this Mac.
//
// Left out of the counts, as before: faxes sent on the simulated line, anything started
// before STATS_START, and your own test faxes (STATS_TEST_NUMBERS on Railway).
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const local = process.argv.includes("--local");
const DAY = 24 * 60 * 60 * 1000;
// Counting starts at midnight Pacific time on Oct 28, 2026; earlier faxes were launch testing.
const STATS_START = new Date("2026-10-28T00:00:00-07:00");

// Same labels as src/lib/formErrors.ts.
const FORM_ERROR_KINDS = {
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
};

// Steps on the way to adding a document (same table, kinds start with "step:").
// Same labels as STEP_KINDS in src/lib/formErrors.ts. Counted once per page load.
const STEP_KINDS = {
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
};
const notStep = { NOT: { kind: { startsWith: "step:" } } };

// ---- Which database ----

/** The two DATABASE_URL lines in .env: the practice one, and the commented-out live one. */
function envFileUrls() {
  const out = { practice: "", live: "" };
  let text = "";
  try {
    text = readFileSync(new URL("../.env", import.meta.url), "utf8");
  } catch {
    return out;
  }
  for (const line of text.split("\n")) {
    const m = line.match(/^(#\s*)?DATABASE_URL\s*=\s*"?([^"\s]+)"?/);
    if (m) out[m[1] ? "live" : "practice"] = m[2];
  }
  return out;
}

function databaseUrl() {
  const file = envFileUrls();
  if (local) {
    if (!file.practice) throw new Error("No practice DATABASE_URL found in .env.");
    return file.practice;
  }
  if (process.env.RAILWAY_ENVIRONMENT_NAME !== "production") {
    throw new Error("For the live numbers, run:  railway run node scripts/stats.mjs   (or add --local for the practice database)");
  }
  // Railway's own address for the database only works inside Railway. From this Mac,
  // use the public address that is kept commented out in .env.
  const fromRailway = process.env.DATABASE_URL || "";
  if (fromRailway && !new URL(fromRailway).hostname.endsWith(".railway.internal")) return fromRailway;
  if (!file.live) throw new Error("The live database address wasn't found (expected a commented-out DATABASE_URL line in .env).");
  return file.live;
}

function readOnly(url) {
  const u = new URL(url);
  u.searchParams.set("options", "-c default_transaction_read_only=on");
  return u.toString();
}

// ---- Visits, from Cloudflare Web Analytics (read-only) ----
// US and Canada only, leaving out page loads with no recognizable browser (mostly bots).
// Over about a week Cloudflare answers with a sampled estimate, so longer ranges are
// asked for in 7-day pieces; a piece that still comes back sampled is split in half.

const CF_QUERY = `query ($account: string!, $filter: AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      rumPageloadEventsAdaptiveGroups(limit: 1, filter: $filter) {
        count
        sum { visits }
        avg { sampleInterval }
      }
    }
  }
}`;

async function cfRange(from, to) {
  const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: CF_QUERY,
      variables: {
        account: process.env.CLOUDFLARE_ACCOUNT_ID,
        filter: {
          siteTag: process.env.CLOUDFLARE_SITE_TAG,
          datetime_geq: from.toISOString(),
          datetime_lt: to.toISOString(),
          requestPath_neq: "/stats",
          userAgentBrowser_neq: "Unknown",
          countryName_in: ["US", "CA"],
        },
      },
    }),
  });
  const json = await res.json();
  if (!res.ok || json.errors?.length) throw new Error(JSON.stringify(json.errors ?? res.status));
  const group = json.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups?.[0];
  if ((group?.avg?.sampleInterval ?? 1) > 1 && to - from > DAY) {
    const mid = new Date((from.getTime() + to.getTime()) / 2);
    const [a, b] = await Promise.all([cfRange(from, mid), cfRange(mid, to)]);
    return { visits: a.visits + b.visits, pageViews: a.pageViews + b.pageViews };
  }
  return { visits: group?.sum?.visits ?? 0, pageViews: group?.count ?? 0 };
}

async function visitsBetween(from, to) {
  if (!process.env.CLOUDFLARE_API_TOKEN || !process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_SITE_TAG) return null;
  try {
    const ranges = [];
    for (let start = from.getTime(); start < to.getTime(); start += 7 * DAY) {
      ranges.push([new Date(start), new Date(Math.min(start + 7 * DAY, to.getTime()))]);
    }
    const parts = await Promise.all(ranges.map(([a, b]) => cfRange(a, b)));
    return parts.reduce((t, p) => ({ visits: t.visits + p.visits, pageViews: t.pageViews + p.pageViews }), { visits: 0, pageViews: 0 });
  } catch (err) {
    console.error("(Cloudflare visits failed: " + err.message + ")");
    return null;
  }
}

// ---- The numbers ----

const prisma = new PrismaClient({ datasourceUrl: readOnly(databaseUrl()) });

const realFaxes = { AND: [{ createdAt: { gte: STATS_START } }, { OR: [{ provider: null }, { provider: { not: "mock" } }] }] };
const fromAds = { events: { some: { type: "source", detail: "gads" } } };
// Your own test faxes, as +1XXXXXXXXXX.
const testNumbers = (process.env.STATS_TEST_NUMBERS ?? "").split(",").flatMap((n) => {
  let digits = n.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  return digits.length === 10 ? [`+1${digits}`] : [];
});

const money = (cents) => `$${(cents / 100).toFixed(2)}`;
const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : "-");

async function periodStats(since) {
  const base = { AND: [realFaxes, { toNumber: { notIn: testNumbers } }, ...(since ? [{ createdAt: { gte: since } }] : [])] };
  const from = since && since > STATS_START ? since : STATS_START;
  const [visits, formErrors, uploads, paid, paidFromAds, delivered, failed, refunded, paidSum, refundedSum] = await Promise.all([
    visitsBetween(from, new Date()),
    prisma.formError.count({ where: { createdAt: { gte: from }, ...notStep } }).catch(() => null),
    prisma.fax.count({ where: base }),
    prisma.fax.count({ where: { AND: [base, { paidAt: { not: null } }] } }),
    prisma.fax.count({ where: { AND: [base, fromAds, { paidAt: { not: null } }] } }),
    prisma.fax.count({ where: { AND: [base, { status: "DELIVERED" }] } }),
    prisma.fax.count({ where: { AND: [base, { status: "FAILED" }] } }),
    prisma.fax.count({ where: { AND: [base, { refundedAt: { not: null } }] } }),
    prisma.fax.aggregate({ where: { AND: [base, { paidAt: { not: null } }] }, _sum: { priceCents: true } }),
    prisma.fax.aggregate({ where: { AND: [base, { refundedAt: { not: null } }] }, _sum: { priceCents: true } }),
  ]);
  const kept = (paidSum._sum.priceCents ?? 0) - (refundedSum._sum.priceCents ?? 0);
  return { visits, formErrors, uploads, paid, paidFromAds, delivered, failed, refunded, kept };
}

function table(head, rows) {
  const line = (cells) => `| ${cells.join(" | ")} |`;
  return [line(head), line(head.map(() => "---")), ...rows.map(line)].join("\n");
}

async function main() {
  // Stop unless the database confirms this connection can't change anything.
  const [{ default_transaction_read_only: mode }] = await prisma.$queryRawUnsafe("SHOW default_transaction_read_only");
  if (mode !== "on") throw new Error("The database connection is not read-only, so nothing was read.");

  const now = Date.now();
  const [week, month, all, recent, errorKinds] = await Promise.all([
    periodStats(new Date(now - 7 * DAY)),
    periodStats(new Date(now - 30 * DAY)),
    periodStats(null),
    prisma.fax.findMany({
      where: realFaxes,
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        createdAt: true, status: true, toNumber: true, totalPages: true, priceCents: true, refundedAt: true, attempts: true, fileNames: true,
        events: { where: { type: "source" }, select: { detail: true } },
      },
    }),
    prisma.formError
      .groupBy({ by: ["kind"], where: { createdAt: { gte: STATS_START } }, _count: { _all: true }, orderBy: { _count: { kind: "desc" } } })
      .catch(() => null),
  ]);
  const periods = [week, month, all];

  const rows = [
    ["Visits", (s) => (s.visits ? s.visits.visits : "-")],
    ["Page views", (s) => (s.visits ? s.visits.pageViews : "-")],
    ["Uploads", (s) => s.uploads],
    ["Visit to upload", (s) => (s.visits ? pct(s.uploads, s.visits.visits) : "-")],
    ["Form errors", (s) => (s.formErrors === null ? "-" : s.formErrors)],
    ["Error rate", (s) => (s.formErrors === null ? "-" : pct(s.formErrors, s.formErrors + s.uploads))],
    ["Paid", (s) => s.paid],
    ["Upload to paid (target 30%+)", (s) => pct(s.paid, s.uploads)],
    ["Paid from ads", (s) => s.paidFromAds],
    ["Delivered", (s) => s.delivered],
    ["Failed", (s) => s.failed],
    ["Delivery rate (target 95%+)", (s) => pct(s.delivered, s.delivered + s.failed)],
    ["Refunded", (s) => s.refunded],
    ["Refund rate (target under 5%)", (s) => pct(s.refunded, s.paid)],
    ["Money kept (before fees)", (s) => money(s.kept)],
  ];

  const when = new Date(now).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short" });
  console.log(`# Fax Just Once stats (${local ? "PRACTICE database, not live" : "live"})`);
  console.log(`As of ${when} Pacific. Counted by the day each fax was started, from Oct 28, 2026 on.\n`);
  console.log(table(["", "Last 7 days", "Last 30 days", "Since Oct 28"], rows.map(([label, value]) => [label, ...periods.map((p) => String(value(p)))])));
  if (!all.visits) console.log("\nVisits are not available (Cloudflare settings missing or the request failed).");

  const errorsOnly = errorKinds?.filter((e) => !e.kind.startsWith("step:"));
  const steps = errorKinds?.filter((e) => e.kind.startsWith("step:")) ?? [];
  console.log("\n## Form errors by kind");
  if (!errorsOnly?.length) console.log(errorKinds ? "No form errors since Oct 28." : "Not counted (the FormError table isn't in the database).");
  else console.log(table(["Kind", "Times"], errorsOnly.map((e) => [FORM_ERROR_KINDS[e.kind] ?? e.kind, String(e._count._all)])));

  console.log("\n## Steps to add a document (counted since Dec 19, 2026; once per page load)");
  if (!steps.length) console.log("None counted yet.");
  else console.log(table(["Step", "Times"], steps.map((e) => [STEP_KINDS[e.kind] ?? e.kind, String(e._count._all)])));

  console.log("\n## Recent faxes");
  if (!recent.length) console.log("No faxes yet.");
  else {
    console.log(
      table(
        ["Started (Pacific)", "Status", "To", "Pages", "Price", "Notes"],
        recent.map((f) => [
          f.createdAt.toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short" }),
          f.status === "DRAFT" ? "Not paid" : f.status.charAt(0) + f.status.slice(1).toLowerCase(),
          `...${f.toNumber.slice(-4)}`,
          String(f.totalPages),
          money(f.priceCents),
          [testNumbers.includes(f.toNumber) && "your test, not counted", f.events[0] && `from ${f.events[0].detail}`, f.fileNames.startsWith("Typed fax") && "typed on the page", f.refundedAt && "refunded", f.attempts > 1 && `${f.attempts} attempts`]
            .filter(Boolean)
            .join(", "),
        ]),
      ),
    );
  }
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
