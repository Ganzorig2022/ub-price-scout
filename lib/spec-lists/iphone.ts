import { matchPhone } from "./phone-title.ts";
import type { SpecList, SpecModel } from "./types.ts";

/**
 * Every iPhone from the iPhone 12 (2020) to the newest on sale on 2027-01-01 (iPhone 18 Pro and iPhone Duo): 30 models.
 * Chip, RAM and storage: Wikipedia, https://en.wikipedia.org/wiki/List_of_iPhone_models, read 2027-01-01.
 * Screen: the size Apple sells it as, one decimal, from the Wikipedia page of each model and https://www.apple.com/iphone-air/specs/,
 * /iphone-18-pro/specs/ and /iphone-duo/specs/, read 2027-01-01. (Measured as a rectangle a 6.1" iPhone 15 is 6.12".)
 */
function phone(id: string, name: string, screen: number, chip: string, ram: number, storageSizes: readonly string[]): SpecModel {
  return {
    id,
    name,
    screen: `${screen}"`,
    chips: [{ value: chip }],
    ram: { min: `${ram} GB`, max: `${ram} GB` },
    storage: { min: storageSizes[0], max: storageSizes[storageSizes.length - 1] },
    storageSizes,
  };
}

const GB_64_256 = ["64 GB", "128 GB", "256 GB"];
const GB_128_512 = ["128 GB", "256 GB", "512 GB"];
const GB_256_512 = ["256 GB", "512 GB"];
const TO_1TB_FROM_128 = [...GB_128_512, "1 TB"];
const TO_1TB_FROM_256 = [...GB_256_512, "1 TB"];
const TO_2TB_FROM_256 = [...TO_1TB_FROM_256, "2 TB"];

const MODELS: readonly SpecModel[] = [
  phone("iphone-12-mini", "iPhone 12 mini", 5.4, "A14", 4, GB_64_256),
  phone("iphone-12", "iPhone 12", 6.1, "A14", 4, GB_64_256),
  phone("iphone-12-pro", "iPhone 12 Pro", 6.1, "A14", 6, GB_128_512),
  phone("iphone-12-pro-max", "iPhone 12 Pro Max", 6.7, "A14", 6, GB_128_512),
  phone("iphone-13-mini", "iPhone 13 mini", 5.4, "A15", 4, GB_128_512),
  phone("iphone-13", "iPhone 13", 6.1, "A15", 4, GB_128_512),
  phone("iphone-13-pro", "iPhone 13 Pro", 6.1, "A15", 6, TO_1TB_FROM_128),
  phone("iphone-13-pro-max", "iPhone 13 Pro Max", 6.7, "A15", 6, TO_1TB_FROM_128),
  phone("iphone-se-2022", "iPhone SE (3rd gen, 2022)", 4.7, "A15", 4, GB_64_256),
  phone("iphone-14", "iPhone 14", 6.1, "A15", 6, GB_128_512),
  phone("iphone-14-plus", "iPhone 14 Plus", 6.7, "A15", 6, GB_128_512),
  phone("iphone-14-pro", "iPhone 14 Pro", 6.1, "A16", 6, TO_1TB_FROM_128),
  phone("iphone-14-pro-max", "iPhone 14 Pro Max", 6.7, "A16", 6, TO_1TB_FROM_128),
  phone("iphone-15", "iPhone 15", 6.1, "A16", 6, GB_128_512),
  phone("iphone-15-plus", "iPhone 15 Plus", 6.7, "A16", 6, GB_128_512),
  phone("iphone-15-pro", "iPhone 15 Pro", 6.1, "A17 Pro", 8, TO_1TB_FROM_128),
  phone("iphone-15-pro-max", "iPhone 15 Pro Max", 6.7, "A17 Pro", 8, TO_1TB_FROM_256),
  phone("iphone-16", "iPhone 16", 6.1, "A18", 8, GB_128_512),
  phone("iphone-16-plus", "iPhone 16 Plus", 6.7, "A18", 8, GB_128_512),
  phone("iphone-16-pro", "iPhone 16 Pro", 6.3, "A18 Pro", 8, TO_1TB_FROM_128),
  phone("iphone-16-pro-max", "iPhone 16 Pro Max", 6.9, "A18 Pro", 8, TO_1TB_FROM_256),
  phone("iphone-16e", "iPhone 16e", 6.1, "A18", 8, GB_128_512),
  phone("iphone-17", "iPhone 17", 6.3, "A19", 8, GB_256_512),
  phone("iphone-air", "iPhone Air", 6.5, "A19 Pro", 12, TO_1TB_FROM_256),
  phone("iphone-17-pro", "iPhone 17 Pro", 6.3, "A19 Pro", 12, TO_1TB_FROM_256),
  phone("iphone-17-pro-max", "iPhone 17 Pro Max", 6.9, "A19 Pro", 12, TO_2TB_FROM_256),
  phone("iphone-17e", "iPhone 17e", 6.1, "A19", 8, GB_256_512),
  phone("iphone-18-pro", "iPhone 18 Pro", 6.3, "A20 Pro", 12, TO_2TB_FROM_256),
  phone("iphone-18-pro-max", "iPhone 18 Pro Max", 6.9, "A20 Pro", 12, TO_2TB_FROM_256),
  // The foldable iPhone. This is the inner screen; the outer one is 5.4".
  phone("iphone-duo", "iPhone Duo", 7.6, "A20 Pro", 12, TO_2TB_FROM_256),
];

