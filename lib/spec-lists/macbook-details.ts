import type { DeviceDetails, DeviceFamily, MacBookFacts } from "./details.ts";

/**
 * The MacBooks of `details.ts`, next to the specs of `macbook.ts`, which is not imported here: see `details.ts`.
 * All read on DETAILS_CHECKED. Outer size and facts: the tech specs page of each model, https://support.apple.com/en-us/<number>. The number
 * stands above the entries. Newest macOS: https://en.wikipedia.org/wiki/MacOS_Golden_Gate (every MacBook of the list gets it). Month of the
 * first sale and fan: https://en.wikipedia.org/wiki/MacBook_Air_(Apple_silicon), .../MacBook_Pro_(Apple_silicon) and .../MacBook_Neo.
 * Battery hours are Apple's for video: "video streaming", on the older pages "Apple TV app movie playback".
 * The Neo has Touch ID only with 512 GB: https://www.apple.com/macbook-neo/specs/ and the Wikipedia page.
 */
const DETAILS_CHECKED = "2027-01-02";

/** Apple's newest macOS on DETAILS_CHECKED. */
const NEWEST_OS = 27;

const LCD = "LCD";
const MINI_LED = "mini-LED, 120 Hz";
/** The PROLED XDR display: Apple calls it tandem OLED. */
const OLED = "OLED, 120 Hz";

/**
 * Without the headphone jack: every MacBook has one. In this order a narrow column does not break "USB-C" at its hyphen.
 * "Thunderbolt 3" also stands for what Apple writes as "Thunderbolt / USB 4".
 */
const PORTS_TB3_PLAIN = "2 x USB-C (Thunderbolt 3)";
const PORTS_TB3 = "2 x USB-C (Thunderbolt 3), MagSafe";
const PORTS_TB3_HDMI = "2 x USB-C (Thunderbolt 3), HDMI, SDXC, MagSafe";
const PORTS_TB4_X2 = "2 x USB-C (Thunderbolt 4), MagSafe";
const PORTS_TB4_X3 = "3 x USB-C (Thunderbolt 4), HDMI, SDXC, MagSafe";
const PORTS_TB5_X3 = "3 x USB-C (Thunderbolt 5), HDMI, SDXC, MagSafe";

const TOUCH = "Touch ID";

/** The outer size is in inches. The open lid is as high as the closed MacBook is deep. */
type Row = [id: string, inches: number, size: [width: number, depth: number], os: string, facts: MacBookFacts];

