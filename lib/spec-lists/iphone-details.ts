import type { DeviceDetails, DeviceFamily, PhoneFacts } from "./details.ts";

/**
 * The iPhones of `details.ts`, next to the specs of `iphone.ts`, which is not imported here: see `details.ts`.
 * All read on DETAILS_CHECKED. Outer size, weight, screen, port, unlock, main camera and water: the tech specs page of each model,
 * https://support.apple.com/en-us/<number>. The number stands above the entries. Newest iOS: https://en.wikipedia.org/wiki/IOS_27.
 * First sale and battery (Apple gives no mAh): the Wikipedia page of the model, such as https://en.wikipedia.org/wiki/IPhone_16.
 * The 60 Hz of a screen that Apple does not name: https://en.wikipedia.org/wiki/List_of_iPhone_models.
 * iPhone 17 Pro, 17 Pro Max, 18 Pro and 18 Pro Max: the version with a physical SIM. The eSIM only one has a bigger battery.
 * The US page of the 17 Pro and 17 Pro Max gives the weight of the eSIM only one (206 and 233 g), so theirs is from .../en-gb/<number>.
 * The US pages of the iPhone 12 and 13 models give the weight with mmWave, which only the US has, so theirs is from .../fr-fr/<number>.
 * There Apple gives 174 g for the iPhone 13, the same as with mmWave. Its en-gb and ja-jp pages give 173 g, which is here.
 * Other differences: the iPhone 17e is 169 g in en-us and ja-jp (here), 170 g in en-gb, de-de and fr-fr. The battery of the iPhone 13 is
 * 3227 mAh on its own Wikipedia page and in the list (here), 3240 mAh on the page of the iPhone 14.
 */
const DETAILS_CHECKED = "2027-01-02";

/** Apple's newest iOS on DETAILS_CHECKED. */
const NEWEST_OS = 27;

const LCD = "LCD";
const OLED_60 = "OLED, 60 Hz";
const OLED_120 = "OLED, 120 Hz";

const USB_C = "USB-C";
const LIGHTNING = "Lightning";

const FACE = "Face ID";
const TOUCH_HOME = "Touch ID, Home товч";
const TOUCH_SIDE = "Touch ID, хажуугийн товч";

/** The outer size is in mm, as the maker gives it. */
type Row = [id: string, inches: number, size: [width: number, height: number], os: string, facts: PhoneFacts];

