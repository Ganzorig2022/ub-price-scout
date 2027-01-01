import type { MemoryRange, SpecList, SpecModel, SpecSource } from "./types.ts";

/**
 * All iPads from 2010 to 2026: 36 generations, and 46 entries because a generation sold in two sizes has two.
 * Specs: Wikipedia, "List of iPad models" (https://en.wikipedia.org/wiki/List_of_iPad_models), read 2027-01-01.
 */
type Family = "base" | "air" | "pro" | "mini";

type IpadModel = SpecModel &
  Required<Pick<SpecModel, "screen" | "marketed" | "chips" | "ram" | "storage" | "storageSizes">> & {
    family: Family;
    /** The same for the two sizes of one generation. */
    generation: string;
    /** The number in "5th gen". Apple numbers the two sizes of a Pro apart. Left out where sellers do not agree on the number. */
    number?: number;
    year: number;
  };

type RamByStorage = NonNullable<SpecModel["ramByStorage"]>;

const only = (size: string): MemoryRange => ({ min: size, max: size });
const range = (min: string, max: string): MemoryRange => ({ min, max });
const inches = (size: number) => `${size}"`;
const checked = (url: string): SpecSource => ({ url, checkedAt: "2027-01-01" });

/** M1 and M2 start at 128 GB, M4 and M5 at 256 GB. */
const ramRules = (small: string[], low: string, url: string): RamByStorage => ({
  rules: [{ storage: small, ram: low }, { storage: ["1 TB", "2 TB"], ram: "16 GB" }],
  source: checked(url),
});
const RAM_M5_11 = ramRules(["256 GB", "512 GB"], "12 GB", "https://support.apple.com/en-us/125406");
const RAM_M5_13 = ramRules(["256 GB", "512 GB"], "12 GB", "https://support.apple.com/en-us/125407");
const RAM_M4_11 = ramRules(["256 GB", "512 GB"], "8 GB", "https://support.apple.com/en-us/119892");
const RAM_M4_13 = ramRules(["256 GB", "512 GB"], "8 GB", "https://support.apple.com/en-us/119891");
const RAM_M2_11 = ramRules(["128 GB", "256 GB", "512 GB"], "8 GB", "https://support.apple.com/en-us/111842");
const RAM_M2_12 = ramRules(["128 GB", "256 GB", "512 GB"], "8 GB", "https://support.apple.com/en-us/111841");
const RAM_M1_11 = ramRules(["128 GB", "256 GB", "512 GB"], "8 GB", "https://support.apple.com/en-us/111897");
const RAM_M1_12 = ramRules(["128 GB", "256 GB", "512 GB"], "8 GB", "https://support.apple.com/en-us/111896");
const RAM_2018: RamByStorage = {
  rules: [{ storage: ["64 GB", "256 GB", "512 GB"], ram: "4 GB" }, { storage: ["1 TB"], ram: "6 GB" }],
  source: checked("https://en.wikipedia.org/wiki/List_of_iPad_models"),
};

type Row = { year: number; chip: string; ram: MemoryRange; storage: readonly string[] };
type Size = { id: string; name: string; screen: number; marketed?: number; number?: number; ramByStorage?: RamByStorage };

/** One generation: what its sizes share, then one entry per size. */
function generation(family: Family, key: string, row: Row, sizes: Size[]): IpadModel[] {
  return sizes.map(({ id, name, screen, marketed = screen, number, ramByStorage }) => ({
    id,
    name,
    family,
    generation: key,
    ...(number ? { number } : {}),
    year: row.year,
    screen: inches(screen),
    marketed: inches(marketed),
    chips: [{ value: row.chip }],
    ram: row.ram,
    ...(ramByStorage ? { ramByStorage } : {}),
    storage: range(row.storage[0], row.storage[row.storage.length - 1]),
    storageSizes: row.storage,
  }));
}

/** A generation with one size: its key is the id. */
function single(family: Family, id: string, name: string, number: number | undefined, screen: number, row: Row, marketed = screen) {
  return generation(family, id, row, [{ id, name, screen, marketed, number }]);
}

