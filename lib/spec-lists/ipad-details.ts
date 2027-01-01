/**
 * What the compare page shows of an iPad next to the specs of `ipad.ts`: the drawing, its color and more rows.
 * The page looks it up by the saved model id, so a compare link of any age shows it. Nothing here imports `ipad.ts`:
 * the title reader does not belong in the page's JavaScript.
 * Source: Wikipedia, "List of iPad models" (https://en.wikipedia.org/wiki/List_of_iPad_models), read on DETAILS_CHECKED.
 */
export type IpadFamily = "base" | "air" | "pro" | "mini";

export type IpadDetails = {
  family: IpadFamily;
  /** The real diagonal. */
  inches: number;
  /** Short side first. */
  pixels: readonly [number, number];
  // The rest is text for the page. "None" is an answer too ("Дэмжихгүй"), it never means "not known".
  released: string;
  screenType: string;
  port: string;
  unlock: string;
  pencil: string;
  /** The newest iPadOS (or iOS) it can run: "27", "26.7". */
  os: string;
};

export const DETAILS_CHECKED = "2027-01-01";

/** Apple's newest iPadOS on DETAILS_CHECKED. A new one changes this line and the `os` of every model that gets it. */
const NEWEST_OS = 27;

/** "behind" is one version back: it stopped there last year. */
export function osState(os: string): "newest" | "behind" | "old" {
  const version = parseInt(os, 10);
  return version >= NEWEST_OS ? "newest" : version === NEWEST_OS - 1 ? "behind" : "old";
}

const LCD = "LCD";
/** No air gap between the glass and the picture. */
const LAMINATED = "LCD, laminated";
const LAMINATED_120 = "LCD, laminated, 120 Hz";
const MINI_LED = "mini-LED, 120 Hz";
const OLED = "OLED, 120 Hz";

const PIN_30 = "30-pin";
const LIGHTNING = "Lightning";
const USB_C = "USB-C";
const THUNDERBOLT = "USB-C, Thunderbolt";

const CODE_ONLY = "Зөвхөн код";
const TOUCH_HOME = "Touch ID, Home товч";
const TOUCH_TOP = "Touch ID, дээд товч";
const FACE = "Face ID";

const NO_PENCIL = "Дэмжихгүй";
const PENCIL_1 = "1-р үе";
const PENCIL_1_C = "1-р үе, USB-C";
const PENCIL_2_C = "2-р үе, USB-C";
const PENCIL_PRO_C = "Pro, USB-C";

/** The diagonal with its pixels. */
type Screen = Pick<IpadDetails, "inches" | "pixels">;
const screen = (inches: number, short: number, long: number): Screen => ({ inches, pixels: [short, long] });
const S_7_9_OLD = screen(7.9, 768, 1024);
const S_7_9 = screen(7.9, 1536, 2048);
const S_8_3 = screen(8.3, 1488, 2266);
const S_8_5 = screen(8.5, 1512, 2316);
const S_9_7_OLD = screen(9.7, 768, 1024);
const S_9_7 = screen(9.7, 1536, 2048);
const S_10_2 = screen(10.2, 1620, 2160);
const S_10_5 = screen(10.5, 1668, 2224);
const S_10_9 = screen(10.9, 1640, 2360);
const S_11 = screen(11, 1668, 2388);
const S_11_1 = screen(11.1, 1668, 2420);
const S_12_9 = screen(12.9, 2048, 2732);
const S_13 = screen(13, 2064, 2752);

type Row = [id: string, size: Screen, year: number, month: number, screenType: string, port: string, unlock: string, pencil: string, os: string];

