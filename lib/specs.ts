import { isAccessory } from "./accessories.ts";

/**
 * Reads screen, RAM, storage and chip from a product title and from the shop's own search answer.
 * A wrong spec is worse than a missing one: every reader gives a value only when the text allows one reading.
 *
 * All of this is outside text, so the input is cut to a fixed length and no pattern has an open-ended run.
 */

export type SpecKey = "screen" | "ram" | "storage" | "chip";
export type Spec = { value: string; from: "title" | "shop" };
export type Specs = Partial<Record<SpecKey, Spec>>;

export type SpecSource = {
  title: string;
  /** Product address: some shops name the accessory only there. */
  url?: string;
  /** The shop's property object. */
  fields?: Record<string, string>;
  /** The shop's description, HTML or plain text. */
  description?: string;
};

const MAX_TITLE = 300;
const MAX_FIELD = 300;
const MAX_FIELDS = 200;
const MAX_DESCRIPTION = 20_000;
/** How much text after a label in a description belongs to it. */
const MAX_VALUE = 120;

/** What one text says about one spec: a value, "conflict" (several values, so none is sure), or undefined (nothing). */
type Reading<T> = T | "conflict" | undefined;

function single<T>(values: Iterable<T>): Reading<T> {
  const unique = [...new Set(values)];
  return unique.length > 1 ? "conflict" : unique[0];
}

/** Lower case, one kind of space, quote and dash, Latin "gb"/"tb". Line breaks stay. */
function plain(text: string) {
  return text
    .toLowerCase()
    .replace(/[®™\u200b-\u200f\u2060\ufeff]/g, "")
    .replace(/[^\S\n]/g, " ")
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/[“”″]|''|´´|’’/g, '"')
    .replace(/(\d\s?)([гт])б(?![a-zа-яөүё0-9])/g, (_whole, head: string, letter: string) => `${head}${letter === "г" ? "gb" : "tb"}`)
    // "Wi-Fi 6 / 256GB": the 6 is not memory.
    .replace(/wi-?fi(?:\s?\de?(?![\da-z]|\s?[gt]b))?/g, "wifi")
    .replace(/\bm\.2\b(?:\s22\d\d\b)?/g, " ")
    .replace(/\b(ram|ssd|hdd|rom)(?=\d)/g, "$1 ");
}

const flat = (text: string) => plain(text.replace(/\n/g, " ")).replace(/ {2,}/g, " ").trim();

// ---------------------------------------------------------------- screen

const INCHES = /(?<![a-zа-яөүё\d./])(?<!\d,)(\d{1,3})(?:\.(\d{1,2})|,(\d))?[\s-]{0,3}(?:"|inch|инч)/g;
/** The number before a size: "14 - 16 inch", "11, 13 inch", "14 or 16 inch". */
const RANGE_START = /(?<![a-zа-яөүё\d.,-])(\d{1,2}(?:\.\d{1,2})?)\s{0,2}(?:[-~,&]|\/|or|to|and|эсвэл|болон)\s{0,2}$/;
/** Sizes Apple sells its tablets and laptops by; in those titles the number often has no unit. */
const APPLE_BARE_SIZE = /(?:\b(?:ipad|macbook)\s(?:air|pro)\s(11|13|14|15|16)|(?<![\d.,a-z/])(?<!\d-)(7\.9|8\.3|9\.7|10\.2|10\.5|10\.9|12\.9|13\.3|13\.6|14\.2|15\.3|16\.2))(?![\d.,/+-]|\s?(?:gb|tb|gen|th\b|core|[/+]))/g;

function inchText(size: number) {
  return `${size}"`;
}

/** Two near sizes are a range. Not "iPhone 15 - 6.1 inch", "Slim 3 - 15.6 inch" (model names) or "15-15.6 inch" (one size, twice). */
function isRange(before: string, size: number) {
  const first = Number(RANGE_START.exec(before)?.[1] ?? 0);
  return first < (Number.isInteger(first) ? Math.floor(size) : size) && first * 1.5 >= size;
}

/** `min` keeps drive bays (2.5") and camera sensors out of titles and descriptions; a watch screen in a shop's own field is smaller. */
function readScreen(text: string, min: number): Reading<string> {
  const found = [...text.matchAll(INCHES)].map((match) => ({ start: match.index, size: Number(`${match[1]}.${match[2] ?? match[3] ?? 0}`) })).filter(({ size }) => size >= min && size <= 100);
  if (found.some(({ start, size }) => isRange(text.slice(Math.max(0, start - 16), start), size))) return "conflict";
  if (found.length) return single(found.map(({ size }) => inchText(size)));
  // A labelled number with no unit. Above 18.4 it may be centimetres or the millimetres of a watch.
  const bare = /^\s{0,3}(\d{1,2}(?:\.\d{1,2})?)\s{0,3}$/.exec(text);
  const size = bare ? Number(bare[1]) : 0;
  return size >= 4 && size <= 18.4 ? inchText(size) : undefined;
}

function readTitleScreen(title: string): Reading<string> {
  // The quotes around a name are not inch marks: `"iPhone 15" утас`. An inch mark always follows a digit.
  const text = title.replace(/(^|\D)"([^"]{1,80})"/g, "$1$2 ");
  const marked = readScreen(text, 4);
  if (marked || !/\b(?:ipad|macbook)\b/.test(text)) return marked;
  return single([...text.matchAll(APPLE_BARE_SIZE)].map((match) => inchText(Number(match[1] ?? match[2]))));
}

// ---------------------------------------------------------------- RAM and storage

/** With no unit, only these numbers can be RAM or storage. Same lists as in matching.ts. */
const RAM_GB = new Set([2, 3, 4, 6, 8, 12, 16, 18, 24, 32]);
const STORAGE_GB = new Set([32, 64, 128, 256, 512, 1024]);
/** Every size a product is sold with, in GB. Others ("100GB" of data) are not read. */
const KNOWN_GB = new Set([1, 2, 3, 4, 6, 8, 10, 12, 16, 18, 20, 24, 32, 36, 40, 48, 64, 96, 120, 128, 192, 240, 250, 256, 320, 480, 500, 512, 750, 960]);
const MAX_RAM = 192;