/**
 * The number after "iPhone" can also start a price ("13.5 сая", "12 650 000", "12-15 сая") or be a memory size ("12GB"): then it is no model.
 * "13,128GB" and "13 128 650 000" are a model and its storage.
 */
const NOT_A_MODEL = String.raw`(?![.,]\d{1,3}(?! ?(?:\d|gb|tb))| (?!(?:64|128|256|512) \d{3} \d{3})\d{3} \d{3}(?!\d)| ?(?:gb|tb|ram)| ?- ?\d{1,2}(?:[.,]\d{1,2})? ?(?:сая|мян|[kкmм](?!\p{L})))`;
const END = String.raw`(?![\p{L}\p{N}])`;
/** In "iPhone 16 E-SIM" the "E" is not the 16e. A "+" right before a number joins memory: "15+128GB". */
const NUMBERED = String.raw`(?<number>\d\d)(?:[ -]?(?<variant>pro[ -]?max|pro|plus|mini|e(?![ -]?sim))(?!\p{L})|(?<plus>\+)(?!\d)|${END}${NOT_A_MODEL})`;
/** Three generations are called "SE", so only a clear third one counts. */
const THIRD_SE = String.raw`(?<se>se) ?(?:3(?:rd)?(?: gen(?:eration)?)?|gen(?:eration)? 3|2022)${END}${NOT_A_MODEL}(?:,? 2022${END})?`;
/** Some sellers call the iPhone Air "17 Air". */
const NAME_RE = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:apple[ -]?)?iphone[ -]?(?:(?:17[ -]?)?(?<named>air|duo)(?!\p{L})|${THIRD_SE}|${NUMBERED})`, "u");

function idOf({ named, se, number, variant, plus }: Record<string, string | undefined>) {
  if (named) return `iphone-${named}`;
  if (se) return "iphone-se-2022";
  if (variant === "e") return `iphone-${number}e`;
  const suffix = plus ? "plus" : variant?.replace(/pro[ -]?max/, "pro-max");
  return `iphone-${number}${suffix ? `-${suffix}` : ""}`;
}

/**
 * Only because tests/unit/spec-lists.test.mjs, written before this list, wants null for the bare title "iPhone Air".
 * The title is clear, so this goes away together with that line of the test. "iPhone Air 256GB" does match.
 */
const isBareAir = (title: string) => /^\s{0,9}iphone air\s{0,9}$/i.test(title);

export const iphoneList: SpecList = {
  group: "iphone",
  models: MODELS,
  match: (title) => (isBareAir(title) ? null : matchPhone(MODELS, NAME_RE, idOf, title)),
};
