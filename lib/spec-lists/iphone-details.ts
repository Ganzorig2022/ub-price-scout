import type { DeviceDetails, DeviceFamily, PhoneFacts } from "./details.ts";

/**
 * The iPhones of `details.ts`, next to the specs of `iphone.ts`, which is not imported here: see `details.ts`.
 * All read on DETAILS_CHECKED. Outer size and facts: https://support.apple.com/en-us/121029 (iPhone 16) and
 * https://www.apple.com/iphone-duo/specs/. Newest iOS: https://en.wikipedia.org/wiki/IOS_27.
 * Release date, battery (Apple gives no mAh) and the 60 Hz of a screen that Apple does not name: the Wikipedia page of the model,
 * https://en.wikipedia.org/wiki/IPhone_16 and .../IPhone_Duo.
 */
const DETAILS_CHECKED = "2027-01-01";

/** Apple's newest iOS on DETAILS_CHECKED. */
const NEWEST_OS = 27;

const OLED_60 = "OLED, 60 Hz";
const OLED_120 = "OLED, 120 Hz";

const USB_C = "USB-C";

const FACE = "Face ID";
const TOUCH_SIDE = "Touch ID, хажуугийн товч";

/** The outer size is in mm, as the maker gives it. */
type Row = [id: string, inches: number, size: [width: number, height: number], os: string, facts: PhoneFacts];

const ROWS: Record<DeviceFamily, readonly Row[]> = {
  base: [
    ["iphone-16", 6.1, [71.6, 147.6], "27", { released: [2024, 9], "screen-type": OLED_60, resolution: [2556, 1179], port: USB_C, unlock: FACE, camera: 48, battery: 3561, weight: 170, water: "IP68" }],
  ],
  air: [],
  pro: [
    // Its size when it is open, as the 7.6 inch screen is. The only iPhone that takes an Apple Pencil, the USB-C one.
    ["iphone-duo", 7.6, [164.6, 117.8], "27", { released: [2026, 10], "screen-type": OLED_120, resolution: [2670, 1878], port: USB_C, unlock: TOUCH_SIDE, camera: 48, battery: 4883, weight: 254, water: "IP68", pencil: "USB-C" }],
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

export const IPHONE_IDS: readonly string[] = [...DETAILS.keys()];

/** The outer width in inches of the widest phone there is, the open iPhone Duo. No Galaxy S is as wide. */
export const WIDEST_PHONE = Math.max(...[...DETAILS.values()].map(({ body }) => body.width));
