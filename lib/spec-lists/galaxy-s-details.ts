import type { DeviceDetails, DeviceFamily, PhoneFacts } from "./details.ts";

/**
 * The Galaxy S phones of `details.ts`, next to the specs of `galaxy-s.ts`, which is not imported here: see `details.ts`.
 * All read on DETAILS_CHECKED.
 * Samsung: outer size, weight (but see below), screen Hz, main camera, battery (the typical mAh), water protection and, for the S21, S21+ and S21 Ultra, the pixels:
 * https://www.samsungmobilepress.com/media-assets/galaxy-s26-ultra?tab=specs (same address for each model, but galaxy_s21, galaxy_s21_plus and
 * galaxy_s21_fe_5g for those three). Pixels of the S23 Ultra:
 * https://www.samsung.com/ae/business/smartphones/galaxy-s/galaxy-s23-ultra-phantom-black-256gb-sm-s918bzkcmea/
 * Wikipedia: first sale, the other pixels, port, fingerprint reader and newest Android, https://en.wikipedia.org/wiki/Samsung_Galaxy_S21 to
 * .../Samsung_Galaxy_S26, and https://en.wikipedia.org/wiki/Android_version_history for NEWEST_OS.
 * The S23 FE gets Android 17 as its last one, only as a beta so far:
 * https://www.androidheadlines.com/2026/12/samsung-finally-ships-one-ui-9-beta-to-the-galaxy-s23-fe.html
 * Where the sources differ, Samsung is kept:
 * - Pixels of the S23 Ultra: Wikipedia has 3120 x 1440, Samsung 3088 x 1440.
 * - The S26+ page of Samsung says 775.8 mm wide, a typing mistake: Wikipedia has 75.8.
 * The weight is the one without mmWave, the version sold outside the USA. For these five the press kit gives 1 g more, so it is taken from:
 * - S22, S22+, S22 Ultra (167, 195, 228), marked "sub6" there:
 *   https://www.samsung.com/ca/business/smartphones/galaxy-s22-ultra/models/
 * - S23+ and S23 Ultra (195, 233), from a UAE page of Samsung that does not name mmWave:
 *   https://www.samsung.com/ae/support/mobile-devices/what-is-the-display-size-and-dimension-of-different-s23-series-variants/
 * Wikipedia gives the same five, and 1 g more than here for the S24 (168), S24+ (197) and S24 Ultra (233).
 */
