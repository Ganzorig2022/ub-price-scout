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
//
// Count first: every size in the text must be explained by one allowed form, or the text gives no RAM and no storage.
// An unknown word beside the sizes does not matter. What a size means is decided by its amount; a label can only refuse.

const TB = 1024;
const RAM_GB = new Set([2, 3, 4, 6, 8, 12, 16, 18, 20, 24, 32, 36, 40, 48, 64, 96]);
const STORAGE_GB = new Set([16, 32, 64, 120, 128, 240, 250, 256, 480, 500, 512, 750, 960, TB, 2 * TB, 4 * TB, 8 * TB]);

const LETTER = "[a-zа-яөүё]";
/** "256gb", "256 гигабайт", "256g" or only "256". Not "10gb/s". "1,5tb" and "1,024gb" stay one number, which no product has. */
const NUMBER = `\\d{1,5}(?:[.,]\\d{1,3})?(?:\\s?(?:(?:[gг][bбв]|[tт][bб])(?!ps|it|e\\b|/s(?:ec)?(?!${LETTER}))|гиг[а-я]{0,6}|gig[a-z]{0,6}|тераб[а-я]{0,4})|[gt](?!${LETTER}|\\d)|(?![.,]?\\d|${LETTER}))`;
/** Numbers joined by "/" or "+": "12/256gb". Not "iphone 16+ 256gb", where the plus is part of the name. */
const RUN = new RegExp(`(?<!\\d)${NUMBER}(?:(?:\\s?/\\s?|\\+|\\s\\+\\s)${NUMBER}){0,5}`, "g");
const PART = /(\d{1,5}(?:[.,]\d{1,3})?)\s?([a-zа-я]{0,10})/g;

const RAM_WORD = `(?:ram|рам|(?:lp)?ddr\\dx?|(?:so-?)?dimm)(?!${LETTER})`;
const STORAGE_WORD = `(?:ssd|hdd|hard|хард|rom|emmc|ufs|nvme|storage)(?!${LETTER})`;
const SAYS_RAM = new RegExp(`(?<!${LETTER})(?:${RAM_WORD}|mhz|vram)`);
const SAYS_STORAGE = new RegExp(`(?<!${LETTER})${STORAGE_WORD}`);
const LABEL_BEFORE = new RegExp(`(?<!${LETTER})(?:(${RAM_WORD})|${STORAGE_WORD})[\\s:=-]{0,3}$`);
const LABEL_AFTER = new RegExp(`^[\\s(-]{0,3}(?:(${RAM_WORD})|${STORAGE_WORD})`);

