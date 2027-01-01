import { matchPhone } from "./phone-title.ts";
import type { ChipSpec, SpecList, SpecModel } from "./types.ts";

/**
 * Every Galaxy S phone from the S21 (2021) to the newest on sale on 2027-01-01 (S26 and S26 FE): 24 models.
 * All values: Wikipedia, the page of each series: https://en.wikipedia.org/wiki/Samsung_Galaxy_S21 to .../Samsung_Galaxy_S26, read 2027-01-01.
 * From the S22 on, screen and memory also agree with https://www.samsungmobilepress.com/media-assets/galaxy-s26?tab=specs (same address for
 * each model), read 2027-01-01. Two differences, where the wider range of Wikipedia is kept:
 * RAM of the S24 (Samsung: 8 GB, Wikipedia: 8 or 12 GB) and of the S25 Ultra (Samsung: 12 GB, Wikipedia: 12 or 16 GB).
 */
type Memory = { ram: [min: number, max: number]; storageSizes: readonly string[]; ramByStorage?: SpecModel["ramByStorage"] };

function phone(id: string, name: string, screen: number, chips: readonly ChipSpec[], { ram, storageSizes, ramByStorage }: Memory): SpecModel {
  return {
    id,
    name,
    screen: `${screen}"`,
    chips,
    ram: { min: `${ram[0]} GB`, max: `${ram[1]} GB` },
    ...(ramByStorage ? { ramByStorage } : {}),
    storage: { min: storageSizes[0], max: storageSizes[storageSizes.length - 1] },
    storageSizes,
  };
}

const one = (value: string): ChipSpec[] => [{ value }];
const byRegion = (regions: Record<string, string>): ChipSpec[] => Object.entries(regions).map(([region, value]) => ({ value, region }));

const S21_CHIPS = byRegion({ "US/CA/CN/HK/TW/JP": "Snapdragon 888", ROW: "Exynos 2100" });
const S21_FE_CHIPS = byRegion({ "US/CA/CN/Europe": "Snapdragon 888", "KR/IN/BR/AU": "Exynos 2100" });
const S22_CHIPS = byRegion({ "Europe/some of Africa": "Exynos 2200", ROW: "Snapdragon 8 Gen 1" });
const S23_FE_CHIPS = byRegion({ US: "Snapdragon 8 Gen 1", ROW: "Exynos 2200" });
/** India also got a Snapdragon S24 in September 2025, next to the Exynos one of 2024. */
const S24_CHIPS = byRegion({ "North America/CN/HK/MO/TW/JP": "Snapdragon 8 Gen 3", ROW: "Exynos 2400" });
const S26_CHIPS = byRegion({ "North America/CN/JP": "Snapdragon 8 Elite Gen 5", ROW: "Exynos 2600" });

const GB_128_256 = ["128 GB", "256 GB"];
const GB_256_512 = ["256 GB", "512 GB"];
const GB_128_512 = ["128 GB", ...GB_256_512];
const TO_1TB_FROM_256 = [...GB_256_512, "1 TB"];

const ramRules = (rules: Record<string, string[]>, url: string): SpecModel["ramByStorage"] => ({
  rules: Object.entries(rules).map(([ram, storage]) => ({ storage, ram })),
  source: { url, checkedAt: "2027-01-01" },
});
const press = (model: string) => `https://www.samsungmobilepress.com/media-assets/galaxy-${model}?tab=specs`;
const S21_ULTRA_RAM = ramRules({ "12 GB": GB_128_256, "16 GB": ["512 GB"] }, press("s21-ultra"));
const S22_ULTRA_RAM = ramRules({ "8 GB": ["128 GB"], "12 GB": TO_1TB_FROM_256 }, press("s22-ultra"));
/** The 256 GB one was sold with 8 and with 12 GB, so it has no rule. */
const S23_ULTRA_RAM = ramRules({ "12 GB": ["512 GB", "1 TB"] }, press("s23-ultra"));
/** The 1 TB one has 16 GB in Korea, China, Hong Kong and Taiwan and 12 GB elsewhere, so it has no rule. */
const S25_ULTRA_RAM = ramRules({ "12 GB": GB_256_512 }, "https://en.wikipedia.org/wiki/Samsung_Galaxy_S25");
const S26_ULTRA_RAM = ramRules({ "12 GB": GB_256_512, "16 GB": ["1 TB"] }, press("s26-ultra"));

