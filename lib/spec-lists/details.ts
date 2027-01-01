import { ipadDetails } from "./ipad-details.ts";

/**
 * What the compare page shows of a device next to the saved specs: its drawing, its color and more rows. One shape for
 * every group, and each group has a file with its own models. Nothing here imports a title reader (`ipad.ts`): those do
 * not belong in the page's JavaScript.
 */
export type DeviceGroup = "ipad" | "iphone" | "galaxy-s" | "macbook";

/** The color. */
export type DeviceFamily = "base" | "air" | "pro" | "mini";

export type FactKey = "released" | "screen-type" | "resolution" | "port" | "unlock" | "pencil";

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
  /** The outer size in inches. */
  body: { width: number; height: number };
  /** Text for the page. "None" is an answer too ("Дэмжихгүй"), only a fact that is left out means "not known". */
  facts: Partial<Record<FactKey, string>>;
  os: DeviceOs;
  /** The day the facts of the group were read. */
  checked: string;
};

/** "behind" is one version back: it stopped there last year. */
export function osState({ version, newest }: DeviceOs): "newest" | "behind" | "old" {
  const main = parseInt(version, 10);
  return main >= newest ? "newest" : main === newest - 1 ? "behind" : "old";
}

/** The details of a saved model id, or null when no group has it. */
export const deviceDetails = (modelId: string): DeviceDetails | null => ipadDetails(modelId);
