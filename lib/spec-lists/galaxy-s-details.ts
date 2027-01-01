import type { DeviceDetails, DeviceFamily, PhoneFacts } from "./details.ts";

/**
 * The Galaxy S phones of `details.ts`, next to the specs of `galaxy-s.ts`, which is not imported here: see `details.ts`.
 * All read on DETAILS_CHECKED. Outer size, weight, Hz, camera, battery (the typical mAh) and water protection:
 * https://www.samsungmobilepress.com/media-assets/galaxy-s26-ultra?tab=specs (same address for each model).
 * Release date, pixels, port, fingerprint reader and newest Android: https://en.wikipedia.org/wiki/Samsung_Galaxy_S26 and .../Samsung_Galaxy_S24.
 * One difference: Samsung gives the S24 168 g with mmWave, which Wikipedia has too, and 167 g without it. The one without is kept: only US
 * models have mmWave.
 */
const DETAILS_CHECKED = "2027-01-01";

/** The newest Android on DETAILS_CHECKED. */
const NEWEST_OS = 17;

/** Samsung calls it Dynamic AMOLED. */
const OLED_120 = "OLED, 120 Hz";

const USB_C = "USB-C";

const IN_SCREEN = "Хурууны хээ, дэлгэцийн доор";

/** The outer size is in mm, as the maker gives it. */
type Row = [id: string, inches: number, size: [width: number, height: number], os: string, facts: PhoneFacts];

const ROWS: Record<DeviceFamily, readonly Row[]> = {
  base: [
    ["galaxy-s24", 6.2, [70.6, 147], "17", { released: [2024, 1], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4000, weight: 167, water: "IP68" }],
  ],
  air: [],
  pro: [
    ["galaxy-s26-ultra", 6.9, [78.1, 163.6], "17", { released: [2026, 3], "screen-type": OLED_120, resolution: [3120, 1440], port: USB_C, unlock: IN_SCREEN, camera: 200, battery: 5000, weight: 214, water: "IP68" }],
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

export const GALAXY_S_IDS: readonly string[] = [...DETAILS.keys()];