/** What the product could have, another size to choose, or a memory card: not one sure size. "Max" is fine only in a product or chip name. */
const OPTION = /up\s?to|хүртэл|өргөт|сонг|option|upgrad|expand|support|virtual|виртуал|external|гадаад|extra|нэм[эжс]|болго|дэмж|хувилбар|эхэл|эхлэ|available|эсвэл|буюу|\sor\s|->|→|(?<!(?:pro\+?|xs|m\d|pad|mi)[\s/-]{0,2})max/;
/** "128-256GB", "128, 256GB": the first number has no unit, but it is another size to choose. */
const VARIANTS = /(?<![a-zа-яөүё\d.,-])(?:(?:32|64|128|256|512)(?:[\s,|&(-]{1,3}|\s(?:ба|болон|and|to)\s)\d{1,4}|1\s?[-,&]\s?2)\s?[gt]b/;
const CARD = /micro\s?sd|sd[hx]c|\b(?:sd|tf)\b|memory\s?card|карт|flash|флаш|cloud|onedrive|google\s(?:one|drive)|optane|usb\s?[\d.]{0,3}\s\d{1,4}\s?[gt]b/;
/** "2x512gb", "512gb ssd x2", "8gb 2ш", "2 ssd". Not "128gb x 3 төлөлт", which is three payments. */
const TIMES = new RegExp(`(?<![a-z\\d.,])\\d\\s?[x*×х]\\s?\\d{1,4}\\s?(?:[gt]b?|ssd|hdd|ram)|[gt]b(?:\\s(?:${RAM_WORD}|${STORAGE_WORD})[\\d-]{0,5}){0,2}\\s?\\(?[x*×х]\\s?\\d(?!\\d|\\s?(?:төлөлт|сар))|[gt]b\\s?\\(?\\d\\s?[x*×х]|\\d\\s?(?:pcs|ш|ширхэг)(?!${LETTER})|\\b2\\s(?:ssd|hdd)|(?:dual|two|хос|хоёр)\\s(?:\\d|ssd|hdd|drive|storage)|\\braid\\b`);
const DRIVES = [/\bssd\b|nvme/, /\bhdd\b|\bhard\b|хард/, /emmc/];
/** "iPhone 15 + Samsung T7 1TB": a size after another thing in the box is not the product's. */
const BUNDLE = /\s\+\s?(?!cellular|lte|wifi|gps|ssd|hdd|ram|rom)[a-zа-яөүё].{0,200}\d\s?[gt]b/;

const COMPUTER = /\b(?:laptop|notebook|macbook|i?mac|thinkpad|thinkbook|ideapad|chromebook|vivobook|zenbook|matebook|elitebook|probook|galaxy\sbook|yoga|legion|loq|victus|omen|pavilion|latitude|inspiron|precision|xps|aspire|nitro|predator|rog|tuf|dell|hp|asus|acer|msi|pc|intel|celeron|ryzen|core\s(?:i\d|ultra)|i[3579]|rtx|gtx|geforce)\b|ноутбук|зөөврийн|компьютер/;
/** Graphics with their own memory. "Radeon 780M" has none. */
const GRAPHICS = `(?:rtx|gtx|geforce|nvidia|quadro|radeon(?!\\s[678]\\d0m)|(?:gt|rx|mx)\\s?\\d{3}|arc(?!${LETTER})|vga|gpu|vram|gddr|graphic|график|видео|дискрет|dedicated|(?:1[06]|[2-5]0)[5-9]0(?!\\d))`;
const GRAPHICS_BEFORE = new RegExp(`(?<![a-zа-яөүё\\d])${GRAPHICS}`);
const GRAPHICS_AFTER = new RegExp(`^[\\s,(/|]{0,3}${GRAPHICS}`);
/** "8-core GPU", "8C GPU": in a MacBook with an M chip this is a part of the chip, with no memory of its own. In any other machine it can be a card. */
const GPU_CORES = /\d(?:[\s-]?core|c)\sgpu(?![a-z])/g;
const MACBOOK_TITLE = /^(?:(?:apple|new|шинэ|ноутбук|notebook|laptop)\s){0,2}macbook\s/;
/** An Intel MacBook, which can have a graphics card: "intel", "i9", or a year before the M chips. */
const INTEL_ERA = /\b(?:intel|i[3579]|201\d)\b/;
/** "RTX 5050 8GB": surely the memory of the card. */
const CARD_MEMORY = /\b(?:rtx|gtx|rx|mx)\s?\d{3,4}(?:\s?(?:ti|super|xt|laptop|gpu)){0,2}\s\d{1,2}gb/g;

type Size = { gb: number; start: number; end: number };
type MemoryLabel = "title" | "ram" | "storage" | "memory";
type Memory = { ram: Reading<number>; storage: Reading<number>; /** Sizes that the text does not explain. */ open: number[] };

function fits(ram: number, storage: number, computer: boolean) {
  const ratio = storage / ram;
  if (!RAM_GB.has(ram) || !STORAGE_GB.has(storage) || ratio < 8) return false;
  // 16/128, 32/256 and 64/512 are two variants of a phone or tablet, and 4GB with 1TB is a memory card.
  return computer ? ram <= 64 && ratio <= 512 : ram <= 24 && ratio <= 128 && (ram < 16 || ratio > 8);
}

/** The word before "12/256" or "8 RAM" ends the model name: "A15", "Note 13 Pro 5G". After "Redmi" or "Gen" the number can be the name itself. */
const NAME_ENDS = /(?:^|ram|рам|(?:^|[\s(])(?!(?:19|20)\d\d\b|[345]g\b)[a-zа-я-]{0,12}\d[a-z\d.+-]{0,12}(?:\s(?:pro\+?|ultra|plus|max|fe|lite|[45]g|lte|wifi)){0,3})[\s,/|(:-]{0,3}$/;

function isModelNumber(number: number, next: number, before: string) {
  if (number > 24 || /\d\s?[gt]b/.test(before)) return false;
  if (/\biphone\s$/.test(before)) return true;
  if (!/\b(?:iphone|ipad|macbook)\b/.test(before) && NAME_ENDS.test(before.slice(-60))) return false;
  return !next || fits(number, next, false);
}

function findSizes(text: string): Size[] {
  return [...text.matchAll(RUN)].flatMap((run) => {
    const before = text.slice(0, run.index);
    const parts = [...run[0].matchAll(PART)].map((part) => {
      const number = Number(part[1].replace(",", ".")) * (/^[tт]/.test(part[2]) ? TB : 1);
      const start = run.index + part.index;
      // 1000 GB is written for 1 TB.
      return { gb: number % 1000 ? number : number * 1.024, unit: part[2], start, end: start + part[0].trimEnd().length };
    });
    // A bare "5g" is the network.
    const known = parts.filter(({ gb, unit }) => (unit ? unit !== "g" || gb >= 8 : RAM_GB.has(gb) || STORAGE_GB.has(gb)));
    if (!parts.some(({ unit }) => unit)) {
      const after = text.slice(run.index + run[0].length);
      const labels = [LABEL_BEFORE.exec(before.slice(-20)), LABEL_AFTER.exec(after)];
      const beside = !/^\s?(?:"|-?inch|инч)/.test(after) && labels.some((label) => label && known.every(({ gb }) => (label[1] ? gb <= 64 : gb >= 32)));
      const joined = known.length > 1 && (run[0].includes("+") || known[known.length - 1].gb >= 32);
      if (!joined && (!beside || known.length < parts.length)) return [];
    }
    return known.filter(({ gb, unit }, index) => {
      if (unit) return true;
      // "128GB/12 сар"
      if (index) return gb > 24 || known[index - 1].gb < 32;
      return !/[a-zа-яөүё]$/.test(before) && !isModelNumber(gb, known[1]?.gb, before);
    });
  });
}

/** A total with its parts in brackets is one size: "24gb (1x16gb + 1x8gb)". A phone's "8GB (4GB+4GB)" counts memory that it borrows. */
function joinParts(text: string, computer: boolean) {
  return text.replace(/(\d{1,4})\s?([gt])b((?:(?!\d\s?[gt]b)[^()]){0,20})\(([^()]{3,80})\)/g, (whole, total: string, unit: string, words: string, inside: string) => {
    if (!/[x*×х]\s?\d/.test(inside) && !(computer && inside.includes("+"))) return whole;
    const parts = inside.split("+").map((part) => /^\s?(?:(\d)\s?[x*×х]\s?)?(\d{1,4})\s?([gt])b(?:\s?[x*×х]\s?(\d))?(?:\s(?:soldered|onboard|so-?dimm|(?:lp)?ddr[a-z\d-]{1,8})){0,3}\s?$/.exec(part));
    const sum = parts.reduce((all, part) => all + (part ? Number(part[1] ?? 1) * Number(part[2]) * Number(part[4] ?? 1) * (part[3] === "t" ? TB : 1) : NaN), 0);
    return sum === Number(total) * (unit === "t" ? TB : 1) ? `${total}${unit}b${words}` : whole;
  });
}

/** Two sizes: the small one is RAM and the big one storage, unless a label says something else. */
function readPair(text: string, [first, second]: Size[], computer: boolean) {
  const [small, big] = first.gb < second.gb ? [first, second] : [second, first];
  if (!fits(small.gb, big.gb, computer)) return undefined;
  const isRam = (label: RegExpExecArray | null) => label && Boolean(label[1]);
  const before = isRam(LABEL_BEFORE.exec(text.slice(0, first.start)));
  const between = isRam(LABEL_AFTER.exec(text.slice(first.end, second.start)));
  const after = isRam(LABEL_AFTER.exec(text.slice(second.end)));
  const ramFirst = first === small;
  if (before === !ramFirst || after === ramFirst) return undefined;
  // "16GB SSD 1TB HDD", and "64GB SSD 1TB" can be two drives.
  if (between === !ramFirst && before === null && (after !== null || small.gb > 24)) return undefined;
  const named = ramFirst ? before || between : between === true || after;
  return { ram: small.gb, storage: big.gb, named: Boolean(named) };
}

/** `label` is where the text stands: a title, or the value of a shop's label. */
function readMemory(input: string, label: MemoryLabel, computer: boolean): Memory {
  const text = joinParts(input, computer);
  const sizes = findSizes(text);
  const nothing: Memory = { ram: undefined, storage: undefined, open: [] };
  const closed: Memory = { ram: label === "storage" ? undefined : "conflict", storage: label === "ram" ? undefined : "conflict", open: [] };
  if (!sizes.length) return nothing;
  if ([OPTION, VARIANTS, CARD, TIMES, BUNDLE].some((pattern) => pattern.test(text)) || DRIVES.filter((drive) => drive.test(text)).length > 1) return closed;

  const ownGpu = MACBOOK_TITLE.test(text) && !INTEL_ERA.test(text) && appleChips({ text, labelled: false }).length > 0;
  // Spaces in its place, so that every size keeps its position.
  const cards = ownGpu ? text.replace(GPU_CORES, (whole) => " ".repeat(whole.length)) : text;
  const graphics = sizes.some(({ gb, start, end }) => gb < 64 && (GRAPHICS_BEFORE.test(cards.slice(0, start)) || GRAPHICS_AFTER.test(cards.slice(end, end + 24))));
  const pair = sizes.length === 2 && !graphics ? readPair(text, sizes, computer) : undefined;
  const [{ gb }] = sizes;
  // In a computer 64 GB can be RAM, and a Mac with a Max chip never had less than 512 GB of storage.
  const isStorage = STORAGE_GB.has(gb) && gb >= (!computer ? 64 : /(?:\b|m\d)(?:max|ultra)\b/.test(text) ? 512 : 120) && !SAYS_RAM.test(text);

  if (label === "title") {
    if (pair) return { ram: pair.ram, storage: pair.storage, open: [] };
    if (sizes.length === 1 && isStorage && text === input) return { ...nothing, storage: gb };
    return { ...nothing, open: findSizes(text.replace(CARD_MEMORY, "")).map((size) => size.gb) };
  }
  if (pair?.named && label !== "ram") return { ram: pair.ram, storage: pair.storage, open: [] };
  if (sizes.length > 1 || graphics) return closed;
  if (label === "memory") return isStorage ? { ...nothing, storage: gb } : { ...nothing, open: [gb] };
  const possible = label === "ram" ? RAM_GB.has(gb) && (gb <= 24 || computer || SAYS_RAM.test(text)) && !SAYS_STORAGE.test(text) : STORAGE_GB.has(gb) && gb >= (computer ? 64 : 16) && !SAYS_RAM.test(text);
  // An impossible size can mean that the shop swapped its two fields.
  return possible ? { ...nothing, [label]: gb } : { ram: "conflict", storage: "conflict", open: [] };
}

function memoryText(gb: number) {
  return gb >= TB ? `${gb / TB} TB` : `${gb} GB`;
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
  const { ram, storage, open } = readMemory(flat(text.slice(0, MAX_FIELD)), "memory", false);
  const size = typeof storage === "number" ? storage : open[0];
  return ram === undefined && (RAM_GB.has(size) || STORAGE_GB.has(size)) ? memoryText(size) : null;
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
  const memory = readMemory(text, "title", COMPUTER.test(text));
  const chip = readChip(text, false);
  const device = DEVICE.test(text) || memory.ram !== undefined || memory.open.length > 1 || (typeof chip === "object" && !chip.partial);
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
/** A line that starts with another size still belongs to the label: "Storage: 128GB; 256GB". */
const NEXT_LINE = /[\n;](?!\s{0,5}[-•*]?\s?\d{1,4}\s?[gt]b)/;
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
    return [label, value.split(label === "screen" || label === "chip" ? /[\n;]/ : NEXT_LINE, 1)[0].replace(/ {2,}/g, " ").trim()];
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
      const memory = readMemory(value, label, computer);
      rams.push(memory.ram);
      storages.push(memory.storage);
      unknown.push(...memory.open);
    }
  }
  const join = <T,>(readings: Reading<T>[]) => single(readings.filter((reading) => reading !== undefined));
  // RAM as big as the storage: the shop swapped its two fields or wrote one number in both.
  if (Number(join(rams)) >= Number(join(storages))) for (const list of [rams, storages]) list.push("conflict");
  const storage = join(storages);
  const known = typeof titleStorage === "number" ? titleStorage : storage;
  // "Memory: 16GB" is RAM only next to a bigger storage.
  if (typeof known === "number") rams.push(...unknown.filter((size) => fits(size, known, computer)));
  const sureChips = chips.filter((chip) => typeof chip === "object");
  return { screen: join(screens), ram: join(rams), storage, chip: chips.includes("conflict") ? "conflict" : joinChips(sureChips), open: [] };
}

// ---------------------------------------------------------------- one listing

/** Sizes that the title alone does not explain must be the shop's RAM and storage, or the title sells something else. */
function explains(open: number[], { ram, storage }: Memory, computer: boolean) {
  const explained = (gb: number) => gb === ram || gb === storage || (ram === undefined && fits(gb, Number(storage), computer)) || (storage === undefined && fits(Number(ram), gb, computer));
  return new Set(open).size === open.length && open.every(explained);
}

/** The specs of one listing. A key is missing when no text gives exactly one reading. */
export function readSpecs({ title, url = "", fields, description }: SpecSource): Specs {
  const text = flat(title.slice(0, MAX_TITLE)).replace(BATTERY_STATE, ",");
  if (NOT_A_DEVICE.test(text) || ENDS_IN_PART.test(text) || isAccessory(title.slice(0, MAX_TITLE), url)) return {};
  if (ACCESSORY_BRAND.test(text) || ACCESSORY_BRAND.test(String(fields?.brand ?? "").slice(0, MAX_FIELD))) return {};
  const fromTitle = readTitle(text);
  const fromShop = readShop(shopValues(fields, description), fromTitle.storage, COMPUTER.test(text));
  if (!explains(fromTitle.open, fromShop, COMPUTER.test(text))) fromTitle.ram = fromTitle.storage = "conflict";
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