/** The storage sizes a model was sold with (same Wikipedia page). */
const GB_16_64 = ["16 GB", "32 GB", "64 GB"];
const GB_16_128 = ["16 GB", "32 GB", "64 GB", "128 GB"];
const GB_32_128 = ["32 GB", "128 GB"];
const GB_32_256 = ["32 GB", "128 GB", "256 GB"];
const GB_64_256 = ["64 GB", "256 GB"];
const GB_64_512 = ["64 GB", "256 GB", "512 GB"];
const GB_128_512 = ["128 GB", "256 GB", "512 GB"];
const TO_1TB_FROM_64 = [...GB_64_512, "1 TB"];
const TO_1TB_FROM_128 = [...GB_128_512, "1 TB"];
const TO_2TB_FROM_128 = [...TO_1TB_FROM_128, "2 TB"];
const TO_2TB_FROM_256 = ["256 GB", "512 GB", "1 TB", "2 TB"];

const MODELS: readonly IpadModel[] = [
  ...single("base", "ipad-a16", "iPad A16 (11th gen)", 11, 10.9, { year: 2025, chip: "A16", ram: only("6 GB"), storage: GB_128_512 }, 11),
  ...single("base", "ipad-10", "iPad (10th gen)", 10, 10.9, { year: 2022, chip: "A14", ram: only("4 GB"), storage: GB_64_256 }),
  ...single("base", "ipad-9", "iPad (9th gen)", 9, 10.2, { year: 2021, chip: "A13", ram: only("3 GB"), storage: GB_64_256 }),
  ...single("base", "ipad-8", "iPad (8th gen)", 8, 10.2, { year: 2020, chip: "A12", ram: only("3 GB"), storage: GB_32_128 }),
  ...single("base", "ipad-7", "iPad (7th gen)", 7, 10.2, { year: 2019, chip: "A10", ram: only("3 GB"), storage: GB_32_128 }),
  ...single("base", "ipad-6", "iPad (6th gen)", 6, 9.7, { year: 2018, chip: "A10", ram: only("2 GB"), storage: GB_32_128 }),
  ...single("base", "ipad-5", "iPad (5th gen)", 5, 9.7, { year: 2017, chip: "A9", ram: only("2 GB"), storage: GB_32_128 }),
  ...single("base", "ipad-4", "iPad (4th gen)", 4, 9.7, { year: 2012, chip: "A6X", ram: only("1 GB"), storage: GB_16_128 }),
  ...single("base", "ipad-3", "iPad (3rd gen)", 3, 9.7, { year: 2012, chip: "A5X", ram: only("1 GB"), storage: GB_16_64 }),
  ...single("base", "ipad-2", "iPad 2", 2, 9.7, { year: 2011, chip: "A5", ram: only("512 MB"), storage: GB_16_64 }),
  ...single("base", "ipad-1", "iPad (1st gen)", 1, 9.7, { year: 2010, chip: "A4", ram: only("256 MB"), storage: GB_16_64 }),

  // Apple names these by chip. Sellers go on counting: the M2 is the 6th iPad Air, the M4 the 8th.
  ...generation("air", "ipad-air-m4", { year: 2026, chip: "M4", ram: only("12 GB"), storage: TO_1TB_FROM_128 }, [
    { id: "ipad-air-11-m4", name: "iPad Air 11-inch (M4)", screen: 10.9, marketed: 11, number: 8 },
    { id: "ipad-air-13-m4", name: "iPad Air 13-inch (M4)", screen: 12.9, marketed: 13, number: 8 },
  ]),
  ...generation("air", "ipad-air-m3", { year: 2025, chip: "M3", ram: only("8 GB"), storage: TO_1TB_FROM_128 }, [
    { id: "ipad-air-11-m3", name: "iPad Air 11-inch (M3)", screen: 10.9, marketed: 11, number: 7 },
    { id: "ipad-air-13-m3", name: "iPad Air 13-inch (M3)", screen: 12.9, marketed: 13, number: 7 },
  ]),
  ...generation("air", "ipad-air-m2", { year: 2024, chip: "M2", ram: only("8 GB"), storage: TO_1TB_FROM_128 }, [
    { id: "ipad-air-11-m2", name: "iPad Air 11-inch (M2)", screen: 10.9, marketed: 11, number: 6 },
    { id: "ipad-air-13-m2", name: "iPad Air 13-inch (M2)", screen: 12.9, marketed: 13, number: 6 },
  ]),
  ...single("air", "ipad-air-5", "iPad Air (5th gen)", 5, 10.9, { year: 2022, chip: "M1", ram: only("8 GB"), storage: GB_64_256 }),
  ...single("air", "ipad-air-4", "iPad Air (4th gen)", 4, 10.9, { year: 2020, chip: "A14", ram: only("4 GB"), storage: GB_64_256 }),
  ...single("air", "ipad-air-3", "iPad Air (3rd gen)", 3, 10.5, { year: 2019, chip: "A12", ram: only("3 GB"), storage: GB_64_256 }),
  ...single("air", "ipad-air-2", "iPad Air 2", 2, 9.7, { year: 2014, chip: "A8X", ram: only("2 GB"), storage: GB_16_128 }),
  ...single("air", "ipad-air-1", "iPad Air (1st gen)", 1, 9.7, { year: 2013, chip: "A7", ram: only("1 GB"), storage: GB_16_128 }),

  // No number for M5 and M4: an 11" M4 is the 5th 11-inch Pro and the 7th Pro, so sellers write both.
  ...generation("pro", "ipad-pro-m5", { year: 2025, chip: "M5", ram: range("12 GB", "16 GB"), storage: TO_2TB_FROM_256 }, [
    { id: "ipad-pro-11-m5", name: "iPad Pro 11-inch (M5)", screen: 11.1, marketed: 11, ramByStorage: RAM_M5_11 },
    { id: "ipad-pro-13-m5", name: "iPad Pro 13-inch (M5)", screen: 13, ramByStorage: RAM_M5_13 },
  ]),
  ...generation("pro", "ipad-pro-m4", { year: 2024, chip: "M4", ram: range("8 GB", "16 GB"), storage: TO_2TB_FROM_256 }, [
    { id: "ipad-pro-11-m4", name: "iPad Pro 11-inch (M4)", screen: 11.1, marketed: 11, ramByStorage: RAM_M4_11 },
    { id: "ipad-pro-13-m4", name: "iPad Pro 13-inch (M4)", screen: 13, ramByStorage: RAM_M4_13 },
  ]),
  ...generation("pro", "ipad-pro-m2", { year: 2022, chip: "M2", ram: range("8 GB", "16 GB"), storage: TO_2TB_FROM_128 }, [
    { id: "ipad-pro-11-m2", name: "iPad Pro 11-inch (M2, 4th gen)", screen: 11, number: 4, ramByStorage: RAM_M2_11 },
    { id: "ipad-pro-12-9-m2", name: "iPad Pro 12.9-inch (M2, 6th gen)", screen: 12.9, number: 6, ramByStorage: RAM_M2_12 },
  ]),
  ...generation("pro", "ipad-pro-m1", { year: 2021, chip: "M1", ram: range("8 GB", "16 GB"), storage: TO_2TB_FROM_128 }, [
    { id: "ipad-pro-11-m1", name: "iPad Pro 11-inch (M1, 3rd gen)", screen: 11, number: 3, ramByStorage: RAM_M1_11 },
    { id: "ipad-pro-12-9-m1", name: "iPad Pro 12.9-inch (M1, 5th gen)", screen: 12.9, number: 5, ramByStorage: RAM_M1_12 },
  ]),
  ...generation("pro", "ipad-pro-2020", { year: 2020, chip: "A12Z", ram: only("6 GB"), storage: TO_1TB_FROM_128 }, [
    { id: "ipad-pro-11-2020", name: "iPad Pro 11-inch (2020, 2nd gen)", screen: 11, number: 2 },
    { id: "ipad-pro-12-9-2020", name: "iPad Pro 12.9-inch (2020, 4th gen)", screen: 12.9, number: 4 },
  ]),
  ...generation("pro", "ipad-pro-2018", { year: 2018, chip: "A12X", ram: range("4 GB", "6 GB"), storage: TO_1TB_FROM_64 }, [
    { id: "ipad-pro-11-2018", name: "iPad Pro 11-inch (2018, 1st gen)", screen: 11, number: 1, ramByStorage: RAM_2018 },
    { id: "ipad-pro-12-9-2018", name: "iPad Pro 12.9-inch (2018, 3rd gen)", screen: 12.9, number: 3, ramByStorage: RAM_2018 },
  ]),
  ...generation("pro", "ipad-pro-2017", { year: 2017, chip: "A10X", ram: only("4 GB"), storage: GB_64_512 }, [
    { id: "ipad-pro-10-5-2017", name: "iPad Pro 10.5-inch (2017)", screen: 10.5 },
    { id: "ipad-pro-12-9-2017", name: "iPad Pro 12.9-inch (2017, 2nd gen)", screen: 12.9, number: 2 },
  ]),
  ...single("pro", "ipad-pro-9-7", "iPad Pro 9.7-inch (2016)", undefined, 9.7, { year: 2016, chip: "A9X", ram: only("2 GB"), storage: GB_32_256 }),
  ...single("pro", "ipad-pro-12-9-2015", "iPad Pro 12.9-inch (2015, 1st gen)", 1, 12.9, { year: 2015, chip: "A9X", ram: only("4 GB"), storage: GB_32_256 }),

  ...single("mini", "ipad-mini-a20-pro", "iPad mini (A20 Pro)", 8, 8.5, { year: 2026, chip: "A20 Pro", ram: only("12 GB"), storage: GB_128_512 }),
  ...single("mini", "ipad-mini-a17-pro", "iPad mini (A17 Pro, 7th gen)", 7, 8.3, { year: 2024, chip: "A17 Pro", ram: only("8 GB"), storage: GB_128_512 }),
  ...single("mini", "ipad-mini-6", "iPad mini (6th gen)", 6, 8.3, { year: 2021, chip: "A15", ram: only("4 GB"), storage: GB_64_256 }),
  ...single("mini", "ipad-mini-5", "iPad mini (5th gen)", 5, 7.9, { year: 2019, chip: "A12", ram: only("3 GB"), storage: GB_64_256 }),
  ...single("mini", "ipad-mini-4", "iPad mini 4", 4, 7.9, { year: 2015, chip: "A8", ram: only("2 GB"), storage: GB_16_128 }),
  ...single("mini", "ipad-mini-3", "iPad mini 3", 3, 7.9, { year: 2014, chip: "A7", ram: only("1 GB"), storage: ["16 GB", "64 GB", "128 GB"] }),
  ...single("mini", "ipad-mini-2", "iPad mini 2", 2, 7.9, { year: 2013, chip: "A7", ram: only("1 GB"), storage: GB_16_128 }),
  ...single("mini", "ipad-mini-1", "iPad mini (1st gen)", 1, 7.9, { year: 2012, chip: "A5", ram: only("512 MB"), storage: GB_16_64 }),
];

