import { COLOURS, END, gigabytes, normalize, PAIR_RE, type Piece, PRICE_RE, readPieces, SEPARATOR_RE, sticky, WARRANTY_RE, wordPattern } from "./phone-title.ts";
import type { SpecList, SpecModel } from "./types.ts";

/**
 * Every MacBook with an Apple chip, from the M1 (2020) to the newest on sale on 2027-01-01 (MacBook Pro M6 and PROLED XDR): 40 models.
 * All values: the tech specs page of each model, https://support.apple.com/en-us/<number>, read 2027-01-01. The number stands above the entries.
 * Apple gives the Pro and the Max of one size on one page. Which storage belongs to which chip: the tables of
 * https://en.wikipedia.org/wiki/MacBook_Pro_(Apple_silicon), read 2027-01-01. They start the 16" M1 Max and the M2 Max at 1 TB. Apple's pages
 * do not say clearly whether a 512 GB one was sold, so such a title gives null.
 * One more difference, where Apple is kept: Wikipedia also names 8 TB for the 16" M5 Pro.
 */
type MacBook = SpecModel & {
  line: "air" | "neo" | "pro";
  year: number;
  /** In GB. `ram` is the first and last. */
  ramSizes: readonly number[];
  cpuCores: readonly number[];
  gpuCores: readonly number[];
  /** The newer of the two displays the M5 Pro and M5 Max are sold with. */
  proled: boolean;
};

const STORAGE = ["128 GB", "256 GB", "512 GB", "1 TB", "2 TB", "4 TB", "8 TB", "16 TB"] as const;
type Storage = (typeof STORAGE)[number];
type Specs = { ram: readonly number[]; storage: [first: Storage, last: Storage]; cpu: readonly number[]; gpu: readonly number[]; proled?: boolean };

function macbook(line: MacBook["line"], screen: number, chip: string, year: number, { ram, storage: [min, max], cpu, gpu, proled = false }: Specs): MacBook {
  const size = Math.floor(screen);
  const name = `MacBook ${line[0].toUpperCase()}${line.slice(1)} ${size}-inch`;
  return {
    id: `macbook-${line}-${size}-${chip.toLowerCase().replace(" ", "-")}${proled ? "-proled" : ""}`,
    name: `${name}${proled ? " PROLED XDR" : ""} (${chip})`,
    screen: `${screen}"`,
    marketed: `${size}"`,
    chips: [{ value: chip }],
    ram: { min: `${ram[0]} GB`, max: `${ram[ram.length - 1]} GB` },
    storage: { min, max },
    storageSizes: STORAGE.slice(STORAGE.indexOf(min), STORAGE.indexOf(max) + 1),
    line,
    year,
    ramSizes: ram,
    cpuCores: cpu,
    gpuCores: gpu,
    proled,
  };
}