const MODELS: readonly SpecModel[] = [
  phone("galaxy-s21", "Galaxy S21", 6.2, S21_CHIPS, { ram: [8, 8], storageSizes: GB_128_256 }),
  phone("galaxy-s21-plus", "Galaxy S21+", 6.7, S21_CHIPS, { ram: [8, 8], storageSizes: GB_128_256 }),
  phone("galaxy-s21-ultra", "Galaxy S21 Ultra", 6.8, S21_CHIPS, { ram: [12, 16], storageSizes: GB_128_512, ramByStorage: S21_ULTRA_RAM }),
  phone("galaxy-s21-fe", "Galaxy S21 FE", 6.4, S21_FE_CHIPS, { ram: [6, 8], storageSizes: GB_128_256 }),
  phone("galaxy-s22", "Galaxy S22", 6.1, S22_CHIPS, { ram: [8, 8], storageSizes: GB_128_256 }),
  phone("galaxy-s22-plus", "Galaxy S22+", 6.6, S22_CHIPS, { ram: [8, 8], storageSizes: GB_128_256 }),
  phone("galaxy-s22-ultra", "Galaxy S22 Ultra", 6.8, S22_CHIPS, { ram: [8, 12], storageSizes: ["128 GB", ...TO_1TB_FROM_256], ramByStorage: S22_ULTRA_RAM }),
  phone("galaxy-s23", "Galaxy S23", 6.1, one("Snapdragon 8 Gen 2"), { ram: [8, 8], storageSizes: GB_128_512 }),
  phone("galaxy-s23-plus", "Galaxy S23+", 6.6, one("Snapdragon 8 Gen 2"), { ram: [8, 8], storageSizes: GB_256_512 }),
  phone("galaxy-s23-ultra", "Galaxy S23 Ultra", 6.8, one("Snapdragon 8 Gen 2"), { ram: [8, 12], storageSizes: TO_1TB_FROM_256, ramByStorage: S23_ULTRA_RAM }),
  phone("galaxy-s23-fe", "Galaxy S23 FE", 6.4, S23_FE_CHIPS, { ram: [8, 8], storageSizes: GB_128_256 }),
  phone("galaxy-s24", "Galaxy S24", 6.2, S24_CHIPS, { ram: [8, 12], storageSizes: GB_128_512 }),
  phone("galaxy-s24-plus", "Galaxy S24+", 6.7, S24_CHIPS, { ram: [12, 12], storageSizes: GB_256_512 }),
  phone("galaxy-s24-ultra", "Galaxy S24 Ultra", 6.8, one("Snapdragon 8 Gen 3"), { ram: [12, 12], storageSizes: TO_1TB_FROM_256 }),
  phone("galaxy-s24-fe", "Galaxy S24 FE", 6.7, one("Exynos 2400e"), { ram: [8, 8], storageSizes: GB_128_512 }),
  phone("galaxy-s25", "Galaxy S25", 6.2, one("Snapdragon 8 Elite"), { ram: [12, 12], storageSizes: GB_128_512 }),
  phone("galaxy-s25-plus", "Galaxy S25+", 6.7, one("Snapdragon 8 Elite"), { ram: [12, 12], storageSizes: GB_256_512 }),
  phone("galaxy-s25-ultra", "Galaxy S25 Ultra", 6.9, one("Snapdragon 8 Elite"), { ram: [12, 16], storageSizes: TO_1TB_FROM_256, ramByStorage: S25_ULTRA_RAM }),
  phone("galaxy-s25-edge", "Galaxy S25 Edge", 6.7, one("Snapdragon 8 Elite"), { ram: [12, 12], storageSizes: GB_256_512 }),
  phone("galaxy-s25-fe", "Galaxy S25 FE", 6.7, one("Exynos 2400"), { ram: [8, 8], storageSizes: GB_128_512 }),
  phone("galaxy-s26", "Galaxy S26", 6.3, S26_CHIPS, { ram: [12, 12], storageSizes: GB_256_512 }),
  phone("galaxy-s26-plus", "Galaxy S26+", 6.7, S26_CHIPS, { ram: [12, 12], storageSizes: GB_256_512 }),
  phone("galaxy-s26-ultra", "Galaxy S26 Ultra", 6.9, one("Snapdragon 8 Elite Gen 5"), { ram: [12, 16], storageSizes: TO_1TB_FROM_256, ramByStorage: S26_ULTRA_RAM }),
  phone("galaxy-s26-fe", "Galaxy S26 FE", 6.7, one("Exynos 2500"), { ram: [8, 8], storageSizes: GB_128_512 }),
];

/** A "+" right before a number joins memory ("S25+256GB"): then it may not be the Plus, so there is no match. */
const NAME_RE = new RegExp(
  String.raw`(?<![\p{L}\p{N}])(?<brand>samsung[ -]?(?:galaxy[ -]?)?|galaxy[ -]?)?s[ -]?(?<number>\d\d)(?:[ -]?(?<variant>ultra|plus|fe|edge)(?!\p{L})|(?<plus>\+)(?!\d)|(?![\p{L}\p{N}]))`,
  "u",
);

/** "S25" alone could be any product. "S25 Ultra" could not. */
function idOf({ brand, number, variant, plus }: Record<string, string | undefined>) {
  const suffix = plus ? "plus" : variant;
  if (!brand && !suffix) return null;
  return `galaxy-s${number}${suffix ? `-${suffix}` : ""}`;
}

export const galaxySList: SpecList = { group: "galaxy-s", models: MODELS, match: (title) => matchPhone(MODELS, NAME_RE, idOf, title) };
