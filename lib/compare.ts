import { accessoryVerdict, accessoryVerdictFor } from "./accessories.ts";
import { productTokens } from "./matching.ts";
import { splitListings } from "./report.ts";
import type { Listing, Stock } from "./sources/types.ts";
import { matchModel, type MemoryRange, type SpecModel } from "./spec-lists/index.ts";
import { readSpecs, type SpecKey, type Specs } from "./specs.ts";
import { usedPrice, type UsedPrice } from "./used-prices/ipad.ts";

/**
 * Puts 2 to 4 listings of saved reports side by side. Pure: the caller reads the reports, and nothing here asks a shop.
 * A report is stored JSON of any age, so every listing is checked first and a broken one is skipped.
 */

/** Finds one listing. The price is needed because two listings of a report can share an address; it is never shown. */
export type ComparePick = { reportId: string; url: string; price: number };

export type ShopValue = { value: string; sellers: string[] };

/** Where a spec comes from. */
export type CompareSpec =
  /** The saved list. `marketed` is the maker's own size when it is not the real one: 10.9" is sold as 11". */
  | { state: "list"; value: string; marketed?: string }
  /** The saved list knows only what the model can have, and no shop states it. */
  | { state: "list"; range: MemoryRange }
  /** The shops that state it agree. */
  | ({ state: "stated" } & ShopValue)
  | { state: "differs"; values: ShopValue[] }
  | { state: "missing" };

export type CompareOffer = { seller: string; title: string; price: number; url: string; stock: Stock };

export type CompareProduct = {
  /** The saved model with its storage (also RAM and "Cellular" when they make another product), or the title of the ticked listing. */
  name: string;
  /** The title of the ticked listing. */
  title: string;
  modelId: string | null;
  price: { state: "range"; low: number; high: number } | { state: "sold_out"; lastPrice: number };
  /** Cheapest first, the sold-out ones too. */
  offers: CompareOffer[];
  specs: Record<SpecKey, CompareSpec>;
  used: UsedPrice | null;
  /** The ticked listing may be an accessory with the device's name: its price is very low, or its title does not surely name the device. */
  maybeAccessory: boolean;
  /** When the report was made (ISO), null when the report does not say. */
  checkedAt: string | null;
};

/** `picks` are the places in the request, from 0, of the picks that the error is about. */
export type CompareError = { code: "pick_count" | "report_missing" | "listing_missing" | "same_product"; picks: number[] };

export type CompareOutcome = { ok: true; products: CompareProduct[] } | { ok: false; error: CompareError };

const MIN_PICKS = 2;
const MAX_PICKS = 4;

// ---------------------------------------------------------------- reading a saved report

/** A scan saves no longer title. */
const MAX_TITLE = 180;
const MAX_URL = 2_000;
const MAX_CHIP = 120;

type Entry = {
  listing: Listing;
  model: SpecModel | null;
  /** What makes two listings the same product, without the memory. Null when the title does not surely say it. */
  name: string | null;
  specs: Specs;
  /** An iPad with its own SIM. */
  cellular: boolean;
  /** Far below the other prices of its report, and not a used price of its model. */
  outlier: boolean;
};

type SavedReport = { entries: Entry[]; query: string; checkedAt: string | null };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function readListing(raw: unknown): Listing | null {
  if (!isRecord(raw)) return null;
  const { seller, title, price, url, match, stock } = raw;
  if (typeof seller !== "string" || typeof title !== "string" || typeof url !== "string" || typeof price !== "number") return null;
  const cleanTitle = title.slice(0, MAX_TITLE).split(/\s/).filter(Boolean).join(" ");
  if (!seller || !cleanTitle || url.length > MAX_URL || !Number.isFinite(price) || price <= 0) return null;
  return {
    seller,
    title: cleanTitle,
    price,
    url,
    match: match === "exact" ? "exact" : "near",
    stock: stock === "in_stock" || stock === "out_of_stock" ? stock : "unknown",
    confidence: 0,
    checkedAt: "",
  };
}