const MODELS: readonly MacBook[] = [
  // 111883. The 128 GB one was for schools.
  macbook("air", 13.3, "M1", 2020, { ram: [8, 16], storage: ["128 GB", "2 TB"], cpu: [8], gpu: [7, 8] }),
  // 111867, 111346
  macbook("air", 13.6, "M2", 2022, { ram: [8, 16, 24], storage: ["256 GB", "2 TB"], cpu: [8], gpu: [8, 10] }),
  macbook("air", 15.3, "M2", 2023, { ram: [8, 16, 24], storage: ["256 GB", "2 TB"], cpu: [8], gpu: [10] }),
  // 118551, 118552
  macbook("air", 13.6, "M3", 2024, { ram: [8, 16, 24], storage: ["256 GB", "2 TB"], cpu: [8], gpu: [8, 10] }),
  macbook("air", 15.3, "M3", 2024, { ram: [8, 16, 24], storage: ["256 GB", "2 TB"], cpu: [8], gpu: [10] }),
  // 122209, 122210
  macbook("air", 13.6, "M4", 2025, { ram: [16, 24, 32], storage: ["256 GB", "2 TB"], cpu: [10], gpu: [8, 10] }),
  macbook("air", 15.3, "M4", 2025, { ram: [16, 24, 32], storage: ["256 GB", "2 TB"], cpu: [10], gpu: [10] }),
  // 126320, 126321
  macbook("air", 13.6, "M5", 2026, { ram: [16, 24, 32], storage: ["512 GB", "4 TB"], cpu: [10], gpu: [8, 10] }),
  macbook("air", 15.3, "M5", 2026, { ram: [16, 24, 32], storage: ["512 GB", "4 TB"], cpu: [10], gpu: [10] }),
  // 126322
  macbook("neo", 13, "A18 Pro", 2026, { ram: [8], storage: ["256 GB", "512 GB"], cpu: [6], gpu: [5] }),
  // 111893, 111869
  macbook("pro", 13.3, "M1", 2020, { ram: [8, 16], storage: ["256 GB", "2 TB"], cpu: [8], gpu: [8] }),
  macbook("pro", 13.3, "M2", 2022, { ram: [8, 16, 24], storage: ["256 GB", "2 TB"], cpu: [8], gpu: [10] }),
  // 111902, 111901
  macbook("pro", 14.2, "M1 Pro", 2021, { ram: [16, 32], storage: ["512 GB", "8 TB"], cpu: [8, 10], gpu: [14, 16] }),
  macbook("pro", 14.2, "M1 Max", 2021, { ram: [32, 64], storage: ["512 GB", "8 TB"], cpu: [10], gpu: [24, 32] }),
  macbook("pro", 16.2, "M1 Pro", 2021, { ram: [16, 32], storage: ["512 GB", "8 TB"], cpu: [10], gpu: [16] }),
  macbook("pro", 16.2, "M1 Max", 2021, { ram: [32, 64], storage: ["1 TB", "8 TB"], cpu: [10], gpu: [24, 32] }),
  // 111340, 111838
  macbook("pro", 14.2, "M2 Pro", 2023, { ram: [16, 32], storage: ["512 GB", "8 TB"], cpu: [10, 12], gpu: [16, 19] }),
  macbook("pro", 14.2, "M2 Max", 2023, { ram: [32, 64, 96], storage: ["1 TB", "8 TB"], cpu: [12], gpu: [30, 38] }),
  macbook("pro", 16.2, "M2 Pro", 2023, { ram: [16, 32], storage: ["512 GB", "8 TB"], cpu: [12], gpu: [19] }),
  macbook("pro", 16.2, "M2 Max", 2023, { ram: [32, 64, 96], storage: ["1 TB", "8 TB"], cpu: [12], gpu: [30, 38] }),
  // 117735, 117736, 117737
  macbook("pro", 14.2, "M3", 2023, { ram: [8, 16, 24], storage: ["512 GB", "2 TB"], cpu: [8], gpu: [10] }),
  macbook("pro", 14.2, "M3 Pro", 2023, { ram: [18, 36], storage: ["512 GB", "4 TB"], cpu: [11, 12], gpu: [14, 18] }),
  macbook("pro", 14.2, "M3 Max", 2023, { ram: [36, 48, 64, 96, 128], storage: ["1 TB", "8 TB"], cpu: [14, 16], gpu: [30, 40] }),
  macbook("pro", 16.2, "M3 Pro", 2023, { ram: [18, 36], storage: ["512 GB", "4 TB"], cpu: [12], gpu: [18] }),
  macbook("pro", 16.2, "M3 Max", 2023, { ram: [36, 48, 64, 96, 128], storage: ["1 TB", "8 TB"], cpu: [14, 16], gpu: [30, 40] }),
  // 121552, 121553, 121554
  macbook("pro", 14.2, "M4", 2024, { ram: [16, 24, 32], storage: ["512 GB", "2 TB"], cpu: [10], gpu: [10] }),
  macbook("pro", 14.2, "M4 Pro", 2024, { ram: [24, 48], storage: ["512 GB", "4 TB"], cpu: [12, 14], gpu: [16, 20] }),
  macbook("pro", 14.2, "M4 Max", 2024, { ram: [36, 48, 64, 128], storage: ["1 TB", "8 TB"], cpu: [14, 16], gpu: [32, 40] }),
  macbook("pro", 16.2, "M4 Pro", 2024, { ram: [24, 48], storage: ["512 GB", "4 TB"], cpu: [14], gpu: [20] }),
  macbook("pro", 16.2, "M4 Max", 2024, { ram: [36, 48, 64, 128], storage: ["1 TB", "8 TB"], cpu: [14, 16], gpu: [32, 40] }),
  // 125405, 126318, 126319
  macbook("pro", 14.2, "M5", 2025, { ram: [16, 24, 32], storage: ["512 GB", "4 TB"], cpu: [10], gpu: [10] }),
  macbook("pro", 14.2, "M5 Pro", 2026, { ram: [24, 48, 64], storage: ["1 TB", "4 TB"], cpu: [15, 18], gpu: [16, 20] }),
  macbook("pro", 14.2, "M5 Max", 2026, { ram: [36, 48, 64, 128], storage: ["2 TB", "8 TB"], cpu: [18], gpu: [32, 40] }),
  macbook("pro", 16.2, "M5 Pro", 2026, { ram: [24, 48, 64], storage: ["1 TB", "4 TB"], cpu: [18], gpu: [20] }),
  macbook("pro", 16.2, "M5 Max", 2026, { ram: [36, 48, 64, 128], storage: ["2 TB", "8 TB"], cpu: [18], gpu: [32, 40] }),
  // 148301, 148302. Sold next to the four above since November 2026.
  macbook("pro", 14.2, "M5 Pro", 2026, { ram: [24, 48, 64], storage: ["1 TB", "4 TB"], cpu: [15, 18], gpu: [16, 20], proled: true }),
  macbook("pro", 14.2, "M5 Max", 2026, { ram: [36, 48, 64, 128], storage: ["2 TB", "16 TB"], cpu: [18], gpu: [32, 40], proled: true }),
  macbook("pro", 16.3, "M5 Pro", 2026, { ram: [24, 48, 64], storage: ["1 TB", "4 TB"], cpu: [18], gpu: [20], proled: true }),
  macbook("pro", 16.3, "M5 Max", 2026, { ram: [36, 48, 64, 128], storage: ["2 TB", "16 TB"], cpu: [18], gpu: [32, 40], proled: true }),
  // 148300
  macbook("pro", 14.2, "M6", 2026, { ram: [16, 24, 32], storage: ["1 TB", "4 TB"], cpu: [12], gpu: [12] }),
];

