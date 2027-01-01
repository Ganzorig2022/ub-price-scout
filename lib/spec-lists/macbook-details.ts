import type { DeviceDetails, DeviceFamily } from "./details.ts";

/**
 * The MacBooks of `details.ts`, next to the specs of `macbook.ts`, which is not imported here: see `details.ts`.
 * Outer size: the tech specs page of each model, https://support.apple.com/en-us/<number>, read on DETAILS_CHECKED. The number stands
 * above the entries. Newest macOS: https://en.wikipedia.org/wiki/MacOS_Golden_Gate, read on DETAILS_CHECKED.
 */
const DETAILS_CHECKED = "2027-01-01";

/** Apple's newest macOS on DETAILS_CHECKED. */
const NEWEST_OS = 27;

/** The outer size is in inches. The open lid is as high as the closed MacBook is deep. */
type Row = [id: string, inches: number, size: [width: number, depth: number], os: string, facts: DeviceDetails["facts"]];

const ROWS: Record<DeviceFamily, readonly Row[]> = {
  base: [],
  air: [
    // 122209
    ["macbook-air-13-m4", 13.6, [11.97, 8.46], "27", {}],
  ],
  pro: [
    // 126319
    ["macbook-pro-16-m5-max", 16.2, [14.01, 9.77], "27", {}],
  ],
  mini: [],
};

const DETAILS: ReadonlyMap<string, DeviceDetails> = new Map(
  (Object.keys(ROWS) as DeviceFamily[]).flatMap((family) =>
    ROWS[family].map(([id, inches, [width, depth], os, facts]): [string, DeviceDetails] => [
      id,
      {
        group: "macbook",
        family,
        inches,
        body: { width, height: depth },
        facts,
        os: { name: "macOS", version: os, newest: NEWEST_OS },
        checked: DETAILS_CHECKED,
      },
    ]),
  ),
);

/** The details of a saved model id, or null when it is not a MacBook of the list. */
export const macbookDetails = (modelId: string): DeviceDetails | null => DETAILS.get(modelId) ?? null;

/**
 * The outer width in inches of the widest MacBook there is. The 16 inch ones from the M1 to the M5 are all 14.01 wide (111901, 111838, 117737,
 * 121554, 126319) and the PROLED ones 14.0 (148302).
 */
export const WIDEST_MACBOOK = Math.max(...[...DETAILS.values()].map(({ body }) => body.width));
