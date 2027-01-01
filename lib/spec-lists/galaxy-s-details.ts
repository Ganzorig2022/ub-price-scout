import type { DeviceDetails, DeviceFamily } from "./details.ts";

/**
 * The Galaxy S phones of `details.ts`, next to the specs of `galaxy-s.ts`, which is not imported here: see `details.ts`.
 * Outer size: https://www.samsungmobilepress.com/media-assets/galaxy-s26-ultra?tab=specs (same address for each model), read on
 * DETAILS_CHECKED. https://en.wikipedia.org/wiki/Samsung_Galaxy_S26 and .../Samsung_Galaxy_S24 agree, and name the newest Android.
 */
const DETAILS_CHECKED = "2027-01-01";

/** The newest Android on DETAILS_CHECKED. */
const NEWEST_OS = 17;

/** The outer size is in mm, as the maker gives it. */
type Row = [id: string, inches: number, size: [width: number, height: number], os: string, facts: DeviceDetails["facts"]];

const ROWS: Record<DeviceFamily, readonly Row[]> = {
  base: [
    ["galaxy-s24", 6.2, [70.6, 147], "17", {}],
  ],
  air: [],
  pro: [
    ["galaxy-s26-ultra", 6.9, [78.1, 163.6], "17", {}],
  ],
  mini: [],
};

const DETAILS: ReadonlyMap<string, DeviceDetails> = new Map(
  (Object.keys(ROWS) as DeviceFamily[]).flatMap((family) =>
    ROWS[family].map(([id, inches, [width, height], os, facts]): [string, DeviceDetails] => [
      id,
      {
        group: "galaxy-s",
        family,
        inches,
        body: { width: width / 25.4, height: height / 25.4 },
        facts,
        os: { name: "Android", version: os, newest: NEWEST_OS },
        checked: DETAILS_CHECKED,
      },
    ]),
  ),
);

/** The details of a saved model id, or null when it is not a Galaxy S of the list. */
export const galaxySDetails = (modelId: string): DeviceDetails | null => DETAILS.get(modelId) ?? null;