/** Words that only describe the device. "SSD", "RAM" and "display" alone can be a part, so they are known only next to a number. */
const WORD_RE = wordPattern(`${COLOURS}, blush, citrus,
  apple, apple silicon, new, brand new, like new, used, sealed, refurbished, шинэ, хуучин, баталгаатай, early, mid, late, retina, liquid retina, xdr,
  laptop, notebook, зөөврийн компьютер, зөөврийн, компьютер, нөүтбүүк`);

const CHIP = String.raw`((?:m\d|a\d\d)(?:[ -]?(?:pro|max|ultra))?)(?![\p{L}\p{N}])`;
const CHIP_RE = sticky(String.raw`${CHIP}(?:[ -]?(?:chip|cpu|processor|чип|чиптэй)${END})?`);
/** "10-core CPU", "8C GPU", "10C". */
const CORES_RE = sticky(String.raw`(\d{1,2})[ -]?(?:cores?|c|цөм)(?:[ -]?(cpu|gpu))?${END}`);
const KIND = String.raw`(ram|ssd|storage|(?:unified )?memory)`;
const NAMED_MEMORY_RE = sticky(String.raw`${KIND}:? ?(\d{1,4}) ?(gb?|tb?)?${END}`);
const MEMORY_RE = sticky(String.raw`(?:(\d{1,4}) ?(gb?|tb?)|(128|256|512|1024))${END}(?: ?${KIND}${END})?`);
/** A price of more than ten million with spaces: "12 500 000₮". */
const LARGE_PRICE_RE = sticky(String.raw`\d\d \d{3} \d{3}(?: ?(?:₮|төгрөг|төг|mnt))?${END}`);
/** The first number of "13-15 сая" is a price, and that of "14/20 core" a core count. */
const NOT_A_SIZE = String.raw`(?! ?[/-] ?\d{1,2}(?:[.,]\d{1,2})?[ -]?(?:сая|мян|[kк]|c|цөм))`;
const SIZE_RE = sticky(String.raw`(\d\d(?:[.,]\d)?)(?: ?-?(?:inch|инч)|")${END}|(\d\d[.,]\d|1[345])${END}${NOT_A_SIZE}`);
/** A 16 without "inch" is the size only right after the name, and not in "MacBook Pro 16 512GB": there it is the RAM. */
const BARE_16_RE = sticky(String.raw`(?<=^[ ,-]{0,3})(16)${END}(?![.,]\d|[ ,./|-]{0,3}(?:128|256|512|1024|\d ?tb?${END}|ssd))${NOT_A_SIZE}`);
const YEAR_RE = sticky(`(20[12]\\d)${END}`);
const PROLED_RE = sticky(`(?:p?ro?led|oled)${END}`);
const LCD_RE = sticky(`(?:liquid retina xdr|mini[ -]?led)${END}`);
/** "MGN63ZA/A", "MLY33", "A2337": an order or model number as Apple prints it. "LL/A", "LLA": the country part alone. */
const ORDER_NUMBER_RE = sticky(String.raw`(?:m[b-df-hj-np-z][a-z\d]{2}\d(?:[a-z]{1,2}(?:/?a)?)?|a\d{4}|[a-z]{2}/a|lla)${END}`);