const ROWS: Record<DeviceFamily, readonly Row[]> = {
  base: [],
  air: [
    // 111883
    ["macbook-air-13-m1", 13.3, [11.97, 8.36], "27", { released: [2020, 11], "screen-type": LCD, resolution: [2560, 1600], port: PORTS_TB3_PLAIN, unlock: TOUCH, "battery-hours": 18, weight: 1290, cores: { cpu: [8], gpu: [7, 8] }, fan: false }],
    // 111867, 111346
    ["macbook-air-13-m2", 13.6, [11.97, 8.46], "27", { released: [2022, 7], "screen-type": LCD, resolution: [2560, 1664], port: PORTS_TB3, unlock: TOUCH, "battery-hours": 18, weight: 1240, cores: { cpu: [8], gpu: [8, 10] }, fan: false }],
    ["macbook-air-15-m2", 15.3, [13.4, 9.35], "27", { released: [2023, 6], "screen-type": LCD, resolution: [2880, 1864], port: PORTS_TB3, unlock: TOUCH, "battery-hours": 18, weight: 1510, cores: { cpu: [8], gpu: [10] }, fan: false }],
    // 118551, 118552
    ["macbook-air-13-m3", 13.6, [11.97, 8.46], "27", { released: [2024, 3], "screen-type": LCD, resolution: [2560, 1664], port: PORTS_TB3, unlock: TOUCH, "battery-hours": 18, weight: 1240, cores: { cpu: [8], gpu: [8, 10] }, fan: false }],
    ["macbook-air-15-m3", 15.3, [13.4, 9.35], "27", { released: [2024, 3], "screen-type": LCD, resolution: [2880, 1864], port: PORTS_TB3, unlock: TOUCH, "battery-hours": 18, weight: 1510, cores: { cpu: [8], gpu: [10] }, fan: false }],
    // 122209, 122210
    ["macbook-air-13-m4", 13.6, [11.97, 8.46], "27", { released: [2025, 3], "screen-type": LCD, resolution: [2560, 1664], port: PORTS_TB4_X2, unlock: TOUCH, "battery-hours": 18, weight: 1240, cores: { cpu: [10], gpu: [8, 10] }, fan: false }],
    ["macbook-air-15-m4", 15.3, [13.4, 9.35], "27", { released: [2025, 3], "screen-type": LCD, resolution: [2880, 1864], port: PORTS_TB4_X2, unlock: TOUCH, "battery-hours": 18, weight: 1510, cores: { cpu: [10], gpu: [10] }, fan: false }],
    // 126320, 126321
    ["macbook-air-13-m5", 13.6, [11.97, 8.46], "27", { released: [2026, 3], "screen-type": LCD, resolution: [2560, 1664], port: PORTS_TB4_X2, unlock: TOUCH, "battery-hours": 18, weight: 1230, cores: { cpu: [10], gpu: [8, 10] }, fan: false }],
    ["macbook-air-15-m5", 15.3, [13.4, 9.35], "27", { released: [2026, 3], "screen-type": LCD, resolution: [2880, 1864], port: PORTS_TB4_X2, unlock: TOUCH, "battery-hours": 18, weight: 1510, cores: { cpu: [10], gpu: [10] }, fan: false }],
  ],
  pro: [
    // 111893, 111869
    ["macbook-pro-13-m1", 13.3, [11.97, 8.36], "27", { released: [2020, 11], "screen-type": LCD, resolution: [2560, 1600], port: PORTS_TB3_PLAIN, unlock: TOUCH, "battery-hours": 20, weight: 1400, cores: { cpu: [8], gpu: [8] }, fan: true }],
    ["macbook-pro-13-m2", 13.3, [11.97, 8.36], "27", { released: [2022, 6], "screen-type": LCD, resolution: [2560, 1600], port: PORTS_TB3_PLAIN, unlock: TOUCH, "battery-hours": 20, weight: 1400, cores: { cpu: [8], gpu: [10] }, fan: true }],
    // 111902 (one weight for both chips), 111901
    ["macbook-pro-14-m1-pro", 14.2, [12.31, 8.71], "27", { released: [2021, 10], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 17, weight: 1600, cores: { cpu: [8, 10], gpu: [14, 16] }, fan: true }],
    ["macbook-pro-14-m1-max", 14.2, [12.31, 8.71], "27", { released: [2021, 10], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 17, weight: 1600, cores: { cpu: [10], gpu: [24, 32] }, fan: true }],
    ["macbook-pro-16-m1-pro", 16.2, [14.01, 9.77], "27", { released: [2021, 10], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 21, weight: 2100, cores: { cpu: [10], gpu: [16] }, fan: true }],
    ["macbook-pro-16-m1-max", 16.2, [14.01, 9.77], "27", { released: [2021, 10], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 21, weight: 2200, cores: { cpu: [10], gpu: [24, 32] }, fan: true }],
    // 111340, 111838
    ["macbook-pro-14-m2-pro", 14.2, [12.31, 8.71], "27", { released: [2023, 1], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 18, weight: 1600, cores: { cpu: [10, 12], gpu: [16, 19] }, fan: true }],
    ["macbook-pro-14-m2-max", 14.2, [12.31, 8.71], "27", { released: [2023, 1], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 18, weight: 1630, cores: { cpu: [12], gpu: [30, 38] }, fan: true }],
    ["macbook-pro-16-m2-pro", 16.2, [14.01, 9.77], "27", { released: [2023, 1], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 22, weight: 2150, cores: { cpu: [12], gpu: [19] }, fan: true }],
    ["macbook-pro-16-m2-max", 16.2, [14.01, 9.77], "27", { released: [2023, 1], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 22, weight: 2160, cores: { cpu: [12], gpu: [30, 38] }, fan: true }],
    // 117735, 117736, 117737
    ["macbook-pro-14-m3", 14.2, [12.31, 8.71], "27", { released: [2023, 11], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB3_HDMI, unlock: TOUCH, "battery-hours": 22, weight: 1550, cores: { cpu: [8], gpu: [10] }, fan: true }],
    ["macbook-pro-14-m3-pro", 14.2, [12.31, 8.71], "27", { released: [2023, 11], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 18, weight: 1610, cores: { cpu: [11, 12], gpu: [14, 18] }, fan: true }],
    ["macbook-pro-14-m3-max", 14.2, [12.31, 8.71], "27", { released: [2023, 11], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 18, weight: 1620, cores: { cpu: [14, 16], gpu: [30, 40] }, fan: true }],
    ["macbook-pro-16-m3-pro", 16.2, [14.01, 9.77], "27", { released: [2023, 11], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 22, weight: 2140, cores: { cpu: [12], gpu: [18] }, fan: true }],
    ["macbook-pro-16-m3-max", 16.2, [14.01, 9.77], "27", { released: [2023, 11], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 22, weight: 2160, cores: { cpu: [14, 16], gpu: [30, 40] }, fan: true }],
    // 121552, 121553, 121554
    ["macbook-pro-14-m4", 14.2, [12.31, 8.71], "27", { released: [2024, 11], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 24, weight: 1550, cores: { cpu: [10], gpu: [10] }, fan: true }],
    ["macbook-pro-14-m4-pro", 14.2, [12.31, 8.71], "27", { released: [2024, 11], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 22, weight: 1600, cores: { cpu: [12, 14], gpu: [16, 20] }, fan: true }],
    ["macbook-pro-14-m4-max", 14.2, [12.31, 8.71], "27", { released: [2024, 11], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 18, weight: 1620, cores: { cpu: [14, 16], gpu: [32, 40] }, fan: true }],
    ["macbook-pro-16-m4-pro", 16.2, [14.01, 9.77], "27", { released: [2024, 11], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 24, weight: 2140, cores: { cpu: [14], gpu: [20] }, fan: true }],
    ["macbook-pro-16-m4-max", 16.2, [14.01, 9.77], "27", { released: [2024, 11], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 21, weight: 2150, cores: { cpu: [14, 16], gpu: [32, 40] }, fan: true }],
    // 125405, 126318, 126319
    ["macbook-pro-14-m5", 14.2, [12.31, 8.71], "27", { released: [2025, 10], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 24, weight: 1550, cores: { cpu: [10], gpu: [10] }, fan: true }],
    ["macbook-pro-14-m5-pro", 14.2, [12.31, 8.71], "27", { released: [2026, 3], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 22, weight: 1600, cores: { cpu: [15, 18], gpu: [16, 20] }, fan: true }],
    ["macbook-pro-14-m5-max", 14.2, [12.31, 8.71], "27", { released: [2026, 3], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 20, weight: 1620, cores: { cpu: [18], gpu: [32, 40] }, fan: true }],
    ["macbook-pro-16-m5-pro", 16.2, [14.01, 9.77], "27", { released: [2026, 3], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 24, weight: 2140, cores: { cpu: [18], gpu: [20] }, fan: true }],
    ["macbook-pro-16-m5-max", 16.2, [14.01, 9.77], "27", { released: [2026, 3], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 22, weight: 2150, cores: { cpu: [18], gpu: [32, 40] }, fan: true }],
    // 148301, 148302
    ["macbook-pro-14-m5-pro-proled", 14.2, [12.24, 8.52], "27", { released: [2026, 11], "screen-type": OLED, resolution: [3024, 1986], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 22, weight: 1380, cores: { cpu: [15, 18], gpu: [16, 20] }, fan: true }],
    ["macbook-pro-14-m5-max-proled", 14.2, [12.24, 8.52], "27", { released: [2026, 11], "screen-type": OLED, resolution: [3024, 1986], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 20, weight: 1400, cores: { cpu: [18], gpu: [32, 40] }, fan: true }],
    ["macbook-pro-16-m5-pro-proled", 16.3, [14.0, 9.62], "27", { released: [2026, 11], "screen-type": OLED, resolution: [3472, 2266], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 24, weight: 1820, cores: { cpu: [18], gpu: [20] }, fan: true }],
    ["macbook-pro-16-m5-max-proled", 16.3, [14.0, 9.62], "27", { released: [2026, 11], "screen-type": OLED, resolution: [3472, 2266], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 22, weight: 1840, cores: { cpu: [18], gpu: [32, 40] }, fan: true }],
    // 148300
    ["macbook-pro-14-m6", 14.2, [12.31, 8.71], "27", { released: [2026, 11], "screen-type": MINI_LED, resolution: [3024, 1964], port: PORTS_TB4_X3, unlock: TOUCH, "battery-hours": 24, weight: 1550, cores: { cpu: [12], gpu: [12] }, fan: true }],
  ],
  mini: [
    // 126322
    ["macbook-neo-13-a18-pro", 13, [11.71, 8.12], "27", { released: [2026, 3], "screen-type": LCD, resolution: [2408, 1506], port: "2 x USB-C", unlock: "Touch ID (512 GB)", "battery-hours": 16, weight: 1230, cores: { cpu: [6], gpu: [5] }, fan: false }],
  ],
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

export const MACBOOK_IDS: readonly string[] = [...DETAILS.keys()];

/**
 * The outer width in inches of the widest MacBook there is. The 16 inch ones from the M1 to the M5 are all 14.01 wide (111901, 111838, 117737,
 * 121554, 126319) and the PROLED ones 14.0 (148302).
 */
export const WIDEST_MACBOOK = Math.max(...[...DETAILS.values()].map(({ body }) => body.width));
