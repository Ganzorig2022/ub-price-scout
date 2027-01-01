import type { ComparePick } from "./compare.ts";

/** A ticked listing: the three keys that the API looks it up by, and two texts to show it in the bar. */
export type Pick = ComparePick & { title: string; seller: string };

/** What a listing needs to be ticked. */
export type Pickable = { title: string; seller: string; price: number; url: string };

export type PickError = { text: string; code: string; wrong: string[] };

export type Found = { reportId: string; query: string; items: (Pickable & { near: boolean; soldOut: boolean })[] };

export const MIN_PICKS = 2;
export const MAX_PICKS = 4;

const STORAGE_KEY = "ub-price-scout-picks";
const NO_PICKS: readonly Pick[] = [];

// The same limits as `readPicks` in lib/compare-request.ts: what the API refuses cannot be ticked.
const SAVED_ID = /^[0-9a-f]{12}$/;
const MAX_URL = 2_000;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const isPickable = (value: unknown): value is Pickable =>
  isRecord(value) && typeof value.title === "string" && typeof value.seller === "string" && typeof value.url === "string" && typeof value.price === "number" && Number.isFinite(value.price);

/** Null when the API could not find this listing again: the report has no id, or there is no usable url or price. */
export function toPick(reportId: string, listing: Pickable): Pick | null {
  const { url, price, title, seller } = listing;
  return SAVED_ID.test(reportId) && url && url.length <= MAX_URL && Number.isFinite(price) && price > 0 ? { reportId, url, price, title, seller } : null;
}

/** All three keys: two listings of one report can share a url. */
export const pickKey = ({ reportId, url, price }: ComparePick) => JSON.stringify([reportId, url, price]);

export const removePick = (picks: readonly Pick[], key: string) => picks.filter((pick) => pickKey(pick) !== key);

/** Adds the pick, or takes it away when it is there. A fifth one changes nothing. */
export function togglePick(picks: readonly Pick[], pick: Pick): readonly Pick[] {
  const rest = removePick(picks, pickKey(pick));
  if (rest.length < picks.length) return rest;
  return picks.length < MAX_PICKS ? [...picks, pick] : picks;
}

/** Why the compare button is off, or why no more can be ticked. */
export function pickNote(count: number) {
  if (count < MIN_PICKS) return `Харьцуулахын тулд дахиад ${MIN_PICKS - count} бараа сонгоно уу.`;
  return count >= MAX_PICKS ? `Дээд тал нь ${MAX_PICKS} бараа. Нэмэх бол нэгийг нь хасна уу.` : "";
}

export const compareBody = (picks: readonly ComparePick[]) => JSON.stringify({ picks: picks.map(({ reportId, url, price }) => ({ reportId, url, price })) });

/** Stored picks. One broken value means that the data is not ours, so none of it is used. */
export function readPicks(text: string | null): readonly Pick[] {
  let stored: unknown;
  try { stored = JSON.parse(text ?? "null"); } catch { return NO_PICKS; }
  if (!Array.isArray(stored) || stored.length > MAX_PICKS) return NO_PICKS;
  const picks = stored.map((item) => (isPickable(item) && "reportId" in item && typeof item.reportId === "string" ? toPick(item.reportId, item) : null)).filter((pick) => pick !== null);
  return picks.length === stored.length && new Set(picks.map(pickKey)).size === picks.length ? picks : NO_PICKS;
}

/** The picks of this tab. `openStorage` may throw (blocked storage): then they live as long as the page. */
export function createPickStore(openStorage: () => { getItem(key: string): string | null; setItem(key: string, value: string): void }) {
  const listeners = new Set<() => void>();
  let picks: readonly Pick[] | null = null;
  const get = () => {
    if (!picks) {
      try { picks = readPicks(openStorage().getItem(STORAGE_KEY)); } catch { picks = NO_PICKS; }
    }
    return picks;
  };
  return {
    get,
    getOnServer: () => NO_PICKS,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    update(change: (picks: readonly Pick[]) => readonly Pick[]) {
      picks = change(get());
      try { openStorage().setItem(STORAGE_KEY, JSON.stringify(picks)); } catch { /* blocked or full: the page keeps them */ }
      for (const listener of listeners) listener();
    },
  };
}

export const NO_ANSWER = "Сервертэй холбогдож чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.";

/** The text of an API error, or a general one when something else answered (a Wi-Fi login page, a proxy). */
export const errorText = (payload: unknown) => (isRecord(payload) && typeof payload.error === "string" && payload.error ? payload.error : NO_ANSWER);

/** `sent` are the picks of the request: the API names the wrong ones by their place in it. */
export function readCompareAnswer(ok: boolean, payload: unknown, sent: readonly Pick[]): { id: string } | PickError {
  if (ok && isRecord(payload) && typeof payload.id === "string" && SAVED_ID.test(payload.id)) return { id: payload.id };
  const { code, picks } = isRecord(payload) ? payload : {};
  const places = Array.isArray(picks) ? picks : [];
  return { text: errorText(payload), code: typeof code === "string" ? code : "", wrong: sent.filter((_, index) => places.includes(index)).map(pickKey) };
}

/** The error while it is still true for these picks, else null. */
export function stillWrong(error: PickError | null, picks: readonly Pick[]) {
  if (!error || !picks.length) return null;
  if (!error.wrong.length) return error;
  const left = new Set(picks.map(pickKey));
  const isLeft = (key: string) => left.has(key);
  // "The same product twice" needs both of them, every other error is about each pick by itself.
  return (error.code === "same_product" ? error.wrong.every(isLeft) : error.wrong.some(isLeft)) ? error : null;
}

/** The answer of `POST /api/scan` as a short list: exact ones first. `reportId` is empty when the report was not saved. */
export function readFound(payload: unknown): Found | null {
  if (!isRecord(payload) || !isRecord(payload.report)) return null;
  const { exact, near, query } = payload.report;
  if (!Array.isArray(exact) || !Array.isArray(near)) return null;
  const items = (list: unknown[], isNear: boolean) => list.filter(isPickable).map((item) => ({ title: item.title, seller: item.seller, price: item.price, url: item.url, near: isNear, soldOut: "stock" in item && item.stock === "out_of_stock" }));
  return { reportId: typeof payload.id === "string" ? payload.id : "", query: typeof query === "string" ? query : "", items: [...items(exact, false), ...items(near, true)] };
}
