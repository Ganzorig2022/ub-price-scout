import type { CompareError, ComparePick, CompareProduct } from "./compare.ts";

/** What `scans.report` holds for a compare. A normal report has no `kind`. */
export type SavedCompare = { kind: "compare"; version: 1; products: CompareProduct[]; createdAt: string };

type ErrorCode = CompareError["code"] | "bad_request" | "too_large";

export const COMPARE_ERRORS: Record<ErrorCode, { status: number; text: string }> = {
  bad_request: { status: 400, text: "Сонгосон барааны мэдээлэл буруу байна. Хуудсаа шинэчлээд дахин сонгоно уу." },
  too_large: { status: 413, text: "Сонгосон барааны мэдээлэл хэт урт байна." },
  pick_count: { status: 400, text: "Харьцуулахын тулд 2-оос 4 бараа сонгоно уу." },
  report_missing: { status: 404, text: "Сонгосон барааны хадгалсан тайлан олдсонгүй. Барааг дахин хайж сонгоно уу." },
  listing_missing: { status: 404, text: "Сонгосон бараа хадгалсан тайланд алга байна. Барааг дахин хайж сонгоно уу." },
  same_product: { status: 409, text: "Нэг барааг хоёр удаа сонгосон байна. Өөр бараа сонгоно уу." },
};

/** The id form that the scan route makes. */
const REPORT_ID = /^[0-9a-f]{12}$/;
const MAX_URL = 2_000;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function parse(text: string): unknown {
  try { return JSON.parse(text); }
  catch { return null; }
}

function readPick(raw: unknown): ComparePick | null {
  if (!isRecord(raw)) return null;
  const { reportId, url, price } = raw;
  if (typeof reportId !== "string" || !REPORT_ID.test(reportId)) return null;
  if (typeof url !== "string" || !url || url.length > MAX_URL) return null;
  return typeof price === "number" && Number.isFinite(price) && price > 0 ? { reportId, url, price } : null;
}

/** In an error, `picks` are the places in the request, from 0, as in `CompareError`. */
export function readPicks(text: string): { ok: true; picks: ComparePick[] } | { ok: false; code: ErrorCode; picks: number[] } {
  const body = parse(text);
  if (!isRecord(body) || !Array.isArray(body.picks)) return { ok: false, code: "bad_request", picks: [] };
  // The same limits as `compareProducts`, here before anything is spent.
  if (body.picks.length < 2 || body.picks.length > 4) return { ok: false, code: "pick_count", picks: [] };
  const picks = body.picks.map(readPick);
  const broken = picks.flatMap((pick, index) => (pick ? [] : [index]));
  return broken.length ? { ok: false, code: "bad_request", picks: broken } : { ok: true, picks: picks.filter((pick) => pick !== null) };
}

/** One `scans.report` text. Neither key is there when it cannot be read. */
export function readSaved(text: string): { compare?: SavedCompare; report?: Record<string, unknown> } {
  const saved = parse(text);
  if (!isRecord(saved)) return {};
  if (saved.kind !== "compare") return { report: saved };
  return saved.version === 1 && Array.isArray(saved.products) ? { compare: saved as SavedCompare } : {};
}

/** Why a database call failed. Drizzle's own message is the query with all its values, here a whole report; the reason is its `cause`. */
export function databaseReason(error: unknown) {
  const cause = error instanceof Error && error.cause ? error.cause : error;
  return cause instanceof Error ? cause.message : String(cause);
}