const inGigabytes = (size: string, unit = "gb") => Number(size) * (unit.startsWith("t") ? 1024 : 1);

/** "RAM" and "SSD" next to the number tell which of the two it is. Without them it may be either. */
function soldWith({ ramSizes, storageSizes = [] }: MacBook, size: number, kind = "") {
  const isStorage = kind === "ssd" || kind === "storage";
  return (!isStorage && ramSizes.includes(size)) || ((!kind || isStorage) && storageSizes.some((text) => gigabytes(text) === size));
}

const sameChip = ({ chips = [] }: MacBook, chip: string) => chips[0].value.toLowerCase().replace(" ", "") === chip.replace(/[ -]/, "");
const sizeFits = ({ screen = "", marketed = "" }: MacBook, text: string) => [screen, marketed].some((size) => parseFloat(size) === Number(text.replace(",", ".")));

const SIZES: readonly Piece<MacBook>[] = [
  [SIZE_RE, (model, [, inches, bare]) => sizeFits(model, inches ?? bare)],
  [BARE_16_RE, (model, [, size]) => sizeFits(model, size)],
];
const PIECES: readonly Piece<MacBook>[] = [
  [SEPARATOR_RE],
  [LARGE_PRICE_RE],
  [PRICE_RE],
  [CHIP_RE, (model, [, chip]) => sameChip(model, chip)],
  [CORES_RE, ({ cpuCores, gpuCores }, [, count, of]) => [...(of === "gpu" ? [] : cpuCores), ...(of === "cpu" ? [] : gpuCores)].includes(Number(count))],
  [PAIR_RE, (model, [, ram]) => soldWith(model, Number(ram), "ram")],
  [NAMED_MEMORY_RE, (model, [, kind, size, unit]) => soldWith(model, inGigabytes(size, unit), kind)],
  [MEMORY_RE, (model, [, size, unit, bare, kind]) => soldWith(model, inGigabytes(size ?? bare, unit), kind)],
  [YEAR_RE, ({ year }, [, text]) => year === Number(text)],
  ...SIZES,
  [WARRANTY_RE],
  [PROLED_RE, ({ proled }) => proled],
  [LCD_RE, ({ proled }) => !proled],
  [ORDER_NUMBER_RE],
  [WORD_RE],
];

const NAME_RE = /(?<![\p{L}\p{N}])mac ?book[ -]?(air|neo|pro)(?!\p{L})/u;
const ANY_CHIP_RE = new RegExp(String.raw`(?<![\p{L}\p{N}])${CHIP}`, "u");

function match(title: string): MacBook | null {
  const text = normalize(title)
    .replace(/(?<!\p{L})мак ?б[уү]{1,2}к(?!\p{L})/gu, "macbook")
    .replace(/(?<![\p{L}\p{N}])м(?=\d)/gu, "m");
  const name = NAME_RE.exec(text);
  // An Intel MacBook has the same name, year and size, so the chip must be there. No MacBook Neo has an Intel chip.
  const chip = ANY_CHIP_RE.exec(text)?.[1];
  if (!name || (!chip && name[1] !== "neo")) return null;
  const line = MODELS.filter((model) => model.line === name[1]);
  const read = [text.slice(0, name.index), text.slice(name.index + name[0].length)].map((part) => readPieces(part, PIECES));
  const pieces = read.every((part) => part !== null) ? read.flat() : null;
  if (!pieces) return null;
  // Sellers shorten "M1 Pro" to "M1", so without a size every model of the chip's generation must have the same one.
  const generation = line.filter((model) => !chip || model.chips?.[0].value.slice(0, 2).toLowerCase() === chip.slice(0, 2));
  if (!pieces.some(({ piece }) => SIZES.includes(piece)) && new Set(generation.map(({ screen }) => screen)).size !== 1) return null;
  const fitting = line.filter((model) => pieces.every(({ piece: [, fits], found }) => !fits || fits(model, found)));
  return fitting.length === 1 ? fitting[0] : null;
}

export const macbookList: SpecList<MacBook> = { group: "macbook", models: MODELS, match };