const DETAILS_CHECKED = "2027-01-02";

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
    ["galaxy-s21", 6.2, [71.2, 151.7], "15", { released: [2021, 1], "screen-type": OLED_120, resolution: [2400, 1080], port: USB_C, unlock: IN_SCREEN, camera: 12, battery: 4000, weight: 169, water: "IP68" }],
    ["galaxy-s21-plus", 6.7, [75.6, 161.5], "15", { released: [2021, 1], "screen-type": OLED_120, resolution: [2400, 1080], port: USB_C, unlock: IN_SCREEN, camera: 12, battery: 4800, weight: 200, water: "IP68" }],
    ["galaxy-s22", 6.1, [70.6, 146], "16", { released: [2022, 2], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 3700, weight: 167, water: "IP68" }],
    ["galaxy-s22-plus", 6.6, [75.8, 157.4], "16", { released: [2022, 2], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4500, weight: 195, water: "IP68" }],
    ["galaxy-s23", 6.1, [70.9, 146.3], "17", { released: [2023, 2], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 3900, weight: 168, water: "IP68" }],
    ["galaxy-s23-plus", 6.6, [76.2, 157.8], "17", { released: [2023, 2], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4700, weight: 195, water: "IP68" }],
    ["galaxy-s24", 6.2, [70.6, 147], "17", { released: [2024, 1], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4000, weight: 167, water: "IP68" }],
    ["galaxy-s24-plus", 6.7, [75.9, 158.5], "17", { released: [2024, 1], "screen-type": OLED_120, resolution: [3120, 1440], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4900, weight: 196, water: "IP68" }],
    ["galaxy-s25", 6.2, [70.5, 146.9], "17", { released: [2025, 2], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4000, weight: 162, water: "IP68" }],
    ["galaxy-s25-plus", 6.7, [75.8, 158.4], "17", { released: [2025, 2], "screen-type": OLED_120, resolution: [3120, 1440], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4900, weight: 190, water: "IP68" }],
    ["galaxy-s26", 6.3, [71.7, 149.6], "17", { released: [2026, 3], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4300, weight: 167, water: "IP68" }],
    ["galaxy-s26-plus", 6.7, [75.8, 158.4], "17", { released: [2026, 3], "screen-type": OLED_120, resolution: [3120, 1440], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4900, weight: 190, water: "IP68" }],
  ],
  air: [
    ["galaxy-s25-edge", 6.7, [75.6, 158.2], "17", { released: [2025, 5], "screen-type": OLED_120, resolution: [3120, 1440], port: USB_C, unlock: IN_SCREEN, camera: 200, battery: 3900, weight: 163, water: "IP68" }],
  ],
  pro: [
    ["galaxy-s21-ultra", 6.8, [75.6, 165.1], "15", { released: [2021, 1], "screen-type": OLED_120, resolution: [3200, 1440], port: USB_C, unlock: IN_SCREEN, camera: 108, battery: 5000, weight: 227, water: "IP68" }],
    ["galaxy-s22-ultra", 6.8, [77.9, 163.3], "16", { released: [2022, 2], "screen-type": OLED_120, resolution: [3088, 1440], port: USB_C, unlock: IN_SCREEN, camera: 108, battery: 5000, weight: 228, water: "IP68" }],
    ["galaxy-s23-ultra", 6.8, [78.1, 163.4], "17", { released: [2023, 2], "screen-type": OLED_120, resolution: [3088, 1440], port: USB_C, unlock: IN_SCREEN, camera: 200, battery: 5000, weight: 233, water: "IP68" }],
    ["galaxy-s24-ultra", 6.8, [79, 162.3], "17", { released: [2024, 1], "screen-type": OLED_120, resolution: [3120, 1440], port: USB_C, unlock: IN_SCREEN, camera: 200, battery: 5000, weight: 232, water: "IP68" }],
    ["galaxy-s25-ultra", 6.9, [77.6, 162.8], "17", { released: [2025, 2], "screen-type": OLED_120, resolution: [3120, 1440], port: USB_C, unlock: IN_SCREEN, camera: 200, battery: 5000, weight: 218, water: "IP68" }],
    ["galaxy-s26-ultra", 6.9, [78.1, 163.6], "17", { released: [2026, 3], "screen-type": OLED_120, resolution: [3120, 1440], port: USB_C, unlock: IN_SCREEN, camera: 200, battery: 5000, weight: 214, water: "IP68" }],
  ],
  mini: [
    ["galaxy-s21-fe", 6.4, [74.5, 155.7], "16", { released: [2022, 1], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 12, battery: 4500, weight: 177, water: "IP68" }],
    ["galaxy-s23-fe", 6.4, [76.5, 158], "17", { released: [2023, 10], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4500, weight: 209, water: "IP68" }],
    ["galaxy-s24-fe", 6.7, [77.3, 162], "17", { released: [2024, 10], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4700, weight: 213, water: "IP68" }],
    ["galaxy-s25-fe", 6.7, [76.6, 161.3], "17", { released: [2025, 9], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4900, weight: 190, water: "IP68" }],
    ["galaxy-s26-fe", 6.7, [76.9, 161.6], "17", { released: [2026, 9], "screen-type": OLED_120, resolution: [2340, 1080], port: USB_C, unlock: IN_SCREEN, camera: 50, battery: 4900, weight: 193, water: "IP68" }],
  ],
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
