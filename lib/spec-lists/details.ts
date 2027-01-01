import { galaxySDetails } from "./galaxy-s-details.ts";
import { ipadDetails, WIDEST_IPAD } from "./ipad-details.ts";
import { iphoneDetails, WIDEST_PHONE } from "./iphone-details.ts";
import { macbookDetails, WIDEST_MACBOOK } from "./macbook-details.ts";

/**
 * What the compare page shows of a device next to the saved specs: its drawing, its color and more rows. One shape for
 * every group, and each group has a file with its own models. Nothing here imports a title reader (`ipad.ts`): those do
 * not belong in the page's JavaScript.
 */
export type DeviceGroup = "ipad" | "iphone" | "galaxy-s" | "macbook";

/** The color. */
export type DeviceFamily = "base" | "air" | "pro" | "mini";

type Counts = readonly [number, ...number[]];

/** Raw values: how they look on the page is decided in one place, `factText`. `false` is an answer: the device has none. */
type FactValues = {
  released: readonly [year: number, month: number];
  /** The panel, and its Hz when it is not an LCD of 60 Hz. */
  "screen-type": string;
  /** Pixels, long side first. */
  resolution: readonly [long: number, short: number];
  port: string;
  unlock: string;
  /** The Apple Pencil it takes. */
  pencil: string | false;
  /** Megapixels of the main camera. */
  camera: number;
  /** In mAh. */
  battery: number;
  /** Hours of video, the maker's number. */
  "battery-hours": number;
  /** In grams, also above one kilogram. */
  weight: number;
  water: `IP${number}` | false;
  /** All counts the model is sold with, the smallest first. */
  cores: { readonly cpu: Counts; readonly gpu: Counts };
  fan: boolean;
};

export type FactKey = keyof FactValues;

/** `null` is "looked for and not found". The page shows it like a fact that is left out. The iPads have some facts as text already. */
export type DeviceFacts = { readonly [Key in FactKey]?: FactValues[Key] | (Key extends "released" | "resolution" ? string : never) | null };

/** What a model must fill. A fact that was not found is written as `null`: without it the model is a type error. */
type Filled<Key extends FactKey> = { readonly [K in Key]: FactValues[K] | null };
type CommonKey = "released" | "screen-type" | "resolution" | "port" | "unlock" | "weight";
/** `pencil` only for a phone that takes one. */
export type PhoneFacts = Filled<CommonKey | "camera" | "battery" | "water"> & Pick<DeviceFacts, "pencil">;
export type MacBookFacts = Filled<CommonKey | "battery-hours" | "cores" | "fan">;

export type DeviceOs = {
  name: string;
  /** The newest version the device can run: "27", "26.7". */
  version: string;
  /** The maker's newest version on the day of `checked`. */
  newest: number;
};

export type DeviceDetails = {
  group: DeviceGroup;
  family: DeviceFamily;
  /** The real diagonal. */
  inches: number;
  /** The outer size in inches. Of a MacBook it is the open lid. */
  body: { width: number; height: number };
  facts: DeviceFacts;
  os: DeviceOs;
  /** The day the facts of the group were read. */
  checked: string;
};

/** "behind" is one version back: it stopped there last year. */
export function osState({ version, newest }: DeviceOs): "newest" | "behind" | "old" {
  const main = parseInt(version, 10);
  return main >= newest ? "newest" : main === newest - 1 ? "behind" : "old";
}

/** What is true for a whole group, unless a model has its own fact. */
const GROUP_FACTS: Record<DeviceGroup, DeviceFacts> = {
  ipad: { fan: false },
  iphone: { pencil: false, fan: false },
  "galaxy-s": { pencil: false, fan: false },
  macbook: { pencil: false },
};

const range = (counts: Counts) => [...new Set([counts[0], counts[counts.length - 1]])].join("-");

const TEXT: { [Key in FactKey]: (value: NonNullable<DeviceFacts[Key]>) => string } = {
  released: (value) => (typeof value === "string" ? value : `${value[0]} оны ${value[1]}-р сар`),
  "screen-type": (value) => value,
  resolution: (value) => (typeof value === "string" ? value : value.join(" x ")),
  port: (value) => value,
  unlock: (value) => value,
  pencil: (value) => value || "Дэмжихгүй",
  camera: (value) => `${value} MP`,
  battery: (value) => `${value} мАч`,
  "battery-hours": (value) => `${value} цаг хүртэл`,
  weight: (grams) => (grams < 1000 ? `${grams} г` : `${(grams / 1000).toFixed(2)} кг`),
  water: (value) => value || "Байхгүй",
  cores: ({ cpu, gpu }) => `${range(cpu)} / ${range(gpu)}`,
  fan: (value) => (value ? "Сэнстэй" : "Сэнсгүй"),
};

/** A fact as the page shows it, or undefined when nobody saved it. */
export function factText<Key extends FactKey>({ group, facts }: DeviceDetails, key: Key): string | undefined {
  const value = facts[key] ?? GROUP_FACTS[group][key];
  return value === null || value === undefined ? undefined : TEXT[key](value);
}

/** The details of a saved model id, or null when no group has it. */
export const deviceDetails = (modelId: string): DeviceDetails | null =>
  ipadDetails(modelId) ?? iphoneDetails(modelId) ?? galaxySDetails(modelId) ?? macbookDetails(modelId);

/** The widest device of each group. All phones share one. */
const WIDEST: Record<DeviceGroup, number> = { macbook: WIDEST_MACBOOK, ipad: WIDEST_IPAD, iphone: WIDEST_PHONE, "galaxy-s": WIDEST_PHONE };

/** How many real inches the width of a column is: the biggest group of the compare sets it, whichever of its models are there. */
export const columnInches = (devices: readonly DeviceDetails[]) => Math.max(...devices.map(({ group }) => WIDEST[group]));