/** One size or sizes joined by "/" or "+": "256gb", "12/256gb", "8gb + 256gb", "64/128/256gb". */
const SIZE_RUN = /(?<![a-zа-яөүё\d.])(?<!\d,)\d{1,4}(?:\s{0,3}[gt]b(?![a-zа-яөүё\d]|\/s(?![a-z]))|(?![a-zа-яөүё\d]|[.,]\d))(?:\s{0,3}[/+]\s{0,3}\d{1,4}(?:\s{0,3}[gt]b(?![a-zа-яөүё\d]|\/s(?![a-z]))|(?![a-zа-яөүё\d]|[.,]\d))){0,4}/g;
const SIZE = /(\d{1,4})\s{0,3}([gt]b)?/g;

// Words that may stand beside or between sizes, taken from real titles and shop answers. Any other word makes a size
// without its own label unsure, so a new wording costs a value and never gives a wrong one.
const MEMORY_WORD = "ram|рам|rom|ssd|hdd|hard|хард|emmc|ufs|nvme|sata|pcie|(?:lp)?ddr\\dx?(?:-\\d{4})?|\\d{4}\\s?mhz|soldered|onboard|unified|so-?dimm|storage|internal|санах\\sой";
const COLOUR = "black|white|blue|red|green|pink|purple|violet|yellow|gold|silver|gr[ae]y|graphite|navy|starlight|midnight|titanium|natural|desert|orange|teal|ultramarine|lavender|lime|mint|cream|beige|brown|bronze|copper|rose|sky|space|phantom|cobalt|awesome|icy|jet|dark|light|cosmic|arctic|luna|хар|цагаан|хөх|цэнхэр|улаан|ногоон|ягаан|шар|саарал|мөнгөлөг|алтан";
const PRODUCT_WORD = "wifi|cellular|lte|[345]g|esim|new|used|шинэ|хуучин|гар|ухаалаг|утас|таблет|зөөврийн|компьютер|notebook|laptop|tablet|phone|smartphone|dell|hp|asus|acer|msi|lenovo|samsung|apple|celeron|pentium|business|[uq]?hd|fhd|wuxga|oled|camera";
/** Names that take a model number or a version right after them: "Redmi 12/128" can be the Redmi 12. */
const NUMBERED_NAME = "iphone|ipad|galaxy|redmi|poco|pad|tab|note|book|air|mini|fold|flip|magic|magicpad|pixel|android|ios|ipados|windows|win|gen|series|ryzen|core|xiaomi|huawei|honor|samsung|apple|lenovo|oneplus|realme|oppo|vivo|nokia|tecno|infinix|sony";
const TAKES_NUMBER = new RegExp(`^(?:${NUMBERED_NAME}|[a-zа-яөүё])$`);
/** Parts of a model name: fine before a size, not after it ("64GB mini SD"). */
const MODEL_WORD = `${NUMBERED_NAME}|(?:samsung|galaxy)\\s[a-z]|x[rs]?(?:\\smax)?|chip|generation|ultra|plus|lite|fe|se|(?:pro\\+?|m\\d)[\\s/-]max|pro|macbook|matepad|thinkpad|ideapad|aspire|nitro|victus|omen|pavilion|vivobook|zenbook|katana|legion|loq|yoga|chromebook|matebook|elitebook|probook|latitude|inspiron|surface|inch|инч|багтаамж|i[3579](?:-[a-z\\d]{3,7})?|\\d{4,5}[a-z]{1,2}`;
const LETTER = "[a-zа-яөүё0-9]";
const GAP = new RegExp(`^(?:[\\s+/,|-]|\\((?:${MEMORY_WORD})\\)|(?:${MEMORY_WORD}|memory|${COLOUR})(?!${LETTER})){0,12}$`);
const KNOWN_WORD_END = new RegExp(`(?<!${LETTER}|[.-])(?:${MEMORY_WORD}|${COLOUR}|${PRODUCT_WORD}|${MODEL_WORD})$`);
/** A word with a number at the end: "SM-A556B" in one piece, or only the "A55" of "Galaxy-A55". */
const NUMBER_ENDS = [new RegExp(`(?<!${LETTER})[a-z.+-]{0,8}\\d[a-z\\d.+-]{0,15}$`), new RegExp(`(?<!${LETTER})[a-z.]{0,8}\\d[a-z\\d.]{0,15}$`)];

/**
 * Before a size a known word, and up to five numbers after it: "Galaxy A55", "iPad Air 10.9". Not "flash 3.0", "microSD V30".
 * A loop and not one pattern: a row of dashes fits a repeated group in too many ways, and one title could take a second.
 */
