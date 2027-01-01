import { eq, inArray } from "drizzle-orm";
import { getDb } from "../../../db";
import { scans } from "../../../db/schema";
import { compareProducts } from "../../../lib/compare";
import { COMPARE_ERRORS, databaseReason, readPicks, readSaved, type SavedCompare } from "../../../lib/compare-request";
import { consumeHourlyBudget } from "../../../lib/rate-limit";
import { readLimitedText } from "../../../lib/request-body";

export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 16_384;

function refused({ code, picks }: { code: keyof typeof COMPARE_ERRORS; picks: number[] }) {
  const { status, text } = COMPARE_ERRORS[code];
  return Response.json({ error: text, code, picks }, { status });
}

/** `readSaved` for a row that is there: one that is neither kind is damaged, so the log gets its id, never its text. */
function readRow(id: string, text: string) {
  const saved = readSaved(text);
  if (!saved.compare && !saved.report) console.error("saved row not readable", { id });
  return saved;
}

export async function POST(request: Request) {
  let body = "";
  try { body = await readLimitedText(request, MAX_REQUEST_BYTES); }
  catch (error) {
    if (error instanceof Error && error.message === "too_large") return refused({ code: "too_large", picks: [] });
    console.error("compare body not read", { error: error instanceof Error ? error.message : String(error) });
    return refused({ code: "bad_request", picks: [] });
  }
  const asked = readPicks(body);
  if (!asked.ok) return refused(asked);
  // 30 compares an hour per visitor, 600 an hour for the whole site. No shop is asked, so the scan budget stays as it is.
  const limit = await consumeHourlyBudget(request, "compare", 30, 600);
  if (limit === "limited") return Response.json({ error: "Таны энэ цагийн харьцуулалтын хязгаар дууслаа. Дараагийн цагт дахин оролдоно уу." }, { status: 429, headers: { "retry-after": "3600" } });
  if (limit === "unavailable") return Response.json({ error: "Аюулгүйн хязгаар шинэчлэгдэж байгаа тул харьцуулалт түр боломжгүй байна. Удахгүй дахин оролдоно уу." }, { status: 503, headers: { "retry-after": "120" } });
  const ids = [...new Set(asked.picks.map(({ reportId }) => reportId))];
  let rows: { id: string; report: string }[];
  try {
    rows = await getDb().select({ id: scans.id, report: scans.report }).from(scans).where(inArray(scans.id, ids));
  } catch (error) {
    console.error("compare reports not read", { ids, error: databaseReason(error) });
    return Response.json({ error: "Хадгалсан тайлангууд түр хугацаанд нээгдэхгүй байна." }, { status: 503 });
  }
  // A compare or an unreadable row has no `report`, so its picks get "report_missing".
  const outcome = compareProducts(new Map(rows.map((row) => [row.id, readRow(row.id, row.report).report])), asked.picks);
  if (!outcome.ok) return refused(outcome.error);
  const now = new Date();
  const compare: SavedCompare = { kind: "compare", version: 1, products: outcome.products, createdAt: now.toISOString() };
  const id = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  try {
    await getDb().insert(scans).values({ id, query: compare.products.map(({ name }) => name).join(" · ").slice(0, 180), targetPrice: null, report: JSON.stringify(compare), createdAt: now.getTime() });
  } catch (error) {
    // A compare is only its link, so unlike a scan there is nothing to answer without the row.
    console.error("compare not persisted", { id, ids, error: databaseReason(error) });
    return Response.json({ error: "Харьцуулалтыг хадгалж чадсангүй. Удахгүй дахин оролдоно уу." }, { status: 503 });
  }
  return Response.json({ id, compare });
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id")?.slice(0, 32);
  if (!id) return Response.json({ error: "Харьцуулалтын дугаар дутуу байна." }, { status: 400 });
  try {
    const [row] = await getDb().select({ report: scans.report }).from(scans).where(eq(scans.id, id)).limit(1);
    const compare = row && readRow(id, row.report).compare;
    if (!compare) return Response.json({ error: "Харьцуулалт олдсонгүй." }, { status: 404 });
    return Response.json({ id, compare });
  } catch (error) {
    console.error("compare not read", { id, error: databaseReason(error) });
    return Response.json({ error: "Хадгалсан харьцуулалт түр хугацаанд нээгдэхгүй байна." }, { status: 503 });
  }
}
