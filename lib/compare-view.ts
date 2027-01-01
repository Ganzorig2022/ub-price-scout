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

/** The offers that can still be bought first, then the sold-out ones, each part by price. */
export function offersInOrder(offers: readonly CompareOffer[]): CompareOffer[] {
  const soldOut = ({ stock }: CompareOffer) => Number(stock === "out_of_stock");
  return [...offers].sort((a, b) => soldOut(a) - soldOut(b) || a.price - b.price);
}

// ---------------------------------------------------------------- names that look the same

/** "128 GB" stays on one line. */
export const unbroken = (name: string) => name.replace(/\s+/g, " ").replace(/(\d) (?=[GT]B\b)/g, "$1\u00a0");

/**
 * Letter widths of Golos Text semibold in 1/100 of the font size, measured in Chrome and rounded up. Measure again when
 * the font, the text size or the padding of the names changes. Too wide only costs one extra true line.
 */
const LETTER_WIDTHS: [number, string][] = [
  [28, "' \u00a0ij"],
  [34, ".,:;!lI|"],
  [40, "f-()[]r°t"],
  [50, "\"*г/1_"],
  [55, "zт–?7зьs"],
  [58, "cсчэГakxJLавкх+=evyеёуя"],
  [60, "uлүhnoF235боп₮"],
  [64, "ийнөъbdgpqEZ69дрЕЁ48цT0Т®"],
  [70, "PSЗРЬБBYВҮЧ#ARVАУCKXСХЭЯ&"],
  [78, "DКGмЛUЪыДПHNOQфИЙНОӨЦю"],
  [91, "жwш%mщMМФ™Ы"],
  [103, "ЮWШ@ЖЩ"],
];
/** A letter that is not in the list, like an emoji. */
const UNKNOWN_WIDTH = 140;
const WIDTH = new Map(LETTER_WIDTHS.flatMap(([width, letters]) => [...letters].map((letter) => [letter, width] as const)));
const widthOf = (text: string) => [...text].reduce((sum, letter) => sum + (WIDTH.get(letter) ?? UNKNOWN_WIDTH), 0);

/** One line of a name in the narrowest column: 119.5 px at a text size of 14 px, for 2 products on a 320 px phone. */
const LINE_WIDTH = 853;
const DOTS_WIDTH = 97;

/** The start of a text that fits in the width, at least one letter. */
function fitting(letters: string, width: number) {
  let end = 0;
  for (const letter of letters) {
    if (end > 0 && widthOf(letters.slice(0, end) + letter) > width) break;
    end += letter.length;
  }
  return letters.slice(0, end);
}

/** What is surely visible of a name in 3 lines of the narrowest column. The "…" takes the end of a cut name. */
function shownName(name: string) {
  const lines = [""];
  for (const word of unbroken(name).trim().split(" ")) {
    const last = lines.length - 1;
    const longer = `${lines[last]} ${word}`.trimStart();
    if (widthOf(longer) <= LINE_WIDTH) {
      lines[last] = longer;
      continue;
    }
    if (lines[last]) lines.push("");
    // A word that is longer than a line is broken where the line ends.
    for (let rest = word; rest; ) {
      const part = fitting(rest, LINE_WIDTH);
      lines[lines.length - 1] = part;
      rest = rest.slice(part.length);
      if (rest) lines.push("");
    }
  }
  const text = lines.length > 3 ? [lines[0], lines[1], fitting(lines[2], LINE_WIDTH - DOTS_WIDTH)] : lines;
  return { text: text.join(" ").toLowerCase(), cut: lines.length > 3 };
}

/** A cut name is also like one that only goes on where the first one has its "…". */
const looksAlike = (one: ReturnType<typeof shownName>, two: ReturnType<typeof shownName>) =>
  one.text === two.text || (one.cut && two.text.startsWith(one.text)) || (two.cut && one.text.startsWith(two.text));

/** One line of a note in the narrowest column. A note is never cut, so a longer text is not used. */
const MAX_NOTE = 18;
const short = (note: string) => (note && note.length <= MAX_NOTE ? note : null);

/** The one sure value of a spec. */
function sureValue(spec: CompareSpec | null) {
  if (!spec || spec.state === "missing" || spec.state === "differs" || "range" in spec) return null;
  return spec.value.includes(" / ") ? null : short(spec.value);
}

const money = (value: number) => `${new Intl.NumberFormat("mn-MN").format(value)}₮`;

function priceText({ price }: ViewProduct) {
  if (!price) return null;
  if (price.state === "sold_out") return `Дууссан ${money(price.lastPrice)}`;
  return price.low === price.high ? money(price.low) : `${money(price.low)} - ${money(price.high)}`;
}

/**
 * What the page shows below each name: "" when nobody can take it for another one, else what tells it apart. First the
 * specs that are sure and differ, then the price, and last the place in the table. Never words of the name or a shop.
 */
export function nameNotes(products: readonly ViewProduct[]): string[] {
  const shown = products.map(({ name }) => shownName(name));
  const notes = products.map((): string[] => []);
  const alike = products.flatMap((_, one) => products.flatMap((__, two) => (one < two && looksAlike(shown[one], shown[two]) ? [[one, two]] : [])));

  const note = (index: number) => notes[index].join(" · ");

  /** Gives a text only to the products that need it, so that the notes stay short. A null is "not known" and tells nothing. */
  const add = (texts: (string | null)[], differ: (one: number, two: number) => boolean = () => true) => {
    const apart = alike.filter(
      ([one, two]) => (!note(one) || !note(two) || note(one) === note(two)) && texts[one] !== null && texts[two] !== null && texts[one] !== texts[two] && differ(one, two),
    );
    const needed = new Set(apart.flatMap((pair) => (note(pair[0]) === note(pair[1]) ? pair : pair.filter((index) => !note(index)))));
    for (const index of needed) if (texts[index]) notes[index].push(texts[index]);
  };

  for (const key of ["storage", "ram", "chip", "screen"] as const) {
    const values = products.map(({ specs }) => sureValue(specs[key]));
    add(values.map((value) => value && key === "ram" ? `${value} RAM` : value), (one, two) => isDifferent([products[one].specs[key], products[two].specs[key]]));
  }
  add(products.map(priceText));
  add(products.map((_, index) => `${index + 1}-р бараа`));
  return products.map((_, index) => note(index));
}