/*
 * Reading a title. Every claim in it (chip, size, year, number, memory) is taken out of the text one kind at a time, in
 * the order of readClaims. A model must agree with all of them, so a title with two models or a mistake fits none.
 * Every word and number still there must be known, else the title may say more than was understood: null. `\b` does not
 * know Cyrillic, so the patterns name the letters themselves. Every run is counted: nothing here is open-ended.
 */

/**
 * Words that only describe the device. Never add a word for buying, time, age, parts, repair, accessories or gifts:
 * one such word can make the number or year next to it mean something else.
 */
const WORDS = new Set(
  [
    "apple ipad air pro mini tablet таблет wifi wi fi cellular wf cl lte sim esim gps",
    "inch инч gen generation үе chip bionic чип чиптэй retina tandem ram rom ssd gb tb usb c",
    "new шинэ brand original оригинал sealed used хуучин",
    "black white silver space sky gray grey gold rose pink blue purple green yellow starlight midnight red",
    "хар цагаан саарал мөнгөлөг мөнгөн алтлаг алтан ягаан цэнхэр хөх ногоон шар улаан нил сансрын",
    // Country and region codes of Apple's order numbers: "LL/A".
    "a kh ll za zp zpa",
  ].flatMap((line) => line.split(" ")),
);
/** "MM9E3", "MH314ZPA", "A2588": a model number as Apple prints it. */
const MODEL_NUMBER_RE = /^(?=[a-z]{0,8}\d)(?:m[a-z][a-z\d]{2}\d(?:[a-z]{2,3})?|a\d{4})$/;
const WORD_RE = /[\p{L}\p{M}\p{N}]{1,40}/gu;