const ROWS: Record<DeviceFamily, readonly Row[]> = {
  base: [
    // 111876
    ["iphone-12", 6.1, [71.5, 146.7], "27", { released: [2020, 10], "screen-type": OLED_60, resolution: [2532, 1170], port: LIGHTNING, unlock: FACE, camera: 12, battery: 2815, weight: 162, water: "IP68" }],
    // 111872
    ["iphone-13", 6.1, [71.5, 146.7], "27", { released: [2021, 9], "screen-type": OLED_60, resolution: [2532, 1170], port: LIGHTNING, unlock: FACE, camera: 12, battery: 3227, weight: 173, water: "IP68" }],
    // 111850
    ["iphone-14", 6.1, [71.5, 146.7], "27", { released: [2022, 9], "screen-type": OLED_60, resolution: [2532, 1170], port: LIGHTNING, unlock: FACE, camera: 12, battery: 3279, weight: 172, water: "IP68" }],
    // 111854
    ["iphone-14-plus", 6.7, [78.1, 160.8], "27", { released: [2022, 10], "screen-type": OLED_60, resolution: [2778, 1284], port: LIGHTNING, unlock: FACE, camera: 12, battery: 4325, weight: 203, water: "IP68" }],
    // 111831
    ["iphone-15", 6.1, [71.6, 147.6], "27", { released: [2023, 9], "screen-type": OLED_60, resolution: [2556, 1179], port: USB_C, unlock: FACE, camera: 48, battery: 3349, weight: 171, water: "IP68" }],
    // 111830
    ["iphone-15-plus", 6.7, [77.8, 160.9], "27", { released: [2023, 9], "screen-type": OLED_60, resolution: [2796, 1290], port: USB_C, unlock: FACE, camera: 48, battery: 4383, weight: 201, water: "IP68" }],
    // 121029
    ["iphone-16", 6.1, [71.6, 147.6], "27", { released: [2024, 9], "screen-type": OLED_60, resolution: [2556, 1179], port: USB_C, unlock: FACE, camera: 48, battery: 3561, weight: 170, water: "IP68" }],
    // 121030
    ["iphone-16-plus", 6.7, [77.8, 160.9], "27", { released: [2024, 9], "screen-type": OLED_60, resolution: [2796, 1290], port: USB_C, unlock: FACE, camera: 48, battery: 4674, weight: 199, water: "IP68" }],
    // 125089
    ["iphone-17", 6.3, [71.5, 149.6], "27", { released: [2025, 9], "screen-type": OLED_120, resolution: [2622, 1206], port: USB_C, unlock: FACE, camera: 48, battery: 3692, weight: 177, water: "IP68" }],
  ],
  air: [
    // 125092
    ["iphone-air", 6.5, [74.7, 156.2], "27", { released: [2025, 9], "screen-type": OLED_120, resolution: [2736, 1260], port: USB_C, unlock: FACE, camera: 48, battery: 3149, weight: 165, water: "IP68" }],
  ],
  pro: [
    // 111875
    ["iphone-12-pro", 6.1, [71.5, 146.7], "27", { released: [2020, 10], "screen-type": OLED_60, resolution: [2532, 1170], port: LIGHTNING, unlock: FACE, camera: 12, battery: 2815, weight: 187, water: "IP68" }],
    // 111874
    ["iphone-12-pro-max", 6.7, [78.1, 160.8], "27", { released: [2020, 11], "screen-type": OLED_60, resolution: [2778, 1284], port: LIGHTNING, unlock: FACE, camera: 12, battery: 3687, weight: 226, water: "IP68" }],
    // 111871
    ["iphone-13-pro", 6.1, [71.5, 146.7], "27", { released: [2021, 9], "screen-type": OLED_120, resolution: [2532, 1170], port: LIGHTNING, unlock: FACE, camera: 12, battery: 3095, weight: 203, water: "IP68" }],
    // 111870
    ["iphone-13-pro-max", 6.7, [78.1, 160.8], "27", { released: [2021, 9], "screen-type": OLED_120, resolution: [2778, 1284], port: LIGHTNING, unlock: FACE, camera: 12, battery: 4352, weight: 238, water: "IP68" }],
    // 111849
    ["iphone-14-pro", 6.1, [71.5, 147.5], "27", { released: [2022, 9], "screen-type": OLED_120, resolution: [2556, 1179], port: LIGHTNING, unlock: FACE, camera: 48, battery: 3200, weight: 206, water: "IP68" }],
    // 111846
    ["iphone-14-pro-max", 6.7, [77.6, 160.7], "27", { released: [2022, 9], "screen-type": OLED_120, resolution: [2796, 1290], port: LIGHTNING, unlock: FACE, camera: 48, battery: 4323, weight: 240, water: "IP68" }],
    // 111829
    ["iphone-15-pro", 6.1, [70.6, 146.6], "27", { released: [2023, 9], "screen-type": OLED_120, resolution: [2556, 1179], port: USB_C, unlock: FACE, camera: 48, battery: 3274, weight: 187, water: "IP68" }],
    // 111828
    ["iphone-15-pro-max", 6.7, [76.7, 159.9], "27", { released: [2023, 9], "screen-type": OLED_120, resolution: [2796, 1290], port: USB_C, unlock: FACE, camera: 48, battery: 4422, weight: 221, water: "IP68" }],
    // 121031
    ["iphone-16-pro", 6.3, [71.5, 149.6], "27", { released: [2024, 9], "screen-type": OLED_120, resolution: [2622, 1206], port: USB_C, unlock: FACE, camera: 48, battery: 3582, weight: 199, water: "IP68" }],
    // 121032
    ["iphone-16-pro-max", 6.9, [77.6, 163], "27", { released: [2024, 9], "screen-type": OLED_120, resolution: [2868, 1320], port: USB_C, unlock: FACE, camera: 48, battery: 4685, weight: 227, water: "IP68" }],
    // 125090
    ["iphone-17-pro", 6.3, [71.9, 150], "27", { released: [2025, 9], "screen-type": OLED_120, resolution: [2622, 1206], port: USB_C, unlock: FACE, camera: 48, battery: 3988, weight: 204, water: "IP68" }],
    // 125091
    ["iphone-17-pro-max", 6.9, [78, 163.4], "27", { released: [2025, 9], "screen-type": OLED_120, resolution: [2868, 1320], port: USB_C, unlock: FACE, camera: 48, battery: 4823, weight: 231, water: "IP68" }],
    // 148590
    ["iphone-18-pro", 6.3, [71.9, 150], "27", { released: [2026, 9], "screen-type": OLED_120, resolution: [2622, 1206], port: USB_C, unlock: FACE, camera: 48, battery: 4056, weight: 211, water: "IP68" }],
    // 148591
    ["iphone-18-pro-max", 6.9, [78, 163.4], "27", { released: [2026, 9], "screen-type": OLED_120, resolution: [2868, 1320], port: USB_C, unlock: FACE, camera: 48, battery: 5391, weight: 249, water: "IP68" }],
    // 148588. Its size when it is open, as the 7.6 inch screen is. The only iPhone that takes an Apple Pencil, the USB-C one.
    ["iphone-duo", 7.6, [164.6, 117.8], "27", { released: [2026, 10], "screen-type": OLED_120, resolution: [2670, 1878], port: USB_C, unlock: TOUCH_SIDE, camera: 48, battery: 4883, weight: 254, water: "IP68", pencil: "USB-C" }],
  ],
  mini: [
    // 111877
    ["iphone-12-mini", 5.4, [64.2, 131.5], "27", { released: [2020, 11], "screen-type": OLED_60, resolution: [2340, 1080], port: LIGHTNING, unlock: FACE, camera: 12, battery: 2227, weight: 133, water: "IP68" }],
    // 111873
    ["iphone-13-mini", 5.4, [64.2, 131.5], "27", { released: [2021, 9], "screen-type": OLED_60, resolution: [2340, 1080], port: LIGHTNING, unlock: FACE, camera: 12, battery: 2406, weight: 140, water: "IP68" }],
    // 111866
    ["iphone-se-2022", 4.7, [67.3, 138.4], "27", { released: [2022, 3], "screen-type": LCD, resolution: [1334, 750], port: LIGHTNING, unlock: TOUCH_HOME, camera: 12, battery: 2018, weight: 144, water: "IP67" }],
    // 122208
    ["iphone-16e", 6.1, [71.5, 146.7], "27", { released: [2025, 2], "screen-type": OLED_60, resolution: [2532, 1170], port: USB_C, unlock: FACE, camera: 48, battery: 4005, weight: 167, water: "IP68" }],
    // 126470
    ["iphone-17e", 6.1, [71.5, 146.7], "27", { released: [2026, 3], "screen-type": OLED_60, resolution: [2532, 1170], port: USB_C, unlock: FACE, camera: 48, battery: 4005, weight: 169, water: "IP68" }],
  ],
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