function knownBefore(text: string, numbers = 5): boolean {
  const rest = text.replace(/[\s:+,/|()"-]{1,6}$/, "");
  if (!rest || KNOWN_WORD_END.test(rest)) return true;
  if (!numbers) return false;
  const cuts = new Set(NUMBER_ENDS.map((pattern) => rest.search(pattern)));
  return [...cuts].some((cut) => cut >= 0 && knownBefore(rest.slice(0, cut), numbers - 1));
}

/** After a size: the end, a separator, a known word, a year, a screen size, a chip or Apple's and Samsung's order codes. An open bracket here holds the next size. */
const KNOWN_AFTER = new RegExp(`^(?:[\\s(:+-]{0,4}(?:$|(?:${MEMORY_WORD}|${COLOUR}|${PRODUCT_WORD}|20[12]\\d|\\d{1,2}\\.\\d{1,2}|\\d{1,2}\\s?inch|\\d{2,5}\\s?(?:mah|hz|mp)|[im]\\d(?:-[a-z\\d]{3,7})?|m(?=[a-z]{0,3}\\d)[a-z\\d]{4,6}|[a-z]{2}(?=/a)|sm-[a-z]\\d{3}[a-z]?)(?!${LETTER}))|\\s?[,/|;).*+]|\\s?\\([^()]{0,40}$)`);

/** "iPhone 15 + Samsung T7 1TB": a size after another thing in the box is not the product's. */
const BUNDLE = /\s\+\s?(?!cellular|lte)[a-zа-яөүё]/;

const COMPUTER = /\b(?:laptop|notebook|macbook|i?mac|thinkpad|thinkbook|ideapad|chromebook|vivobook|zenbook|matebook|elitebook|probook|legion|loq|intel|celeron|ryzen|core\s(?:i\d|ultra)|i[3579]|rtx|gtx|geforce)\b|ноутбук|зөөврийн/;
const GRAPHICS = /(?<![a-zа-яөүё\d])(?:rtx|gtx|gt|rx|mx|arc|geforce|nvidia|quadro|radeon|vga|gpu|graphics?|график|видео|[2-5]0[5-9]0(?:ti)?)(?![a-zа-яөүё])/;

/** "x 3 төлөлт" is three payments. */
const PAYMENTS = /[x*×х]\s?\d{1,2}\s?(?:төлөлт|сар)/g;
const COUNT = "[x*×х]|pcs|ш(?:ирхэг)?";
const TIMES_BEFORE = new RegExp(`(?<!${LETTER}|[.,])(\\d)\\s?(?:${COUNT})\\s?(\\d{1,4}\\s?[gt]b)`, "g");
const TIMES_AFTER = new RegExp(`(\\d{1,4}\\s?[gt]b)((?:\\s(?:ssd|hdd|nvme|emmc|ram|so-?dimm|(?:lp)?ddr[a-z\\d-]{1,8})){0,2})\\s?\\(?(?:[x*×х]\\s?(\\d)(?![\\d.])|(\\d)\\s?(?:${COUNT})(?!${LETTER}))\\)?`, "g");
const PART = "\\d{1,4}\\s?[gt]b(?:\\s(?:soldered|onboard|so-?dimm|ssd|(?:lp)?ddr[a-z\\d-]{1,8})){0,3}";
/** A total and its parts: "24GB (16GB + 8GB)", "32GB DDR5 16GB+16GB". */
const TOTAL = new RegExp(`(\\d{1,4}\\s?[gt]b)((?:\\s(?:ram|(?:lp)?ddr[a-z\\d-]{1,8})){0,2})(\\s?[:=]?\\s?|(?:\\sssd)?\\s?\\()(${PART}(?:\\s?\\+\\s?${PART}){1,7})(\\)?)`, "g");

/** The label directly after or before a size. Group 1 is storage, group 2 RAM, group 3 a DDR type, which counts for less. */
const LABEL_AFTER = /^[\s(-]{0,3}(?:(?:pcie|of|internal|soldered|onboard|gen\s?\d|\d\.\d(?:\s?[x×]\d)?|x\d)\s){0,4}(?:(ssd|hdd|hard|хард|rom|emmc|ufs|nvme|storage)|(ram|рам|(?:lp)?ddr[2-5]x?|so-?dimm|soldered|onboard|unified))(?![a-zа-яөүё])/;
const LABEL_BEFORE = /(?<![a-zа-яөүё])(?:(ssd|hdd|hard|хард|rom|emmc|nvme|(?<=(?:^|[,;|/(])\s?)storage)|(ram|рам)|((?:lp)?ddr[2-5]x?(?:-\d{4})?))\s?[:=-]?\s?$/;
/** Only for a size with its own label: "up to 32GB RAM", "1TB SSD хүртэл" is what the product could have. */
const OPTION_BEFORE = /(?:\b(?:to|maximum|(?<!(?:pro\+?|m\d|pad)[\s-])max|optional|support[a-z]{0,3}|upgrad[a-z]{1,8}|external|extra|virtual)|нийт|өргөтг[а-яөүё]{0,10})[\s:(-]{0,3}(?:(?:ram|ssd|hdd|storage)[\s:-]{0,3})?$/;
const OPTION_AFTER = /^[\s(-]{0,3}(?:хүртэл|болгох|нэмэх|нэмж|өргөт|аар|ээр|сонголт|optional|slot|cloud|max(?:imum)?\s?(?:$|[,;)]))/;

type Kind = "ram" | "storage";
type Role = Kind | "any";
type Memory = { ram: Reading<number>; storage: Reading<number>; /** A small size with nothing that says what it is. */ lone?: number };
/** A size and the text on both sides, up to the next size. `first` and `last` count the sizes of the text. */
type Size = { gb: number; before: string; after: string; first: number; last: number; label?: Kind; ddr?: boolean; sure: boolean };

/** Whether two sizes without labels are RAM and storage. "32/128" is two variants of a tablet, and RAM and storage of a computer. */
function fits(small: number, big: number, computer: boolean) {
  const ratio = big / small;
  if (computer && small <= 64 && big >= 128 && ratio >= 4) return true;
  return small <= 24 && ratio >= 8 && ratio <= 512 && (small < 16 || ratio > 8);
}

/**
 * True when the unitless first number of "12/128" can be the model number: it stands right after a name that takes
 * one, or no other word before it has a number. "Redmi Note 13 Pro 12/256" is sure. An iPad's RAM is never written so.
 */
function maybeModel(first: number, before: string) {
  const ipad = /\bipad\b/.test(before);
  // Too big for a model number: "iPad 16/64GB" and "iPhone 32/128GB" list two variants.
  if (first > (ipad ? 12 : 24)) return false;
  // "MacBook Pro M1 16/512GB" can be the 16-inch one.
  if (first === 16 && /\bmacbook pro\b(?!.{0,80}\b1[3-6]\b)/.test(before)) return true;
  const tokens = before.replace(INCHES, " ").match(/[a-zа-яөүё0-9.]{1,30}/g) ?? [];
  const last = tokens.at(-1);
  if (ipad || !last || TAKES_NUMBER.test(last)) return true;
  return !tokens.some((word) => /\d/.test(word) && !/^(?:(?:19|20)\d\d|[45]g|\d{1,4}[gt]b)$/.test(word));
}

function toGb(digits: string, unit: string | undefined, run: string) {
  const number = Number(digits);
  if (unit === "tb" || (!unit && number === 1 && run.includes("tb"))) return number <= 24 ? number * 1024 : 0;
  // 1000 and 1024 GB are both written for 1 TB.
  if (number >= 1000) return number % 1000 === 0 ? number * 1.024 : number % 1024 === 0 ? number : 0;
  return KNOWN_GB.has(number) && (unit || RAM_GB.has(number) || STORAGE_GB.has(number)) ? number : 0;
}

/** "2x512gb" and "512gb ssd x2" become "512gb+512gb", and parts that count up to the total beside them go away. */
function writeOut(text: string, computer: boolean) {
  const repeat = (size: string, times: string) => Array(Math.max(1, Number(times))).fill(size).join("+");
  const sum = (part: string) => [...part.matchAll(/(\d{1,4})\s?([gt]b)/g)].reduce((total, [, digits, unit]) => total + toGb(digits, unit, ""), 0);
  // A phone's "8GB (4GB + 4GB)" counts memory that it borrows from the storage.
  const modules = computer || /[\db]\s?[x*×х]\s?\d|soldered|so-?dimm/.test(text);
  return text
    .replace(PAYMENTS, ",")
    .replace(TIMES_BEFORE, (_whole, times: string, size: string) => repeat(size, times))
    .replace(TIMES_AFTER, (whole, size: string, label: string, times?: string, count?: string) => `${repeat(size, times ?? count ?? "1")}${label}${whole.endsWith(")") && !whole.includes("(") ? ")" : ""}`)
    .replace(TOTAL, (whole, total: string, label: string, between: string, parts: string, close: string) =>
      modules && between.includes("(") === (close === ")") && sum(total) === sum(parts) ? `${total}${label}${between.replace("(", "")}`.trimEnd() : whole,
    );
}

/** Every size of the text with its own label. A label between two sizes belongs to one of them. */
function findSizes(text: string, role: Role): Size[] {
  const spots: { gb: number; start: number; end: number; sure: boolean }[] = [];
  for (const run of text.matchAll(SIZE_RUN)) {
    const parts = [...run[0].matchAll(SIZE)];
    const sizes = parts.map(([, digits, unit]) => toGb(digits, unit, run[0]));
    // With no unit at all only the plain pair counts: "12/256".
    if (!/b/.test(run[0]) && !(parts.length === 2 && RAM_GB.has(sizes[0]) && STORAGE_GB.has(sizes[1]) && fits(sizes[0], sizes[1], false))) continue;
    parts.forEach((part, index) => {
      // Under a RAM or storage label the numbers are no model name.
      const model = index === 0 && !part[2] && role === "any" && maybeModel(sizes[0], text.slice(0, run.index));
      const start = run.index + part.index;
      // "128GB / 12 сар": a small number after a size is not surely memory.
      if (sizes[index] && !model) spots.push({ gb: sizes[index], start, end: start + part[0].trimEnd().length, sure: Boolean(part[2]) || index === 0 || sizes[index] >= 64 });
    });
  }

  const gaps = [...spots, undefined].map((spot, index) => text.slice(spots[index - 1]?.end ?? 0, spot?.start));
  const found: Size[] = spots.map(({ gb, sure }, index) => ({ gb, sure, before: gaps[index], after: gaps[index + 1], first: index, last: index }));
  gaps.forEach((gap, index) => {
    const left = found[index - 1];
    const right = found[index];
    let after = left && LABEL_AFTER.exec(gap);
    let before = right && LABEL_BEFORE.exec(gap.slice(-24));
    const kind: Kind = after?.[1] ? "storage" : "ram";
    const shared = after && before && Math.max(0, gap.length - 24) + before.index < after[0].length;
    if (after && before && (shared || Boolean(before[1]) === Boolean(after[1]))) {
      // One label for both: "RAM 8GB SSD 256GB" or "8GB RAM 256GB SSD". It is the right one's when the left one has
      // another label or is too small for a drive.
      if (left.label ? left.label !== kind : kind === "storage" && left.gb < 32 && left.gb < right.gb) after = null;
      else before = null;
    }
    if (after) {
      if (left.label && !left.ddr && left.label !== kind) left.sure = false;
      left.label = left.sure ? kind : undefined;
      left.ddr = false;
    }
    if (before) Object.assign(right, { label: before[1] ? "storage" : "ram", ddr: Boolean(before[3]) });
  });
  return found;
}

/** `role` is what the label around the text says a size is; without one the sizes explain each other. */
function readMemory(input: string, role: Role = "any", computer = COMPUTER.test(input)): Memory {
  const values: Record<Kind, Set<number>> = { ram: new Set(), storage: new Set() };
  const conflict: Record<Kind, boolean> = { ram: false, storage: false };
  let lone: number | undefined;

  let sizes = findSizes(writeOut(input, computer), role);
  for (const size of sizes) {
    // "DDR5 64GB" is a memory kit; in the title of a computer it can be the storage.
    if (size.ddr && (size.gb > 64 || (computer && size.gb > 32) || GRAPHICS.test(size.before))) Object.assign(size, { label: undefined, sure: false });
    if (size.label) size.sure = !OPTION_BEFORE.test(size.before.slice(-40)) && !OPTION_AFTER.test(size.after.replace(LABEL_AFTER, ""));
    else size.sure &&= !BUNDLE.test(size.before) && knownBefore(size.before.slice(-40)) && (KNOWN_AFTER.test(size.after) || (size.gb >= 128 && GRAPHICS.test(size.after.slice(0, 12))));
  }
  // The memory of a graphics card, unless the size has its own RAM word.
  sizes = sizes.filter((size) => size.label || size.gb >= 128 || !GRAPHICS.test(size.before));

  // "8GB+256GB Navy 8GB+256GB" says one thing twice. Any other repeated size is a second module or drive.
  const half = sizes.length / 2;
  if (half >= 2 && sizes.every((size, index) => size.gb === sizes[(index + half) % sizes.length]?.gb)) sizes = sizes.slice(0, half);
  sizes = sizes.reduce<Size[]>((list, size) => {
    const same = list.find((other) => other.gb === size.gb);
    if (same) conflict[size.label ?? same.label ?? (role !== "any" ? role : size.gb < 128 ? "ram" : "storage")] = true;
    if (same?.label) conflict[same.label] = true;
    const last = list.at(-1);
    if (last && last === same) Object.assign(last, { label: last.label ?? size.label, after: size.after, last: size.last, sure: last.sure && size.sure });
    else list.push(size);
    return list;
  }, []);

  const loose = sizes.filter((size) => !size.label);
  const has = (kind: Kind) => sizes.some((size) => size.label === kind);
  // Two sizes explain each other, or one labelled size explains the one beside it. Under a label only "8GB/256GB" does.
  const explained = role === "any" ? loose.length === 1 || sizes.length === 2 : sizes.length === 2 && Math.min(sizes[0].gb, sizes[1].gb) <= 12 && /^\s?[+/]\s?$/.test(sizes[1].before);
  const kindOf = (size: Size): Kind | undefined => {
    for (const other of sizes) {
      const [left, right] = other.first < size.first ? [other, size] : [size, other];
      if (!size.sure || !other.sure || right.first !== left.last + 1 || !GAP.test(right.before)) continue;
      if (other.label !== "ram" && !has("ram") && fits(size.gb, other.gb, computer)) return "ram";
      if (other.label !== "storage" && !has("storage") && fits(other.gb, size.gb, computer)) return "storage";
    }
  };

  for (const size of sizes) if (size.label && size.sure) values[size.label].add(size.gb);
  for (const size of loose) {
    const kind = explained ? kindOf(size) : undefined;
    if (kind) values[kind].add(size.gb);
    else if (role !== "any") {
      // The label says what an unnamed size is; two different ones are a conflict.
      if (size.sure) values[role].add(size.gb);
    } else if (sizes.length === 1) {
      // In a computer 64 GB can be both, and a Mac with a Max chip never had 128 GB of storage.
      const least = /\bm\d\s(?:max|ultra)\b/.test(input) ? 512 : computer ? 120 : 64;
      if (size.sure && size.gb >= least) values.storage.add(size.gb);
      else if (size.sure) lone = size.gb;
    } else {
      // One more size than the product can have, or sizes that do not explain each other.
      if (size.sure && size.gb < 128 && (has("ram") || loose.filter((other) => other.gb <= 24).length > 1)) conflict.ram = true;
      if (has("storage") ? size.sure && size.gb > 24 : loose.length > 1) conflict.storage = true;
    }
  }

  const ram = conflict.ram ? "conflict" : single(values.ram);
  const storage = conflict.storage ? "conflict" : single(values.storage);
  return { ram: typeof ram === "number" && ram > MAX_RAM ? undefined : ram, storage: typeof storage === "number" && storage < 16 ? undefined : storage, lone };
}

function memoryText(gb: number) {
  return gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`;
}

// ---------------------------------------------------------------- chip

type ChipRule = { pattern: RegExp; name: (match: RegExpExecArray) => string | null };
type ChipContext = { text: string; /** The text stands under a chip label. */ labelled: boolean };

const upper = (value: string | undefined) => (value ?? "").toUpperCase();
const words = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join(" ");
const capital = (value: string | undefined) => (value ? value[0].toUpperCase() + value.slice(1) : undefined);

/** A processor number, and not a year, a resolution, a memory size or a clock speed. */
function modelNumber(value: string) {
  return /^(?:(?:19|20)\d\d|128|256|512|720p|1080p|1440p|2160p|\d{1,5}(?:gb|tb|mb|hz|nm|mm|w|mp))$/.test(value) ? null : value.toUpperCase();
}

const EDGE = "(?![a-zа-яөүё0-9]|[.,]\\d)";
const START = "(?<![a-zа-яөүё0-9]|cortex[\\s-])";
const rule = (body: string, name: ChipRule["name"]): ChipRule => ({ pattern: new RegExp(`${START}${body}${EDGE}`, "g"), name });
const numbered = (family: (match: RegExpExecArray) => string, index: number, join = " "): ChipRule["name"] => (match) => {
  const model = modelNumber(match[index]);
  return model && `${family(match)}${join}${model}`;
};

const intelI = numbered((match) => `Core i${match[1]}`, 2, "-");

/** Full chip names. Apple's short names have their own rule below. */
const CHIP_RULES: ChipRule[] = [
  rule("i([3579])\\s?-\\s?(\\d{3,5}(?:g\\d|[a-z]{1,2})?)", intelI),
  // Without the dash a bare four-digit number can be anything ("i5 1600 x 900").
  rule("i([3579])\\s(\\d{4,5}(?:g\\d|[a-z]{1,2})|\\d{5})", intelI),
  rule("(?:core|intel)\\sultra\\s(x?[579])(?:\\s?-\\s?|\\s)(\\d{3}[a-z]{0,2})(?!\\s?(?:[gt]b|hz))", numbered((match) => `Core Ultra ${upper(match[1])}`, 2)),
  rule("(?<!(?:\\d|dual|quad|hexa|octa|deca)[\\s-])core\\s([3579])(?:\\s?-\\s?|\\s)(\\d{3}[a-z]{0,2})(?!\\s?(?:[gt]b|hz|ghz|nm|\"|-?inch|инч))", numbered((match) => `Core ${match[1]}`, 2)),
  rule("ryzen\\s(ai\\s)?([3579])(?:\\s?-\\s?|\\s)(pro\\s)?(hx\\s)?(\\d{3,4}[a-z]{0,2}|[34]0)(?!\\s?(?:[gt]b|hz|\"|inch|инч|-?core|series))", numbered((match) => words("Ryzen", match[1] && "AI", match[2], match[3] && "PRO", match[4] && "HX"), 5)),
  rule("(celeron|pentium)\\s(silver\\s|gold\\s)?([nj]?\\d{4}[a-z]?)", numbered((match) => words(capital(match[1]), capital(match[2]?.trim())), 3)),
  rule("intel\\s(?:processor\\s)?(n\\d{2,3})", (match) => `Intel ${upper(match[1])}`),
  rule("snapdragon\\s(\\d(?:cx|c|s)?)(\\+|\\splus)?(\\selite)?\\s\\(?gen\\s?(\\d)\\)?", (match) => words("Snapdragon", `${match[1]}${match[2] ? "+" : ""}`, match[3] && "Elite", `Gen ${match[4]}`)),
  rule("snapdragon\\s8\\selite(?!\\s\\(?gen)", () => "Snapdragon 8 Elite"),
  rule("snapdragon\\sx(?:\\s(plus|elite))?", (match) => words("Snapdragon X", capital(match[1]))),
  rule("snapdragon\\s(\\d{3}g?\\+?)", (match) => `Snapdragon ${upper(match[1])}`),
  rule("exynos\\s(w?\\d{3,4})", (match) => `Exynos ${upper(match[1])}`),
  rule("(dimensity|helio)\\s([a-z]?\\d{2,4}\\+?)(?:[\\s-](ultra|energy))?", (match) => words(capital(match[1]), upper(match[2]), capital(match[3]))),
  rule("kirin\\s(\\d{3,4}[a-z]?)", (match) => `Kirin ${upper(match[1])}`),
  rule("tensor\\s(g\\d)", (match) => `Tensor ${upper(match[1])}`),
  rule("unisoc\\s(?:tiger\\s)?(t\\d{3,4})", (match) => `Unisoc ${upper(match[1])}`),
];

/** Only the family: true, but less than the full name. */
const FAMILY_RULES: ChipRule[] = [
  rule("i([3579])", (match) => `Core i${match[1]}`),
  rule("(?<!\\d[\\s-])core\\sultra\\s(x?[579])", (match) => `Core Ultra ${upper(match[1])}`),
  // Without "intel" a "core 7" is mostly a core count: "Quad Core 7 inch".
  rule("intel\\score\\s([3579])(?!\\s?(?:ghz|nm|\"|-?inch|инч))", (match) => `Core ${match[1]}`),
  rule("ryzen\\s(ai\\s)?([3579])", (match) => words("Ryzen", match[1] && "AI", match[2])),
];

const APPLE_M = new RegExp(`${START}m([1-9])(?:\\s(pro|max|ultra))?${EDGE}`, "g");
const APPLE_A = new RegExp(`${START}a([89]|1\\d|20)([xz])?(?:\\s(pro|bionic|fusion)(?!\\smax))?${EDGE}`, "g");

/** "M4" is also a Poco, a Lenovo tablet and an SSD slot, "A16" a Galaxy: a title must name Apple or say "chip". */
function appleChips({ text, labelled }: ChipContext) {
  const found: { name: string; end: number }[] = [];
  const apple = /\b(?:apple|ipad|iphone|macbook|imac|mac)\b/.test(text);
  // Intel has its own Core m3 and m5: "Core m3", "m3-6Y30", "m3-8100Y".
  const intel = /\bintel\b/.test(text);
  for (const match of text.matchAll(APPLE_M)) {
    const after = text.slice(match.index + match[0].length, match.index + match[0].length + 12);
    if (intel || /core[\s-]?$/.test(text.slice(Math.max(0, match.index - 5), match.index))) continue;
    if (/^[\s-](?:\dy\d\d|\d{4}y)(?![a-z0-9])/.test(after)) continue;
    if (/^\s(?:ssd|nvme|sata|slot)/.test(after)) continue;
    if (!labelled && !apple && !/^[\s-]{1,2}(?:chip|чип)/.test(after)) continue;
    let suffix = match[2];
    if (suffix && /\bipad\b/.test(text)) suffix = "";
    // "MacBook M4 Pro" can be a MacBook Pro with the plain M4.
    if (suffix === "pro" && /\bmacbook\b/.test(text) && !/\bmacbook\spro\b/.test(text)) continue;
    found.push({ name: words(`M${match[1]}`, capital(suffix)), end: match.index + match[0].length });
  }
  for (const match of text.matchAll(APPLE_A)) {
    if (/\b(?:galaxy|samsung)\b/.test(text) || (!labelled && !apple && !/bionic|fusion/.test(match[3] ?? ""))) continue;
    found.push({ name: words(`A${match[1]}${upper(match[2])}`, match[3] === "pro" && "Pro"), end: match.index + match[0].length });
  }
  return found;
}

/** " - US/CN", "(3 nm) - ROW", "(ROW)" right after a chip name. Only the end or the next chip may follow, or the list is not complete. */
const REGION_NAME = "(?:us|usa|cn|china|row|eu|europe|global|int|intl|international|kr|korea|hk|jp|japan|ca|canada|latam|india)";
const REGION = new RegExp(`^\\s{0,2}(?:\\(\\d{1,2}\\s?nm\\)\\s{0,2})?[-(]\\s{0,2}(${REGION_NAME}(?:\\/${REGION_NAME}){0,4})\\)?[\\s/,;|]{0,4}(?:$|(?:exynos|snapdragon|dimensity|qualcomm|samsung|mediatek)\\s)`);
/** "i5-1235U/1255U", "M4 Pro/Max": a second variant of the same chip. */
const SECOND_VARIANT = /^\s?\/\s?(?:(?:pro|max|ultra)\b|\d{4,5}[a-z])/;

type Chip = { name: string; /** Only the family is known ("Core i5"). */ partial: boolean };

function matches(rules: ChipRule[], text: string) {
  return rules.flatMap(({ pattern, name }) =>
    [...text.matchAll(pattern)].flatMap((match) => {
      const value = name(match as RegExpExecArray);
      return value ? [{ name: value, start: match.index, end: match.index + match[0].length }] : [];
    }),
  );
}

function readChip(text: string, labelled: boolean): Reading<Chip> {
  const full = [...matches(CHIP_RULES, text), ...appleChips({ text, labelled })].sort((a, b) => a.end - b.end);
  const families = new Set(matches(FAMILY_RULES, text).map((chip) => chip.name));
  const names = new Set(full.map((chip) => chip.name));
  if (full.some((chip) => SECOND_VARIANT.test(text.slice(chip.end, chip.end + 12)))) return "conflict";
  if (names.size === 2 && full.length === 2) {
    const regions = full.map((chip) => REGION.exec(text.slice(chip.end, chip.end + 60))?.[1]);
    if (regions[0] && regions[1] && regions[0] !== regions[1]) return { name: full.map((chip, index) => `${chip.name} (${upper(regions[index])})`).join(" / "), partial: false };
  }
  const name = single(names);
  if (name === "conflict") return "conflict";
  if (name) return [...families].every((family) => name.startsWith(family)) ? { name, partial: false } : "conflict";
  const family = single(families);
  if (family === "conflict") return "conflict";
  return family === undefined ? undefined : { name: family, partial: true };
}

/** Several readings of one product: a family name agrees with the full name it starts. */
function joinChips(chips: Chip[]): Reading<Chip> {
  const full = single(chips.filter((chip) => !chip.partial).map((chip) => chip.name));
  const family = single(chips.filter((chip) => chip.partial).map((chip) => chip.name));
  if (full === "conflict" || family === "conflict") return "conflict";
  if (full) return !family || full.startsWith(family) ? { name: full, partial: false } : "conflict";
  return family ? { name: family, partial: true } : undefined;
}

// ---------------------------------------------------------------- one written form, for the saved lists and the comparison

const sure = <T,>(reading: Reading<T>): T | null => (reading === undefined || reading === "conflict" ? null : reading);

/** "10.9-inch", "10.9 инч", "10.9" → `10.9"`. Null when the text has no size or several. */
export function screenSize(text: string): string | null {
  return sure(readScreen(flat(text.slice(0, MAX_FIELD)), 1));
}

/** "8GB", "8ГБ" → "8 GB"; "1TB", "1024GB" → "1 TB". Null when the text has no size or several. */
export function memorySize(text: string): string | null {
  const { ram, storage, lone } = readMemory(flat(text.slice(0, MAX_FIELD)));
  const size = sure(single([ram, storage, lone].filter((value) => value !== undefined)));
  return typeof size === "number" ? memoryText(size) : null;
}

/**
 * The chip without the maker's words: "Apple M3 chip" → "M3", "AMD Ryzen 7-8840HS" → "Ryzen 7 8840HS".
 * Two chips by region keep both: "Snapdragon 8 Elite Gen 5 (US/CN) / Exynos 2600 (ROW)".
 */
export function chipName(text: string): string | null {
  return sure(readChip(flat(text.slice(0, MAX_FIELD)), true))?.name ?? null;
}

// ---------------------------------------------------------------- title

/** Things sold next to devices that accessories.ts does not know. Their titles name the device they are for. */
const NOT_A_DEVICE = /\b(?:mouse|mice|backpack|briefcase|power\s?bank|headsets?|headphones?|earphones?|bracket|battery|motherboard|fans?|cooling\s?pad|cooler)\b|хулгана|үүргэвч|чихэвч|тавиур|батарей|суурь|дэлгэц\sсолих|\bfor\s(?:the\s)?(?:apple|ipad|iphone|macbook|samsung|galaxy|xiaomi|redmi|huawei|lenovo|[ma]\d{1,2}\b)/;
/** A title that ends in a part sells the part: "MacBook Air 13 M1 дэлгэц". "15.6 инч дэлгэц" is the laptop's own. */
const ENDS_IN_PART = /(?<!(?:"|inch|инч|hd|xga|led|ips|retina)\s?)(?:дэлгэц|дисплей|lcd|тачскрин|хавтан)$/;
/** The state of a used device. Such a title does not sell a battery. */
const BATTERY_STATE = /(?:battery|батарей)[\s:-]{0,3}[5-9]\d\s?%|[5-9]\d\s?%\s?(?:battery|батарей)/g;
/** They sell only accessories: a Casetify listing called `Macbook Air 13.6" M2(2022)` is a case or a screen film. */
const ACCESSORY_BRAND = /\b(?:casetify|spigen|belkin|coteci|anank|hoco|acefast|baseus|ugreen|uag|esr)\b/i;
/** An inch size or a bare "i5" counts only in the title of something with a screen or a processor. */
const DEVICE = /\b(?:ipad|iphone|macbook|imac|galaxy|redmi|poco|tab|tablet|pad|matepad|phone|smartphone|laptop|notebook|computer|pc|monitor|tv|display|[a-z]{0,3}hd|w[uq]?xga|[a-z]{0,2}oled|lcd|ips|retina|ideapad|thinkpad|thinkbook|chromebook|vivobook|zenbook|matebook|yoga|legion|loq|surface|intel|core|ryzen)\b|таблет|утас|ноутбук|зөөврийн|монитор|телевиз|зурагт|дэлгэц|компьютер/;

/** Apple's M chips came in 2020, and never in a 12-inch MacBook. Intel's m3 and m5 did. */
const INTEL_MACBOOK = /\bmacbook\b.{0,80}(?<![\d.,/])(?:12(?![\d/+]|[.,]\d|\s?[gt]b)|201\d(?!\d))/;

type Readings = { screen: Reading<string>; chip: Reading<Chip> } & Memory;

function readTitle(text: string): Readings {
  const memory = readMemory(text);
  const chip = readChip(text, false);
  const device = DEVICE.test(text) || memory.ram !== undefined || (typeof chip === "object" && !chip.partial);
  return { ...memory, screen: device ? readTitleScreen(text) : undefined, chip: device ? chip : undefined };
}

// ---------------------------------------------------------------- the shop's data

type Label = "screen" | "ram" | "storage" | "memory" | "chip";

/** Property keys of the Cody shops, lower case and trimmed. `size` is the body, `cpu` is often only a core count. */
const FIELD_LABELS: Record<string, Label> = {
  display: "screen",
  screen_size: "screen",
  "screen size": "screen",
  "дэлгэц": "screen",
  "дэлгэц / display": "screen",
  "дэлгэцний хэмжээ / screen size": "screen",
  ram: "ram",
  "санах ойшил": "ram",
  storage: "storage",
  storege: "storage",
  internal_storage: "storage",
  memory_internal: "storage",
  hard: "storage",
  hdd: "storage",
  ssd: "storage",
  "ssd m.2": "storage",
  hardssd: "storage",
  "багтаамж / storage": "storage",
  chipset: "chip",
  processor: "chip",
  processor_model: "chip",
  cpu: "chip",
  "cpu model": "chip",
  "процессор / cpu": "chip",
  "цөм / cpu": "chip",
};

/** Labels inside a description, the longest first. "Memory" is RAM in a laptop and storage in a phone. */
const TEXT_LABELS: [Label, string][] = [
  ["screen", "дэлгэц(?:ийн|ний)\\s(?:хэмжээ|диагональ)|дэлгэц|display\\s(?:size|diagonal|type)|display|screen\\s(?:size|diagonal)|screen"],
  ["storage", "дотоод\\sсанах\\sой|хадгалах\\sтөхөөрөмж|багтаамж|(?:total\\s|internal\\s|memory\\s){0,2}storage(?:\\s(?:capacity|size))?|capacity|internal?|hard\\s(?:drive|disk)|ssd|hdd"],
  ["ram", "ram(?:\\smemory)?(?:\\sinstalled\\ssize)?|рам"],
  ["memory", "санах\\sой|(?:internal\\s|system\\s)?memory"],
  ["chip", "processor(?:\\s(?:model|family|name))?|chipset|chip|cpu(?:\\smodel)?|процессор|чипсет|чип"],
];
const TEXT_LABEL = new RegExp(`(?<![a-zа-яөүё0-9])(?:${TEXT_LABELS.map(([, body]) => `(${body})`).join("|")})(?![a-zа-яөүё])`, "g");
const CHIP_MAKER = /^(?:intel|amd|apple|qualcomm|mediatek|samsung|exynos|snapdragon|core|ryzen|dimensity|helio|kirin|unisoc|[am]\d)/;

/** What another product needs, not what this one has. */
const REQUIREMENTS = /(?:system|minimum)\s{1,3}requirements|системийн\s{1,3}шаардлага/;

const ENTITIES: Record<string, string> = { nbsp: " ", "#160": " ", amp: "&", quot: '"', "#34": '"', "#39": "'", apos: "'", rdquo: "”", ldquo: "“", Prime: "″", "#8243": "″", "#8221": "”", ndash: "-", mdash: "-", reg: "", trade: "" };

/** Lines of plain text. Tags that end a block, and words glued together by removed tags ("128GBProcessor"), start a new line. */
function descriptionText(description: string) {
  const text = description
    .slice(0, MAX_DESCRIPTION)
    .replace(/<\/?(?:b|strong|span|em|i|u|a|font|sup|sub)(?:\s[^<>]{0,400})?>/gi, "")
    .replace(/<[^<>]{0,400}>/g, "\n")
    .replace(/&(#?[a-zA-Z0-9]{1,8});/g, (whole, name: string) => ENTITIES[name] ?? whole)
    .replace(/\r/g, "\n")
    .replace(/(\d\s?[GT][Bb])(?=[A-Z][a-z]|[A-Z]{3})/g, "$1\n")
    .replace(/([Ii]nch(?:es)?|["”])(?=[A-ZА-ЯӨҮ][a-zа-яөү])/g, "$1\n")
    .replace(/([a-zа-яөү0-9).,%])(?=(?:Processor|Storage|Memory|Display|Screen|RAM|Chipset|CPU)(?![a-z]))/g, "$1\n")
    .replace(/(Processor|Chipset|CPU)(?=[A-Z][a-z])/g, "$1: ");
  return plain(text);
}

/**
 * Labelled values: "RAM: 8GB", "Storage - 256GB", a label on its own line with the value on the next one, or a line
 * that starts with the label and the value ("Memory  16 GB"). A label word inside a sentence is not a label.
 */
function labelledValues(description: string): [Label, string][] {
  const text = descriptionText(description);
  if (REQUIREMENTS.test(text)) return [];
  const labels: { label: Label; start: number; valueStart: number }[] = [];
  for (const match of text.matchAll(TEXT_LABEL)) {
    const before = text.slice(Math.max(0, match.index - 6), match.index);
    const lineStart = match.index === 0 || /\n\s{0,5}$/.test(before);
    if (!lineStart && !/(?:[*•;|.,)·]\s{0,2}|-\s{1,2}|\s{2})$/.test(before)) continue;
    const end = match.index + match[0].length;
    const after = text.slice(end, end + 40);
    const label = TEXT_LABELS[match.slice(1).findIndex((group) => group !== undefined)][0];
    const separator = /^ {0,3}[:=-]\s{0,20}/.exec(after) ?? (lineStart ? /^ {0,3}\n\s{0,20}/.exec(after) : null);
    const space = /^ {0,3}/.exec(after)?.[0].length ?? 0;
    const direct = lineStart && (label === "chip" ? CHIP_MAKER.test(after.slice(space)) : /^\d/.test(after.slice(space)));
    if (!separator && !direct) continue;
    labels.push({ label, start: match.index, valueStart: end + (separator ? separator[0].length : space) });
  }
  return labels.map(({ label, valueStart }, index) => {
    const next = labels[index + 1]?.start ?? text.length;
    const value = text.slice(valueStart, Math.max(valueStart, Math.min(next, valueStart + MAX_VALUE)));
    return [label, value.split(/[\n;]/, 1)[0].replace(/ {2,}/g, " ").trim()];
  });
}

function shopValues(fields: Record<string, string> = {}, description = ""): [Label, string, number][] {
  const found: [Label, string, number][] = [];
  for (const [key, value] of Object.entries(fields).slice(0, MAX_FIELDS)) {
    const name = key.trim().toLowerCase();
    if (Object.hasOwn(FIELD_LABELS, name) && typeof value === "string") found.push([FIELD_LABELS[name], flat(value.slice(0, MAX_FIELD)), 1]);
  }
  for (const [label, value] of labelledValues(description)) found.push([label, value, 4]);
  return found;
}

/** Every labelled value of the shop together. Two different values for one spec mean that none is sure. */
function readShop(values: [Label, string, number][], titleStorage: Reading<number>, computer: boolean): Readings {
  const screens: Reading<string>[] = [];
  const rams: Reading<number>[] = [];
  const storages: Reading<number>[] = [];
  const chips: Reading<Chip>[] = [];
  const unknown: number[] = [];
  for (const [label, value, minScreen] of values) {
    if (label === "screen") screens.push(readScreen(value, minScreen));
    else if (label === "chip") chips.push(readChip(value, true));
    else {
      const memory = readMemory(value, label === "memory" ? "any" : label, computer);
      rams.push(memory.ram);
      storages.push(memory.storage);
      if (memory.lone) unknown.push(memory.lone);
    }
  }
  const join = <T,>(readings: Reading<T>[]) => single(readings.filter((reading) => reading !== undefined));
  const storage = join(storages);
  const known = typeof titleStorage === "number" ? titleStorage : storage;
  // "Memory: 16GB" is RAM only next to a bigger storage.
  if (typeof known === "number") rams.push(...unknown.filter((size) => fits(size, known, computer)));
  const sureChips = chips.filter((chip) => typeof chip === "object");
  return { screen: join(screens), ram: join(rams), storage, chip: chips.includes("conflict") ? "conflict" : joinChips(sureChips) };
}

// ---------------------------------------------------------------- one listing

/** The specs of one listing. A key is missing when no text gives exactly one reading. */
export function readSpecs({ title, url = "", fields, description }: SpecSource): Specs {
  const text = flat(title.slice(0, MAX_TITLE)).replace(BATTERY_STATE, ",");
  if (NOT_A_DEVICE.test(text) || ENDS_IN_PART.test(text) || isAccessory(title.slice(0, MAX_TITLE), url)) return {};
  if (ACCESSORY_BRAND.test(text) || ACCESSORY_BRAND.test(String(fields?.brand ?? "").slice(0, MAX_FIELD))) return {};
  const fromTitle = readTitle(text);
  const fromShop = readShop(shopValues(fields, description), fromTitle.storage, COMPUTER.test(text));
  const specs: Specs = {};

  // A title for several variants ("conflict") also closes the key for the shop's data.
  const pick = <T,>(key: SpecKey, own: Reading<T>, shop: Reading<T>, write: (value: T) => string) => {
    const reading = own === undefined ? shop : own;
    if (reading !== undefined && reading !== "conflict") specs[key] = { value: write(reading), from: own === undefined ? "shop" : "title" };
  };
  pick("screen", fromTitle.screen, fromShop.screen, String);
  pick("storage", fromTitle.storage, fromShop.storage, memoryText);
  pick("ram", fromTitle.ram, fromShop.ram, memoryText);
  // A title with only "i7" agrees with the shop's "Core i7-1255U", which says more.
  const own = fromTitle.chip;
  const shop = fromShop.chip;
  const fuller = typeof own === "object" && own.partial && typeof shop === "object" && !shop.partial && shop.name.startsWith(own.name);
  pick("chip", fuller ? undefined : own, shop, (chip) => chip.name);

  if (INTEL_MACBOOK.test(text) && /^M\d/.test(specs.chip?.value ?? "")) delete specs.chip;
  const storage = fromTitle.storage ?? fromShop.storage;
  const ram = fromTitle.ram ?? fromShop.ram;
  if (specs.ram && typeof storage === "number" && typeof ram === "number" && ram >= storage) delete specs.ram;
  return specs;
}