const ROWS: Record<IpadFamily, readonly Row[]> = {
  base: [
    ["ipad-a16", S_10_9, 2025, 3, LCD, USB_C, TOUCH_TOP, PENCIL_1_C, "27"],
    ["ipad-10", S_10_9, 2022, 10, LCD, USB_C, TOUCH_TOP, PENCIL_1_C, "27"],
    ["ipad-9", S_10_2, 2021, 9, LCD, LIGHTNING, TOUCH_HOME, PENCIL_1, "27"],
    ["ipad-8", S_10_2, 2020, 9, LCD, LIGHTNING, TOUCH_HOME, PENCIL_1, "26.7"],
    ["ipad-7", S_10_2, 2019, 9, LCD, LIGHTNING, TOUCH_HOME, PENCIL_1, "18.7"],
    ["ipad-6", S_9_7, 2018, 3, LCD, LIGHTNING, TOUCH_HOME, PENCIL_1, "17.7"],
    ["ipad-5", S_9_7, 2017, 3, LCD, LIGHTNING, TOUCH_HOME, NO_PENCIL, "16.7"],
    ["ipad-4", S_9_7, 2012, 11, LCD, LIGHTNING, CODE_ONLY, NO_PENCIL, "10.3"],
    ["ipad-3", S_9_7, 2012, 3, LCD, PIN_30, CODE_ONLY, NO_PENCIL, "9.3"],
    ["ipad-2", S_9_7_OLD, 2011, 3, LCD, PIN_30, CODE_ONLY, NO_PENCIL, "9.3"],
    ["ipad-1", S_9_7_OLD, 2010, 4, LCD, PIN_30, CODE_ONLY, NO_PENCIL, "5.1"],
  ],
  air: [
    ["ipad-air-11-m4", S_10_9, 2026, 3, LAMINATED, USB_C, TOUCH_TOP, PENCIL_PRO_C, "27"],
    ["ipad-air-13-m4", S_12_9, 2026, 3, LAMINATED, USB_C, TOUCH_TOP, PENCIL_PRO_C, "27"],
    ["ipad-air-11-m3", S_10_9, 2025, 3, LAMINATED, USB_C, TOUCH_TOP, PENCIL_PRO_C, "27"],
    ["ipad-air-13-m3", S_12_9, 2025, 3, LAMINATED, USB_C, TOUCH_TOP, PENCIL_PRO_C, "27"],
    ["ipad-air-11-m2", S_10_9, 2024, 5, LAMINATED, USB_C, TOUCH_TOP, PENCIL_PRO_C, "27"],
    ["ipad-air-13-m2", S_12_9, 2024, 5, LAMINATED, USB_C, TOUCH_TOP, PENCIL_PRO_C, "27"],
    ["ipad-air-5", S_10_9, 2022, 3, LAMINATED, USB_C, TOUCH_TOP, PENCIL_2_C, "27"],
    ["ipad-air-4", S_10_9, 2020, 10, LAMINATED, USB_C, TOUCH_TOP, PENCIL_2_C, "27"],
    ["ipad-air-3", S_10_5, 2019, 3, LAMINATED, LIGHTNING, TOUCH_HOME, PENCIL_1, "26.7"],
    ["ipad-air-2", S_9_7, 2014, 10, LAMINATED, LIGHTNING, TOUCH_HOME, NO_PENCIL, "15.8"],
    ["ipad-air-1", S_9_7, 2013, 11, LCD, LIGHTNING, CODE_ONLY, NO_PENCIL, "12.5"],
  ],
  pro: [
    ["ipad-pro-11-m5", S_11_1, 2025, 10, OLED, THUNDERBOLT, FACE, PENCIL_PRO_C, "27"],
    ["ipad-pro-13-m5", S_13, 2025, 10, OLED, THUNDERBOLT, FACE, PENCIL_PRO_C, "27"],
    ["ipad-pro-11-m4", S_11_1, 2024, 5, OLED, THUNDERBOLT, FACE, PENCIL_PRO_C, "27"],
    ["ipad-pro-13-m4", S_13, 2024, 5, OLED, THUNDERBOLT, FACE, PENCIL_PRO_C, "27"],
    ["ipad-pro-11-m2", S_11, 2022, 10, LAMINATED_120, THUNDERBOLT, FACE, PENCIL_2_C, "27"],
    ["ipad-pro-12-9-m2", S_12_9, 2022, 10, MINI_LED, THUNDERBOLT, FACE, PENCIL_2_C, "27"],
    ["ipad-pro-11-m1", S_11, 2021, 5, LAMINATED_120, THUNDERBOLT, FACE, PENCIL_2_C, "27"],
    ["ipad-pro-12-9-m1", S_12_9, 2021, 5, MINI_LED, THUNDERBOLT, FACE, PENCIL_2_C, "27"],
    ["ipad-pro-11-2020", S_11, 2020, 3, LAMINATED_120, USB_C, FACE, PENCIL_2_C, "27"],
    ["ipad-pro-12-9-2020", S_12_9, 2020, 3, LAMINATED_120, USB_C, FACE, PENCIL_2_C, "27"],
    ["ipad-pro-11-2018", S_11, 2018, 11, LAMINATED_120, USB_C, FACE, PENCIL_2_C, "26.7"],
    ["ipad-pro-12-9-2018", S_12_9, 2018, 11, LAMINATED_120, USB_C, FACE, PENCIL_2_C, "26.7"],
    ["ipad-pro-10-5-2017", S_10_5, 2017, 6, LAMINATED_120, LIGHTNING, TOUCH_HOME, PENCIL_1, "17.7"],
    ["ipad-pro-12-9-2017", S_12_9, 2017, 6, LAMINATED_120, LIGHTNING, TOUCH_HOME, PENCIL_1, "17.7"],
    ["ipad-pro-9-7", S_9_7, 2016, 3, LAMINATED, LIGHTNING, TOUCH_HOME, PENCIL_1, "16.7"],
    ["ipad-pro-12-9-2015", S_12_9, 2015, 11, LAMINATED, LIGHTNING, TOUCH_HOME, PENCIL_1, "16.7"],
  ],
  mini: [
    ["ipad-mini-a20-pro", S_8_5, 2026, 11, "OLED, 60 Hz", USB_C, TOUCH_TOP, PENCIL_PRO_C, "27"],
    ["ipad-mini-a17-pro", S_8_3, 2024, 10, LAMINATED, USB_C, TOUCH_TOP, PENCIL_PRO_C, "27"],
    ["ipad-mini-6", S_8_3, 2021, 9, LAMINATED, USB_C, TOUCH_TOP, PENCIL_2_C, "27"],
    ["ipad-mini-5", S_7_9, 2019, 3, LAMINATED, LIGHTNING, TOUCH_HOME, PENCIL_1, "26.7"],
    ["ipad-mini-4", S_7_9, 2015, 9, LAMINATED, LIGHTNING, TOUCH_HOME, NO_PENCIL, "15.8"],
    ["ipad-mini-3", S_7_9, 2014, 10, LCD, LIGHTNING, TOUCH_HOME, NO_PENCIL, "12.5"],
    ["ipad-mini-2", S_7_9, 2013, 11, LCD, LIGHTNING, CODE_ONLY, NO_PENCIL, "12.5"],
    ["ipad-mini-1", S_7_9_OLD, 2012, 11, LCD, LIGHTNING, CODE_ONLY, NO_PENCIL, "9.3"],
  ],
};

const DETAILS: ReadonlyMap<string, IpadDetails> = new Map(
  (Object.keys(ROWS) as IpadFamily[]).flatMap((family) =>
    ROWS[family].map(([id, size, year, month, screenType, port, unlock, pencil, os]): [string, IpadDetails] => [
      id,
      { family, ...size, released: `${year} оны ${month}-р сар`, screenType, port, unlock, pencil, os },
    ]),
  ),
);

/** The details of a saved model id, or null when it is not an iPad of the list. */
export const ipadDetails = (modelId: string): IpadDetails | null => DETAILS.get(modelId) ?? null;
