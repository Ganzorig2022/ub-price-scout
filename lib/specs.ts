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

// A two-digit number and a dash before the size is a range ("14-16 inch"), which is not one size.
const INCHES = /(?<![a-zа-яөүё\d./])(?<!\d,)(?<!(?<![a-z\d])\d{2}(?:\.\d)?-)(\d{1,3})(?:\.(\d{1,2})|,(\d))?[\s-]{0,3}(?:"|inch|инч)/g;
/** Sizes Apple sells its tablets and laptops by; in those titles the number often has no unit. */
const APPLE_BARE_SIZE = /(?:\b(?:ipad|macbook)\s(?:air|pro)\s(11|13|14|15|16)|(?<![\d.,a-z/])(7\.9|8\.3|9\.7|10\.2|10\.5|10\.9|12\.9|13\.3|13\.6|14\.2|15\.3|16\.2))(?![\d.,/+-]|\s?(?:gb|tb|gen|th\b|core|[/+]))/g;

function inchText(size: number) {
  return `${size}"`;
}

/** `min` keeps drive bays (2.5") and camera sensors out of titles and descriptions; a watch screen in a shop's own field is smaller. */
function readScreen(text: string, min: number): Reading<string> {
  const sizes = [...text.matchAll(INCHES)].map((match) => Number(`${match[1]}.${match[2] ?? match[3] ?? 0}`)).filter((size) => size >= min && size <= 100);
  if (sizes.length) return single(sizes.map(inchText));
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
const KNOWN_GB = new Set([1, 2, 3, 4, 6, 8, 10, 12, 16, 18, 20, 24, 32, 36, 40, 48, 64, 96, 120, 128, 192, 240, 250, 256, 480, 500, 512, 960]);

/** One size or sizes joined by "/" or "+": "256gb", "12/256gb", "8gb + 256gb", "64/128/256gb". */
const SIZE_RUN = /(?<![a-zа-яөүё\d.])(?<!\d,)\d{1,4}(?:\s{0,3}[gt]b(?![a-zа-яөүё\d]|\/s)|(?![a-zа-яөүё\d]|[.,]\d))(?:\s{0,3}[/+]\s{0,3}\d{1,4}(?:\s{0,3}[gt]b(?![a-zа-яөүё\d]|\/s)|(?![a-zа-яөүё\d]|[.,]\d))){0,4}/g;
const SIZE = /(\d{1,4})\s{0,3}([gt]b)?/g;

/**
 * Memory of a graphics card: a card name, any letters glued to its number and up to three words before the size.
 * A comma ends it: in "RTX 4060, 16GB" the 16 GB is RAM.
 */
const GPU_MEMORY = /\b(?:rtx|gtx|gt|mx|rx|geforce|quadro|arc|radeon(?:\spro)?)\s?[a-z]?\d{3,4}[a-z]{0,6}(?:\s{1,2}(?!(?:ram|ssd|hdd|ddr|lpddr)(?![a-z]))[a-z]{1,10}(?:-q)?){0,3}[\s(/-]{0,3}\d{1,2}\s?gb(?:\sg\d)?\b(?!\s?(?:ram|ddr|lpddr))|\b\d{1,2}\s?gb\s?(?:gddr\d\w?|vram)\b/g;
/** Memory sticks, not a size: "(1x16GB + 1x8GB)", "2*8GB", "8GB x 2". Only a total beside them counts. */
const STICKS = /\b\d\s?[x*×х]\s?\d{1,3}\s?gb\b|\b\d{1,3}\s?gb\s?[x*×х]\s?\d\b/g;

/** "up to 1TB", "1TB хүртэл", "16GB болгох": what the product could have, not what it has. */
// "Max" alone is also a model name ("Pro Max"), so before a size it must follow a break or a memory word.
const OPTION_BEFORE = /(?:up\s?to|maximum|max\s?:|(?<=(?:^|[(,;:+-]|[gt]b\s?\/?|ram|ssd)\s{0,2})max|expandable|өргөтг[а-яөүё]{0,10}|upgrad[a-z]{1,8}|support[a-z]{0,3}|optional|micro\s?sd|sd\s?card|icloud)[\s:(-]{0,3}(?:(?:to|up|of)\s){0,2}$/;
// In the second group a number after the word means that it speaks of that next size: "128GB microSD 1TB".
const OPTION_AFTER = /^[\s(,-]{0,3}(?:(?:ssd|hdd|ram|ddr\d|аар|ээр|оор|өөр)\s)?(?:хүртэл|болгох|нэмэх|нэмж|өргөт|optional|maximum|cloud|icloud|(?:expandable|max|micro\s?sd|sd\s?card)(?![a-z])(?![\s:(-]{0,3}(?:(?:up\s?)?to\s)?\d))/;

const RAM_BEFORE = /(?<![a-zа-я])(?:ram|рам)\s?[:=-]?\s?$/;
/** "DDR5 64GB". Not when the DDR belongs to the size before it: "8GB DDR4 128GB". */
const DDR_BEFORE = /(?<![a-z])(?<![gt]b[\s,-]{0,3})(?:lp)?ddr[345]x?\s$/;
const RAM_AFTER = /^[\s(-]{0,3}(?:(?:of|soldered|onboard|unified)\s){0,2}(?:ram\b|(?:lp)?ddr|рам(?![а-я])|unified)/;
const STORAGE_BEFORE = /(?<![a-zа-я])(?:ssd|hdd|rom|emmc|nvme|storage)\s?[:=-]?\s?$/;
const STORAGE_AFTER = /^[\s(-]{0,3}(?:(?:pcie|of|internal|gen\s?\d|\d\.\d|x\d)\s){0,4}(?:ssd|hdd|rom|emmc|ufs|nvme|storage)\b/;

/** Names that take a model number or a version right after them: "Redmi 12/128" can be the Redmi 12. */
const TAKES_NUMBER = /^(?:iphone|ipad|galaxy|redmi|poco|pad|tab|note|book|air|mini|fold|flip|magic|magicpad|pixel|android|ios|ipados|windows|win|gen|series|ryzen|core|xiaomi|huawei|honor|samsung|apple|lenovo|oneplus|realme|oppo|vivo|nokia|tecno|infinix|sony|[a-zа-яөүё])$/;

type Role = "ram" | "storage" | "any";
type Memory = { ram: Reading<number>; storage: Reading<number>; /** A size below 64 GB with nothing that says what it is. */ lone?: number };

/** Whether `small` GB of RAM and `big` GB of storage are sold together. Without a label "32/128" and "64/128" are two variants. */
function fits(small: number, big: number, labelled: boolean) {
  if (labelled) return small <= 128 && big >= small * 2;
  const ratio = big / small;
  return small <= 64 && ratio >= 8 && ratio <= 512 && (small < 16 || ratio > 8);
}

/**
 * True when the unitless first number of "12/128" can be the model number: it stands right after a name that takes
 * one, or no other word before it has a number. "Redmi Note 13 Pro 12/256" is sure. An iPad's RAM is never written so.
 */
function maybeModel(first: number, before: string) {
  const ipad = /\bipad\b/.test(before);
  // Too big for a model number: "iPad 16/64GB" and "iPhone 32/128GB" list two variants.
  if (first > (ipad ? 12 : 24)) return false;
  const tokens = before.replace(INCHES, " ").match(/[a-zа-яөүё0-9.]{1,30}/g) ?? [];
  const last = tokens.at(-1);
  if (ipad || !last || TAKES_NUMBER.test(last)) return true;
  return !tokens.some((word) => /\d/.test(word) && !/^(?:(?:19|20)\d\d|[45]g|\d{1,4}[gt]b)$/.test(word));
}

/** `role` is what the label around the text says a size is; without one the sizes explain each other. */
function readMemory(input: string, role: Role = "any"): Memory {
  const text = input.replace(GPU_MEMORY, " ").replace(STICKS, "").replace(/\([\s+,]{0,10}\)/g, " ").replace(/ {2,}/g, " ");
  const ram = new Set<number>();
  const storage = new Set<number>();
  const loose = new Set<number>();
  let labelFirst: boolean | undefined;
  /** Three or more sizes are a list of variants. */
  let variants = false;
  /** Two equal modules ("8GB + 8GB"): neither one of them nor a guessed total is sure. */
  let modules = false;
  let previous: { size: number; end: number } | undefined;

  const add = (size: number, as: Role) => (as === "ram" ? ram : as === "storage" ? storage : loose).add(size);

  for (const run of text.matchAll(SIZE_RUN)) {
    const before = text.slice(0, run.index);
    const near = before.slice(-24);
    const after = text.slice(run.index + run[0].length, run.index + run[0].length + 40);
    const parts = [...run[0].matchAll(SIZE)].map(([, digits, unit]) => ({ number: Number(digits), unit }));
    if (!parts.some((part) => part.unit) && parts.length !== 2) continue;
    if (OPTION_BEFORE.test(near) || OPTION_AFTER.test(after)) continue;

    const toGb = (part: { number: number; unit?: string }) => {
      const terabytes = part.unit === "tb" || (!part.unit && part.number === 1 && parts.some((other) => other.unit === "tb"));
      if (terabytes) return part.number <= 24 ? part.number * 1024 : 0;
      // 1000 and 1024 GB are both written for 1 TB.
      if (part.number >= 1000) return part.number % 1000 === 0 ? part.number * 1.024 : part.number % 1024 === 0 ? part.number : 0;
      if (!part.unit && !RAM_GB.has(part.number) && !STORAGE_GB.has(part.number)) return 0;
      return KNOWN_GB.has(part.number) ? part.number : 0;
    };
    const sizes = parts.map(toGb);
    // Under a RAM or storage label the numbers are no model name.
    const firstIsModel = role === "any" && !parts[0].unit && parts.length > 1 && RAM_GB.has(parts[0].number) && maybeModel(parts[0].number, before);

    let end = run.index;
    [...run[0].matchAll(SIZE)].forEach((part, index) => {
      const size = sizes[index];
      if (size && previous?.size === size && size < 64 && text.slice(previous.end, run.index + part.index).includes("+")) modules = true;
      end = run.index + part.index + part[0].length;
      if (size) previous = { size, end };
    });
    // A trailing year joins a run ("/64GB/ 2022"), so only real sizes count.
    if (role === "any" && sizes.filter((size, index) => size && !(index === 0 && firstIsModel)).length > 2) {
      variants = true;
      continue;
    }

    // A RAM or storage label allows only the plain pair: a small RAM and a big storage.
    const pair = role === "any" || (sizes[0] <= 12 && sizes[1] >= 64);
    if (pair && parts.length === 2 && sizes[0] && sizes[1] && (parts[0].unit || RAM_GB.has(sizes[0])) && (parts[1].unit || STORAGE_GB.has(sizes[1])) && fits(sizes[0], sizes[1], false)) {
      if (!firstIsModel) ram.add(sizes[0]);
      storage.add(sizes[1]);
      continue;
    }
    if (!parts.some((part) => part.unit)) continue;

    // "RAM 8GB SSD 256GB" or "8GB RAM 256GB SSD": the first label decides on which side the labels stand.
    const labelBefore: Role = RAM_BEFORE.test(near) ? "ram" : STORAGE_BEFORE.test(near) ? "storage" : "any";
    const labelAfter: Role = RAM_AFTER.test(after) ? "ram" : STORAGE_AFTER.test(after) ? "storage" : "any";
    labelFirst ??= labelBefore !== "any" ? true : labelAfter !== "any" ? false : undefined;
    const ddr = labelAfter === "any" && DDR_BEFORE.test(near) && sizes.every((size) => size <= 192);
    const label = ddr ? "ram" : labelFirst && labelBefore !== "any" ? labelBefore : labelAfter;
    sizes.forEach((size, index) => {
      if (!size || (index === 0 && firstIsModel)) return;
      add(size, parts.length === 1 ? label : "any");
    });
  }

  for (const size of storage) if (size < 16) storage.delete(size);
  for (const size of ram) if (size > 256) ram.delete(size);

  let lone: number | undefined;
  if (role !== "any") {
    // The label says what an unnamed size is; two different ones are a conflict.
    for (const size of loose) add(size, role);
  } else if (loose.size > 2) {
    variants = true;
  } else if (!variants) {
    for (const size of [...loose].sort((a, b) => a - b)) {
      if (storage.has(size)) continue;
      const top = Math.max(size, ...storage, ...loose);
      if (size < top && fits(size, top, storage.has(top))) ram.add(size);
      else if (size >= 64) storage.add(size);
      else if (ram.size) (fits(Math.max(...ram), size, false) ? storage : ram).add(size);
      // Two sizes that do not go together are two variants.
      else if (size < top) storage.add(size).add(top);
      else lone = size;
    }
  }
  return { ram: modules ? "conflict" : single(ram), storage: variants ? "conflict" : single(storage), lone };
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

/** " - US/CN", "(3 nm) - ROW", "(ROW)" right after a chip name. A "/" with an unknown name after it makes it no region. */
const REGION_NAME = "(?:us|usa|cn|china|row|eu|europe|global|int|intl|international|kr|korea|hk|jp|japan|ca|canada|latam|india)";
const REGION = new RegExp(`^\\s{0,2}(?:\\(\\d{1,2}\\s?nm\\)\\s{0,2})?[-(]\\s{0,2}(${REGION_NAME}(?:\\/${REGION_NAME}){0,4})(?![a-z]|\\s?\\/(?!\\s?(?:exynos|snapdragon|dimensity|qualcomm|samsung|mediatek)))`);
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
const NOT_A_DEVICE = /\b(?:mouse|mice|backpack|briefcase|power\s?bank|headsets?|headphones?|earphones?|bracket|battery|cooling\s?pad|cooler)\b|хулгана|үүргэвч|чихэвч|тавиур|батарей|суурь|дэлгэц\sсолих|\bfor\s(?:the\s)?(?:apple|ipad|iphone|macbook|samsung|galaxy|xiaomi|redmi|huawei|lenovo|[ma]\d{1,2}\b)/;
/** They sell only accessories: a Casetify listing called `Macbook Air 13.6" M2(2022)` is a case or a screen film. */
const ACCESSORY_BRAND = /\b(?:casetify|spigen|belkin|coteci|anank|hoco|acefast|baseus|ugreen|uag|esr)\b/i;
/** An inch size or a bare "i5" counts only in the title of something with a screen or a processor. */
const DEVICE = /\b(?:ipad|iphone|macbook|imac|galaxy|redmi|poco|tab|tablet|pad|matepad|phone|smartphone|laptop|notebook|computer|pc|monitor|tv|display|[a-z]{0,3}hd|w[uq]?xga|[a-z]{0,2}oled|lcd|ips|retina|ideapad|thinkpad|thinkbook|chromebook|vivobook|zenbook|matebook|yoga|legion|loq|surface|intel|core|ryzen)\b|таблет|утас|ноутбук|зөөврийн|монитор|телевиз|зурагт|дэлгэц|компьютер/;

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
  ["storage", "дотоод\\sсанах\\sой|хадгалах\\sтөхөөрөмж|багтаамж|(?:total\\s|internal\\s|memory\\s){0,2}storage(?:\\s(?:capacity|size))?|capacity|internal?|hard\\s(?:drive|disk)|ssd"],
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
function readShop(values: [Label, string, number][], titleStorage: Reading<number>): Readings {
  const screens: Reading<string>[] = [];
  const rams: Reading<number>[] = [];
  const storages: Reading<number>[] = [];
  const chips: Reading<Chip>[] = [];
  const unknown: number[] = [];
  for (const [label, value, minScreen] of values) {
    if (label === "screen") screens.push(readScreen(value, minScreen));
    else if (label === "chip") chips.push(readChip(value, true));
    else {
      const memory = readMemory(value, label === "memory" ? "any" : label);
      rams.push(memory.ram);
      storages.push(memory.storage);
      if (memory.lone) unknown.push(memory.lone);
    }
  }
  const join = <T,>(readings: Reading<T>[]) => single(readings.filter((reading) => reading !== undefined));
  const storage = join(storages);
  const known = typeof titleStorage === "number" ? titleStorage : storage;
  // "Memory: 16GB" is RAM only next to a bigger storage.
  if (typeof known === "number") rams.push(...unknown.filter((size) => size < known && fits(size, known, true)));
  const sureChips = chips.filter((chip) => typeof chip === "object");
  return { screen: join(screens), ram: join(rams), storage, chip: chips.includes("conflict") ? "conflict" : joinChips(sureChips) };
}

// ---------------------------------------------------------------- one listing

/** The specs of one listing. A key is missing when no text gives exactly one reading. */
export function readSpecs({ title, url = "", fields, description }: SpecSource): Specs {
  const text = flat(title.slice(0, MAX_TITLE));
  if (NOT_A_DEVICE.test(text) || isAccessory(title.slice(0, MAX_TITLE), url)) return {};
  if (ACCESSORY_BRAND.test(text) || ACCESSORY_BRAND.test(String(fields?.brand ?? "").slice(0, MAX_FIELD))) return {};
  const fromTitle = readTitle(text);
  const fromShop = readShop(shopValues(fields, description), fromTitle.storage);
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

  const storage = fromTitle.storage ?? fromShop.storage;
  const ram = fromTitle.ram ?? fromShop.ram;
  if (specs.ram && typeof storage === "number" && typeof ram === "number" && ram >= storage) delete specs.ram;
  return specs;
}