/** RAM and storage. Only real RAM sizes: in "11/256GB" the 11 is the screen. */
const PAIR_RE = /(?<![a-zа-яөүё\d]|\d[.,])(1|2|3|4|6|8|12|16)\s{0,2}(?:gb)?\s{0,2}[/+]\s{0,2}(?=(?:64|128|256|512|1024|[12]\s{0,2}tb)(?!\d))/g;
/** "4 RAM", "RAM 8": the number next to "RAM" is memory, never a generation. */
const RAM_RE = /(?<![a-zа-яөүё\d]|\d[.,])(\d{1,2})\s{0,3}(?:gb)?\s{0,2}ram(?![a-z])|(?<![a-z])ram\s{0,2}[:-]?\s{0,2}(\d{1,2})(?![a-zа-яөүё\d]|[.,]\d)/g;
const MEMORY_RE = /(?<![a-zа-яөүё\d]|\d[.,])(?:(\d{1,4})\s{0,3}(gb|tb)|(16|32|64|128|256|512|1024)g?(?![a-zа-яөүё\d]|[.,]\d))/g;
const PRICE_RE = /(?<!\d|\d[.,])\d{1,3}(?:([.,'])\d{3}(?:\1\d{3}){0,2}|\s\d{3}\s\d{3})(?!\d)(?:\s{0,2}(?:төг(?:рөг)?|mnt))?|(?<![a-z\d]|\d[.,])\d{1,8}(?:[.,]\d{1,3})?\s{0,2}(?:₮|\$|mnt|төг(?:рөг)?|сая|мян(?:га)?|k(?![a-z])|m(?![a-z\d]))/g;
/** "5-6 сая", "9 - 650k": the first number can be a price or the generation. */
const PRICE_RANGE_RE = /\d\s{0,2}-\s{0,2}\d{1,4}(?:[.,]\d{1,2})?\s{0,2}(?:₮|\$|mnt|төг|сая|мян|k(?![a-z])|m(?![a-z\d]))/;
const INCH_RE = /(?<![a-zа-яөүё\d]|\d[.,])(\d{1,2}(?:[.,]\d{1,2})?)(?:\s{0,2}-?\s{0,2}(?:"|inch|инч)|-?in(?![a-z]))/g;
const DECIMAL_RE = /(?<![a-zа-яөүё\d]|\d[.,])(\d{1,2}[.,]\d{1,2})(?![\d]|[.,]\d)/g;
const CHIP_RE = /(?<![a-zа-яөүё\d])(m\d{1,2}|a\d{1,2}[xz]?)(?=chip|gen|bionic|[^a-z\d]|$)/g;
const YEAR_RE = /(?<![a-zа-яөүё\d]|\d[.,])(20[12]\d)(?!\d)/g;
/** What describes the device: "2360 x 1640", "4 G", "120 Hz", "8 core". A count, age or time stays, so it gives null. */
const NOISE_RES = [
  /(?<!\d)\d{3,4}\s{0,2}[x×х]\s{0,2}\d{3,4}(?!\d)/g,
  /(?<!\d)[45]\s{0,2}g(?![a-zа-яөүё])/g,
  /(?<![\d.,])\d{1,5}(?:[.,]\d{1,2})?\s{0,2}-?\s{0,2}(?:hz|nits|mah|mp|cores?|цөм)(?![a-zа-яөүё])/g,
];
/** Runs after the sizes and numbers are out, so "Wi-Fi 5th gen" keeps its 5. */
const VERSION_RE = /(?:wi\s?-?\s?fi|bluetooth|(?<![a-z])(?:bt|usb|usb-c|ios|ipados|thunderbolt))\s{0,2}v?\d{1,2}(?:[.,]\d{1,2}){0,2}[ex]?(?![a-zа-яөүё\d])/g;
const NUMBER_RE = /(?<![a-zа-яөүё\d]|\d[.,])(\d{1,2})\s{0,2}-?\s{0,2}(?:(?:st|nd|rd|th)(?![a-z])(?:\s{0,2}-?\s{0,2}gen(?:eration)?)?|gen(?:eration)?(?![a-z])|(?:(?:р|дугаар|дүгээр|дахь|дэх)\s{0,2})?үе)|(?<![a-z])gen(?:eration)?\.?\s{0,2}-?\s{0,2}(\d{1,2})(?!\d|[.,]\d)/g;
/** "iPad 5+" is no model. */
const PLUS_RE = /\d\s?\+/;
const BARE_RE = /(?<![a-zа-яөүё\d]|\d[.,])(\d{1,2})(?![a-zа-яөүё\d]|[.,]\d)/g;
/** The number right after the name: "iPad 9", "iPad Air (5)", "mini-6". */
const NAME_BEFORE_RE = /(?:ipad|air|pro|mini)\s{0,3}[(-]?\s{0,2}$/;

function normalize(title: string) {
  return title
    .toLowerCase()
    .replace(/[‐-―]/g, "-")
    .replace(/[“”″„]|''|’’|′′/g, '"')
    .replace(/(?<![а-яөүё])а[йи]п[аэ]д/g, "ipad")
    .replace(/(?<![а-яөүё])(?:эйр|эир|аир)(?![а-яөүё])/g, "air")
    .replace(/(?<![а-яөүё])про(?![а-яөүё])/g, "pro")
    .replace(/(?<![а-яөүё])мини(?![а-яөүё])/g, "mini")
    // Cyrillic letters that look the same: "М3", "А16", "64гб".
    .replace(/(?<![а-яөүёa-z])([ма])(?=\d)/g, (letter) => (letter === "м" ? "m" : "a"))
    .replace(/(\d\s{0,3})([гт])б(?![а-яөүё])/g, (_whole, head: string, letter: string) => `${head}${letter === "г" ? "gb" : "tb"}`)
    .replace(/mini\s{0,2}-?led/g, " ")
    // The "Pro" of a chip is not an iPad Pro.
    .replace(/(?<![a-z\d])(a(?:1[7-9]|2\d))\s{0,2}-?pro(?![a-z])/g, "$1 ")
    .replace(/ipad(?=air|pro|mini)/g, "ipad ")
    .replace(/(?<![a-z])(ipad|air|pro|mini)(?=m?\d)/g, "$1 ")
    // "/64GB/" only frames the size. In "4/64GB" the 4 can be the RAM.
    .replace(/\/\s{0,2}(\d{1,4}\s{0,2}(?:gb|tb)?)\s{0,2}\//g, " $1 ");
}

type Claims = {
  family: Family | null;
  chips: string[];
  sizes: number[];
  numbers: number[];
  years: number[];
  /** In GB. */
  memory: number[];
  /** A word or number that nothing explains: the title may say more than was understood. */
  unexplained: boolean;
};

const toNumber = (text: string) => Number(text.replace(",", "."));

function readClaims(title: string): Claims {
  const claims: Claims = { family: null, chips: [], sizes: [], numbers: [], years: [], memory: [], unexplained: false };
  let text = normalize(title);
  /** Reads a pattern and puts ";" in its place, so that the words around it do not become neighbours. */
  const take = (pattern: RegExp, read?: (first: string, second?: string, third?: string) => void) => {
    text = text.replace(pattern, (_whole, first: string, second?: string, third?: string) => {
      read?.(first, second, third);
      return " ; ";
    });
  };

  // A percent is a discount or a battery. Both say nothing about the model.
  if (text.includes("%") || PRICE_RANGE_RE.test(text)) claims.unexplained = true;
  take(PRICE_RE);
  take(PAIR_RE, (ram) => claims.memory.push(Number(ram)));
  take(RAM_RE, (before, after) => claims.memory.push(Number(before ?? after)));
  for (const noise of NOISE_RES) take(noise);
  take(MEMORY_RE, (size, unit, bare) => claims.memory.push(bare ? Number(bare) : Number(size) * (unit === "tb" ? 1024 : 1)));
  take(INCH_RE, (size) => claims.sizes.push(toNumber(size)));
  take(YEAR_RE, (year) => claims.years.push(Number(year)));
  take(CHIP_RE, (chip) => claims.chips.push(chip.toUpperCase()));
  take(NUMBER_RE, (before, after) => claims.numbers.push(Number(before ?? after)));
  take(VERSION_RE);
  take(DECIMAL_RE, (size) => claims.sizes.push(toNumber(size)));

  const families = new Set(text.match(/(?<![a-z])(?:air|pro|mini)(?![a-z])/g));
  if (families.size < 2) claims.family = ([...families][0] as Family | undefined) ?? "base";
  const large = claims.family === "air" || claims.family === "pro";
  if (PLUS_RE.test(text)) claims.unexplained = true;
  for (const found of text.matchAll(BARE_RE)) {
    const value = Number(found[1]);
    if (large && (value === 11 || value === 13)) claims.sizes.push(value);
    // The basic iPad sold as "11-inch" is also the 11th generation.
    else if (claims.family === "base" && value === 11) claims.numbers.push(value);
    else if (NAME_BEFORE_RE.test(text.slice(Math.max(0, found.index - 12), found.index))) claims.numbers.push(value);
    else claims.unexplained = true;
  }
  take(BARE_RE);
  if (text.match(WORD_RE)?.some((word) => !WORDS.has(word) && !MODEL_NUMBER_RE.test(word))) claims.unexplained = true;
  return claims;
}

const gigabytes = (size: string) => parseFloat(size) * (size.endsWith("TB") ? 1024 : size.endsWith("MB") ? 1 / 1024 : 1);

function memoryFits({ ram, storageSizes }: IpadModel, size: number) {
  return [ram.min, ram.max, ...storageSizes].some((known) => gigabytes(known) === size);
}

function match(title: string): IpadModel | null {
  const text = normalize(title);
  // Two mentions are two products ("iPad ба iPad Air 5") more often than one.
  if (text.match(/(?<![a-z])ipad(?![a-z])/g)?.length !== 1) return null;
  const claims = readClaims(title);
  if (!claims.family || claims.unexplained) return null;
  // Apple numbers the 11" and the 12.9" Pro apart, others number the whole line: a number without a size is not clear.
  if (claims.family === "pro" && claims.numbers.length && !claims.sizes.length) return null;
  // Many sellers leave out "Pro" or "Air": an 11" iPad is the basic one only when something else says so too.
  const proof = claims.chips.length + claims.numbers.length + claims.years.length;
  if (claims.family === "base" && claims.sizes.includes(11) && !proof) return null;
  const fitting = MODELS.filter(
    (model) =>
      model.family === claims.family &&
      claims.chips.every((chip) => model.chips.some(({ value }) => value.split(" ")[0] === chip)) &&
      claims.sizes.every((size) => size === parseFloat(model.screen) || size === parseFloat(model.marketed)) &&
      claims.numbers.every((number) => number === model.number) &&
      claims.years.every((year) => year === model.year),
  );
  // Memory can only speak against the one model found. It never picks one of two.
  return fitting.length === 1 && claims.memory.every((size) => memoryFits(fitting[0], size)) ? fitting[0] : null;
}

export const ipadList: SpecList<IpadModel> = { group: "ipad", models: MODELS, match };
