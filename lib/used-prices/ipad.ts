/**
 * Asking prices of used iPads in Ulaanbaatar: one snapshot, in ₮. No ad links, sellers or phone numbers.
 * The source has one price per generation. A generation sold in two sizes gives the same price to both models,
 * and its note says so. A generation with no used price in the source is not here.
 */
export type UsedPrice = {
  /** An id of lib/spec-lists/ipad.ts. */
  modelId: string;
  low: number;
  high: number;
  /** YYYY-MM-DD */
  checkedAt: string;
  /** For the page, in Mongolian: where the prices come from and what they cover. */
  note: string;
};

const SOURCE = "Unegui, Facebook дахь зарын үнэ, 2026 оны 9-р сараас 2027 оны 1-р сар. Бүх багтаамж хамт.";

/** `sizes` only when the price is for two models together. */
function used(modelIds: string[], low: number, high = low, { sizes, extra }: { sizes?: string; extra?: string } = {}): UsedPrice[] {
  const note = [SOURCE, sizes && `${sizes} инчийн хоёр хэмжээ хамт.`, extra].filter(Boolean).join(" ");
  return modelIds.map((modelId) => ({ modelId, low, high, checkedAt: "2027-01-01", note }));
}

export const USED_IPADS: readonly UsedPrice[] = [
  ...used(["ipad-a16"], 1_000_000, 1_800_000),
  ...used(["ipad-10"], 960_000, 1_100_000),
  ...used(["ipad-9"], 650_000, 700_000),
  ...used(["ipad-8"], 490_000),

  ...used(["ipad-air-11-m4", "ipad-air-13-m4"], 2_100_000, 2_950_000, { sizes: "11 ба 13" }),
  ...used(["ipad-air-11-m3", "ipad-air-13-m3"], 1_700_000, 3_000_000, { sizes: "11 ба 13" }),
  ...used(["ipad-air-11-m2", "ipad-air-13-m2"], 1_450_000, 2_700_000, { sizes: "11 ба 13" }),
  ...used(["ipad-air-5"], 900_000, 1_400_000),
  ...used(["ipad-air-4"], 650_000),
  ...used(["ipad-air-2"], 690_000, 790_000),

  ...used(["ipad-pro-11-m5", "ipad-pro-13-m5"], 3_550_000, 5_800_000, { sizes: "11 ба 13" }),
  ...used(["ipad-pro-11-m4", "ipad-pro-13-m4"], 2_600_000, 4_500_000, { sizes: "11 ба 13" }),
  ...used(["ipad-pro-11-m2", "ipad-pro-12-9-m2"], 1_800_000, 3_000_000, { sizes: "11 ба 12.9" }),
  ...used(["ipad-pro-11-m1", "ipad-pro-12-9-m1"], 1_700_000, 2_000_000, { sizes: "11 ба 12.9" }),
  ...used(["ipad-pro-11-2020", "ipad-pro-12-9-2020"], 1_900_000, 1_900_000, { sizes: "11 ба 12.9", extra: "Pencil, гартай." }),

  ...used(["ipad-mini-a17-pro"], 1_500_000, 2_200_000),
  ...used(["ipad-mini-6"], 700_000, 1_500_000),
  ...used(["ipad-mini-5"], 690_000),
];

export function usedPrice(modelId: string): UsedPrice | null {
  return USED_IPADS.find((price) => price.modelId === modelId) ?? null;
}
