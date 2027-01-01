import type { DeviceDetails, DeviceFamily } from "./details.ts";

/**
 * The iPhones of `details.ts`, next to the specs of `iphone.ts`, which is not imported here: see `details.ts`.
 * Outer size: https://support.apple.com/en-us/121029 (iPhone 16) and https://www.apple.com/iphone-duo/specs/, read on DETAILS_CHECKED.
 * Newest iOS: https://en.wikipedia.org/wiki/IOS_27, read on DETAILS_CHECKED.
 */
const DETAILS_CHECKED = "2027-01-01";

/** Apple's newest iOS on DETAILS_CHECKED. */
const NEWEST_OS = 27;

/** The outer size is in mm, as the maker gives it. */
type Row = [id: string, inches: number, size: [width: number, height: number], os: string, facts: DeviceDetails["facts"]];

const ROWS: Record<DeviceFamily, readonly Row[]> = {
  base: [
    ["iphone-16", 6.1, [71.6, 147.6], "27", {}],
  ],
  air: [],
  pro: [
    // Its size when it is open, as the 7.6 inch screen is.
    ["iphone-duo", 7.6, [164.6, 117.8], "27", {}],
  ],
  mini: [],
};

const DETAILS: ReadonlyMap<string, DeviceDetails> = new Map(
  (Object.keys(ROWS) as DeviceFamily[]).flatMap((family) =>
    ROWS[family].map(([id, inches, [width, height], os, facts]): [string, DeviceDetails] => [
      id,
      {
        group: "iphone",
        family,
        inches,
        body: { width: width / 25.4, height: height / 25.4 },
        facts,
        os: { name: "iOS", version: os, newest: NEWEST_OS },
        checked: DETAILS_CHECKED,
      },
    ]),
  ),
);

/** The details of a saved model id, or null when it is not an iPhone of the list. */
export const iphoneDetails = (modelId: string): DeviceDetails | null => DETAILS.get(modelId) ?? null;

/** The outer width in inches of the widest phone there is, the open iPhone Duo. No Galaxy S is as wide. */
export const WIDEST_PHONE = Math.max(...[...DETAILS.values()].map(({ body }) => body.width));
