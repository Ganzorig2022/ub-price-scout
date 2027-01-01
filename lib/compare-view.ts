import type { CompareOffer, CompareProduct, CompareSpec, ShopValue } from "./compare.ts";
import type { SpecKey } from "./specs.ts";
import type { UsedPrice } from "./used-prices/ipad.ts";

/**
 * What the compare page shows. A saved compare can be of any age and holds text that shops wrote, so every field is
 * checked: a broken one is left out (null), and an answer that is not a compare at all is null.
 */
export type ViewProduct = Omit<CompareProduct, "modelId" | "price" | "specs" | "used"> & {
  price: CompareProduct["price"] | null;
  specs: Record<SpecKey, CompareSpec | null>;
  used: Omit<UsedPrice, "modelId"> | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const isPrice = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;

function readPrice(raw: unknown): ViewProduct["price"] {
  if (!isRecord(raw)) return null;
  if (raw.state === "range" && isPrice(raw.low) && isPrice(raw.high)) return { state: "range", low: raw.low, high: raw.high };
  return raw.state === "sold_out" && isPrice(raw.lastPrice) ? { state: "sold_out", lastPrice: raw.lastPrice } : null;
}

function readShopValue(raw: unknown): ShopValue[] {
  if (!isRecord(raw) || !text(raw.value)) return [];
  return [{ value: text(raw.value), sellers: list(raw.sellers).map(text).filter(Boolean) }];
}

function readSpec(raw: unknown): CompareSpec | null {
  if (!isRecord(raw)) return null;
  const [known] = readShopValue(raw);
  if (raw.state === "missing") return { state: "missing" };
  if (raw.state === "stated") return known ? { state: "stated", ...known } : null;
  if (raw.state === "differs") {
    const values = list(raw.values).flatMap(readShopValue);
    return values.length ? { state: "differs", values } : null;
  }
  if (raw.state !== "list") return null;
  if (known) return { state: "list", value: known.value, ...(text(raw.marketed) ? { marketed: text(raw.marketed) } : {}) };
  const range = isRecord(raw.range) ? { min: text(raw.range.min), max: text(raw.range.max) } : null;
  return range?.min && range.max ? { state: "list", range } : null;
}

function readOffer(raw: unknown): CompareOffer[] {
  if (!isRecord(raw) || !text(raw.seller) || !isPrice(raw.price)) return [];
  const stock = raw.stock === "in_stock" || raw.stock === "out_of_stock" ? raw.stock : "unknown";
  return [{ seller: text(raw.seller), title: text(raw.title), price: raw.price, url: text(raw.url), stock }];
}

function readUsed(raw: unknown): ViewProduct["used"] {
  if (!isRecord(raw) || !isPrice(raw.low) || !isPrice(raw.high)) return null;
  return { low: raw.low, high: raw.high, checkedAt: text(raw.checkedAt), note: text(raw.note) };
}

function readProduct(raw: unknown): ViewProduct | null {
  if (!isRecord(raw) || !text(raw.name)) return null;
  const specs = isRecord(raw.specs) ? raw.specs : {};
  return {
    name: text(raw.name),
    title: text(raw.title) || text(raw.name),
    price: readPrice(raw.price),
    offers: list(raw.offers).flatMap(readOffer),
    specs: { screen: readSpec(specs.screen), ram: readSpec(specs.ram), storage: readSpec(specs.storage), chip: readSpec(specs.chip) },
    used: readUsed(raw.used),
    maybeAccessory: raw.maybeAccessory === true,
    checkedAt: typeof raw.checkedAt === "string" && !Number.isNaN(Date.parse(raw.checkedAt)) ? raw.checkedAt : null,
  };
}

/** The products of a `GET /api/compare` answer. */
export function readCompare(payload: unknown): ViewProduct[] | null {
  const compare = isRecord(payload) ? payload.compare : null;
  if (!isRecord(compare) || compare.kind !== "compare" || compare.version !== 1) return null;
  const products = list(compare.products).map(readProduct);
  const known = products.filter((product) => product !== null);
  // One product less would be another comparison than the one that was shared.
  return known.length === products.length && known.length >= 2 && known.length <= 4 ? known : null;
}

/** The address when it is a good https one, else null. */
export function httpsUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** "2027-01-02 01:05" in Ulaanbaatar, which is always 8 hours ahead of UTC. Not every phone has Mongolian date formats. */
export function ulaanbaatarTime(iso: string) {
  const time = new Date(Date.parse(iso) + 8 * 3_600_000);
  return Number.isNaN(time.getTime()) ? "" : time.toISOString().slice(0, 16).replace("T", " ");
}

/** A chip name without its number: "Core i5" can be any "Core i5-13420H". "M4" is not one, "M4 Pro" is another chip. */
const CHIP_FAMILY = /^(?:Core(?: Ultra)?|Ryzen(?: AI)?) [iX]?[3579]$/;

const canBeSame = (one: string, two: string) => one === two || [[one, two], [two, one]].some(([short, full]) => CHIP_FAMILY.test(short) && (full.startsWith(`${short}-`) || full.startsWith(`${short} `)));

/** Every value a product can have, null when nothing sure is known. Two regions are "Chip A (US/CN) / Chip B (ROW)". */
function possible(spec: CompareSpec | null): string[] | null {
  if (!spec || spec.state === "missing" || "range" in spec) return null;
  if (spec.state === "differs") return spec.values.map(({ value }) => value);
  const values = spec.value.split(" / ").map((value) => value.replace(/ \([^)]*\)$/, ""));
  return spec.state === "list" && spec.marketed ? [...values, spec.marketed] : values;
}

/** True when two of the products surely have different values. */
export function isDifferent(specs: readonly (CompareSpec | null)[]) {
  const known = specs.map(possible).filter((values) => values !== null);
  return known.some((one, index) => known.slice(index + 1).some((two) => !one.some((a) => two.some((b) => canBeSame(a, b)))));
}