const SPEC_KEYS: readonly SpecKey[] = ["screen", "ram", "storage", "chip"];
const SPEC_FORM: Record<SpecKey, RegExp> = { screen: /^\d{1,3}(?:\.\d{1,2})?"$/, ram: /^\d{1,4} [GT]B$/, storage: /^\d{1,4} [GT]B$/, chip: /^\S/ };

function savedSpecs(raw: Record<string, unknown>): Specs {
  const specs: Specs = {};
  for (const key of SPEC_KEYS) {
    const spec = raw[key];
    if (isRecord(spec) && typeof spec.value === "string" && spec.value.length <= MAX_CHIP && SPEC_FORM[key].test(spec.value)) specs[key] = { value: spec.value, from: spec.from === "title" ? "title" : "shop" };
  }
  return specs;
}

/** An address with a broken "%" makes the accessory rule throw. Then the title decides alone. */
function readableUrl(url: string) {
  try {
    decodeURIComponent(url);
    return url;
  } catch {
    return "";
  }
}

/** A SIM word standing alone, and not "no SIM" or "SIM гүй". */
const CELLULAR = /(?<![a-zа-яөүё0-9])(?:cellular|lte|4g|5g|esim|(?<!\b(?:no|without)[\s-]{1,3})(?:sim|сим)(?![\s-]{0,3}гүй))(?![a-zа-яөүё0-9])/i;

export const saysCellular = (title: string) => CELLULAR.test(title);

/** What the report's rule does not take for an accessory, cheapest first. A used offer is a device too. */
function devices(listings: Listing[]) {
  const { exact, used } = splitListings(listings);
  return [...exact, ...used].sort((a, b) => a.price - b.price);
}

/** The report's own rule, where too few listings never have an outlier. */
function demoted(listings: Listing[]) {
  const kept = new Set(devices(listings));
  return listings.filter((listing) => listing.match === "exact" && listing.stock !== "out_of_stock" && !kept.has(listing));
}

/** The same rule for listings of one name. Near and sold-out ones are evidence too, and three copies make two listings enough. */
function outliers(listings: Listing[]) {
  const sample = listings.map((listing): Listing => ({ ...listing, match: "exact", stock: "unknown" }));
  const kept = new Set(devices([...sample, ...sample, ...sample]));
  return listings.filter((_listing, index) => !kept.has(sample[index]));
}

function readReport(report: Record<string, unknown>): SavedReport {
  const found = new Map<string, { listing: Listing; specs: unknown }>();
  // `sources` is first: there an outlier still has the match it had before the report moved it to "near".
  for (const raw of [...list(report.sources).flatMap((source) => (isRecord(source) ? list(source.listings) : [])), ...list(report.exact), ...list(report.near)]) {
    const listing = readListing(raw);
    const key = listing && JSON.stringify([listing.seller, listing.url, listing.price]);
    if (key && !found.has(key)) found.set(key, { listing, specs: (raw as Record<string, unknown>).specs });
  }
  // Only a report from before the specs is read again. In a newer one "no specs" means that nothing was sure.
  const old = ![...found.values()].some(({ specs }) => isRecord(specs));
  const cheap = new Set(demoted([...found.values()].map(({ listing }) => listing)));
  const entries = [...found.values()].map(({ listing, specs: saved }): Entry => {
    const { title } = listing;
    const url = readableUrl(listing.url);
    const specs = isRecord(saved) ? savedSpecs(saved) : old ? readSpecs({ title, url }) : {};
    // An accessory can have only the device's name as its title: the saved list must not see it.
    const plain = accessoryVerdict(title, url) === "no";
    const match = plain ? matchModel(title) : null;
    // A very old device is cheap too: at or above its own used price it is not taken for an accessory.
    const used = match && usedPrice(match.id);
    const outlier = cheap.has(listing) && !(used && listing.price >= used.low);
    const model = outlier ? null : match;
    // Every phone has a SIM, so only an iPad is split by it.
    const cellular = !!model?.id.startsWith("ipad") && saysCellular(title);
    const words = model ? `${model.id}${cellular ? ":cellular" : ""}` : modelWords(title, specs);
    return { listing, specs, model, cellular, outlier, name: words && `${model ? "list" : plain && !outlier ? "device" : "other"}:${words}` };
  });
  return { entries, query: typeof report.query === "string" ? report.query : "", checkedAt: typeof report.checkedAt === "string" && !Number.isNaN(Date.parse(report.checkedAt)) ? report.checkedAt : null };
}

// ---------------------------------------------------------------- one product

/** Words that one shop writes and another leaves out. The last two kinds say something new until the spec itself is known. */
const UNITS = ["gb", "tb", "inch", "инч"];
const MEMORY_WORDS = ["ram", "rom", "ssd"];
const CHIP_WORDS = ["intel", "amd", "qualcomm", "mediatek", "processor", "cpu", "chip"];
/** "Xbox Series X", "Tab A9 +": the product words leave these out, but they name another model. */
const LONE_SIGN = /(?<![a-zа-яөүё0-9])[a-zа-яөүё](?![a-zа-яөүё0-9])|\s\+(?![a-zа-яөүё0-9])/g;

/** "Redmi 12/256GB" with no RAM read from it: the 12 can be the model or the RAM. */
const OPEN_PAIR = /\d\s?[/+]\s?\d/;

/**
 * The words of a title without the specs that were read from it, in one order. Every other word counts, also a color:
 * "WD Blue" and "WD Red" are two drives. Each spec takes away one word only, so "Redmi 12 12/256GB" keeps its 12.
 */
function modelWords(title: string, specs: Specs): string | null {
  if (specs.ram?.from !== "title" && OPEN_PAIR.test(title)) return null;
  const words = [...productTokens(title), ...(title.toLowerCase().match(LONE_SIGN) ?? []).map((sign) => sign.trim())];
  const drop = (...forms: string[]) => {
    const index = forms.map((form) => words.indexOf(form)).find((place) => place >= 0);
    if (index !== undefined) words.splice(index, 1);
  };
  const stated = (key: SpecKey) => (specs[key]?.from === "title" ? specs[key].value : "");
  for (const size of [stated("ram"), stated("storage")]) if (size) drop(size.replace(" ", "").toLowerCase(), size.split(" ")[0]);
  for (const part of stated("screen").replace('"', "").split(".")) if (part) drop(`${part}inch`, `${part}инч`, part);
  const chip = stated("chip");
  for (const part of chip ? productTokens(chip) : []) drop(part);
  const filler = new Set([...UNITS, ...(stated("ram") && stated("storage") ? MEMORY_WORDS : []), ...(chip ? CHIP_WORDS : [])]);
  const left = words.filter((word) => !filler.has(word));
  // A title that names its chip says more than one that does not.
  return left.length ? [...left.sort(), chip ? "with-chip" : ""].join(" ") : null;
}

/** A family name that a fuller chip name can start with. "M4" is not one: "M4 Pro" is another chip. */
const CHIP_FAMILY = /^(?:Core(?: Ultra)?|Ryzen(?: AI)?) [iX]?[3579]$/;

/** True when `full` says the same as `short` and more: "Core i5-13420H" for "Core i5", both regions for one of them. */
function saysMore(full: string, short: string) {
  if (CHIP_FAMILY.test(short) && (full.startsWith(`${short}-`) || full.startsWith(`${short} `))) return true;
  const regions = full.split(" / ");
  return regions.length > 1 && regions.some((region) => region.startsWith(`${short} (`));
}

/** Every value of one spec with its shops. A short chip name joins the fuller one, unless it fits two of them. */
function shopValues(entries: Entry[], key: SpecKey): ShopValue[] {
  const stated = entries.flatMap(({ listing, specs }) => (specs[key] ? [{ value: specs[key].value, seller: listing.seller }] : []));
  const names = [...new Set(stated.map(({ value }) => value))];
  const values = new Map<string, Set<string>>();
  for (const { value, seller } of stated) {
    const fuller = key === "chip" ? names.filter((name) => saysMore(name, value)) : [];
    const name = fuller.length === 1 ? fuller[0] : value;
    values.set(name, (values.get(name) ?? new Set()).add(seller));
  }
  return [...values].map(([value, sellers]) => ({ value, sellers: [...sellers] }));
}

type Group = { ticked: Entry; model: SpecModel | null; members: Entry[]; cheap: boolean };

/** The one RAM size of a storage size, when the maker sells it with one only. */
const ramRule = (model: SpecModel, storage: string) => model.ramByStorage?.rules.find((rule) => rule.storage.includes(storage))?.ram;

/** True when a buyer chooses the RAM, so another size is another product. */
const freeRam = (model: SpecModel, storage: string) => !!model.ram && model.ram.min !== model.ram.max && !ramRule(model, storage);

/** The ticked listing with the others that are surely the same product. */
function sameProduct(ticked: Entry, entries: Entry[]): Group {
  const { model, specs } = ticked;
  const named = ticked.name ? entries.filter(({ name }) => name === ticked.name) : [ticked];
  const cheap = new Set(outliers(named.map(({ listing }) => listing)));
  // Probably a part or an accessory with the product's name: it gets nothing from the saved list.
  if (cheap.has(ticked.listing)) return { ticked, model: null, members: [ticked], cheap: true };
  const alone = { ticked, model, members: [ticked], cheap: false };
  if (model && !specs.storage) return alone;
  const peers = named.filter((entry) => !cheap.has(entry.listing) && entry.specs.storage?.value === specs.storage?.value);
  // The specs that can still split the peers: the saved model settles all of them but a RAM the buyer chooses.
  const keys = !model ? SPEC_KEYS : freeRam(model, specs.storage?.value ?? "") ? (["ram"] as const) : [];
  // When the peers are several products, a listing that does not say which one it is belongs to none of them.
  const apart = keys.filter((key) => shopValues(peers, key).length > 1);
  if (apart.some((key) => !specs[key])) return alone;
  return { ticked, model, members: peers.filter((entry) => apart.every((key) => entry.specs[key]?.value === specs[key]?.value)), cheap: false };
}

// ---------------------------------------------------------------- the result

function fromShops(entries: Entry[], key: SpecKey): CompareSpec {
  const values = shopValues(entries, key);
  return values.length > 1 ? { state: "differs", values } : values.length ? { state: "stated", ...values[0] } : { state: "missing" };
}

function fromRange(range: MemoryRange | undefined): CompareSpec {
  if (!range) return { state: "missing" };
  return range.min === range.max ? { state: "list", value: range.min } : { state: "list", range };
}

/** The saved list wins. A memory size that depends on the unit sold is what the shops state; the list's range is only for silent shops. */
function compareSpecs(model: SpecModel | null, members: Entry[]): CompareProduct["specs"] {
  const [screen, ram, storage, chip] = SPEC_KEYS.map((key) => fromShops(members, key));
  if (!model) return { screen, ram, storage, chip };
  const size = storage.state === "stated" ? storage.value : "";
  const narrowed = ramRule(model, size);
  const oneRam = model.ram && model.ram.min === model.ram.max;
  return {
    screen: model.screen ? { state: "list", value: model.screen, ...(model.marketed && model.marketed !== model.screen ? { marketed: model.marketed } : {}) } : screen,
    ram: ram.state !== "missing" && !oneRam ? ram : narrowed ? { state: "list", value: narrowed } : fromRange(model.ram),
    storage: storage.state === "missing" ? fromRange(model.storage) : storage,
    chip: model.chips?.length ? { state: "list", value: model.chips.map(({ value, region }) => (region ? `${value} (${region})` : value)).join(" / ") } : chip,
  };
}

/** The saved model with what tells this product apart from others of the model. */
function modelName(model: SpecModel, { specs, cellular }: Entry) {
  const storage = specs.storage?.value;
  const ram = freeRam(model, storage ?? "") ? specs.ram?.value : undefined;
  const memory = ram ? (storage ? `${ram} / ${storage}` : `${ram} RAM`) : storage;
  return [model.name, memory, cellular ? "Cellular" : ""].filter(Boolean).join(" ");
}

function toProduct({ ticked, model, members, cheap }: Group, { query, checkedAt }: SavedReport): CompareProduct {
  // All members are this product, whatever the search called them, so the report's rule sees them as exact.
  // The saved range is the one of new and used offers; the page makes the shown price from it (lib/compare-view.ts).
  const onSale = devices(members.map(({ listing }): Listing => ({ ...listing, match: "exact" })));
  const { title, price } = ticked.listing;
  return {
    name: model ? modelName(model, ticked) : title,
    title,
    modelId: model?.id ?? null,
    price: onSale.length ? { state: "range", low: onSale[0].price, high: onSale[onSale.length - 1].price } : { state: "sold_out", lastPrice: price },
    offers: members.map(({ listing }) => ({ seller: listing.seller, title: listing.title, price: listing.price, url: listing.url, stock: listing.stock })).sort((a, b) => a.price - b.price),
    specs: compareSpecs(model, members),
    used: model && usedPrice(model.id),
    maybeAccessory: cheap || ticked.outlier || accessoryVerdictFor(query, title, readableUrl(ticked.listing.url)) !== "no",
    checkedAt,
  };
}

const failed = (code: CompareError["code"], picks: number[] = []): CompareOutcome => ({ ok: false, error: { code, picks } });

/** Between two searches the price can change. Then only two stated storage sizes tell two listings of one address apart. */
function isSameListing(one: Entry, two: Entry, twoReports: boolean) {
  const { listing: a, specs } = one;
  const { listing: b } = two;
  if (a.seller !== b.seller || a.url !== b.url || a.title !== b.title) return false;
  const [first, second] = [specs.storage?.value, two.specs.storage?.value];
  return a.price === b.price || (twoReports && !(first && second && first !== second));
}

/** `reports` holds the parsed JSON of each picked report by its id. A report that is not there (or null) is an error of its picks. */
export function compareProducts(reports: ReadonlyMap<string, unknown>, picks: readonly ComparePick[]): CompareOutcome {
  if (picks.length < MIN_PICKS || picks.length > MAX_PICKS) return failed("pick_count");
  const read = new Map<string, SavedReport>();
  const found: { ticked: Entry; report: SavedReport }[] = [];
  for (const [index, { reportId, url, price }] of picks.entries()) {
    const saved = reports.get(reportId);
    if (!isRecord(saved)) return failed("report_missing", [index]);
    const report = read.get(reportId) ?? readReport(saved);
    read.set(reportId, report);
    const ticked = report.entries.find(({ listing }) => listing.url === url && listing.price === price);
    if (!ticked) return failed("listing_missing", [index]);
    found.push({ ticked, report });
  }
  for (const [index, { ticked, report }] of found.entries()) {
    for (let other = index + 1; other < found.length; other += 1) {
      const second = found[other];
      // Two searches can find the same product in different shops.
      const entries = report === second.report ? report.entries : [...report.entries, ...second.report.entries];
      if (isSameListing(ticked, second.ticked, report !== second.report) || sameProduct(ticked, entries).members.includes(second.ticked)) return failed("same_product", [index, other]);
    }
  }
  return { ok: true, products: found.map(({ ticked, report }) => toProduct(sameProduct(ticked, report.entries), report)) };
}
