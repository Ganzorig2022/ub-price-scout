import type { DeviceDetails, DeviceFamily, MacBookFacts } from "./details.ts";

/**
 * The MacBooks of `details.ts`, next to the specs of `macbook.ts`, which is not imported here: see `details.ts`.
 * All read on DETAILS_CHECKED. Outer size and facts: the tech specs page of each model, https://support.apple.com/en-us/<number>. The number
 * stands above the entries. Newest macOS: https://en.wikipedia.org/wiki/MacOS_Golden_Gate. Release date, fan and mini-LED:
 * https://en.wikipedia.org/wiki/MacBook_Air_(Apple_silicon) and .../MacBook_Pro_(Apple_silicon).
 */
const DETAILS_CHECKED = "2027-01-01";

/** Apple's newest macOS on DETAILS_CHECKED. */
const NEWEST_OS = 27;

const LCD = "LCD";
const MINI_LED = "mini-LED, 120 Hz";

/** Without the headphone jack: every MacBook has one. In this order a narrow column does not break "USB-C" at its hyphen. */
const PORTS_TB4_X2 = "2 x USB-C (Thunderbolt 4), MagSafe";
const PORTS_TB5_X3 = "3 x USB-C (Thunderbolt 5), HDMI, SDXC, MagSafe";

const TOUCH = "Touch ID";

/** The outer size is in inches. The open lid is as high as the closed MacBook is deep. */
type Row = [id: string, inches: number, size: [width: number, depth: number], os: string, facts: MacBookFacts];

const ROWS: Record<DeviceFamily, readonly Row[]> = {
  base: [],
  air: [
    // 122209
    ["macbook-air-13-m4", 13.6, [11.97, 8.46], "27", { released: [2025, 3], "screen-type": LCD, resolution: [2560, 1664], port: PORTS_TB4_X2, unlock: TOUCH, "battery-hours": 18, weight: 1240, cores: { cpu: [10], gpu: [8, 10] }, fan: false }],
  ],
  pro: [
    // 126319
    ["macbook-pro-16-m5-max", 16.2, [14.01, 9.77], "27", { released: [2026, 3], "screen-type": MINI_LED, resolution: [3456, 2234], port: PORTS_TB5_X3, unlock: TOUCH, "battery-hours": 22, weight: 2150, cores: { cpu: [18], gpu: [32, 40] }, fan: true }],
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

export const MACBOOK_IDS: readonly string[] = [...DETAILS.keys()];

/**
 * The outer width in inches of the widest MacBook there is. The 16 inch ones from the M1 to the M5 are all 14.01 wide (111901, 111838, 117737,
 * 121554, 126319) and the PROLED ones 14.0 (148302).
 */
export const WIDEST_MACBOOK = Math.max(...[...DETAILS.values()].map(({ body }) => body.width));
