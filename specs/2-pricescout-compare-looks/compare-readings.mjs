/**
 * Compares two readings of the facts on the compare page: the facts file (lib/spec-lists/<group>-details.ts) and a second one, made from the
 * sources by somebody who has not seen that file. Exit 0 only when every cell of every model was compared and is equal.
 *
 *   node specs/2-pricescout-compare-looks/compare-readings.mjs <iphone | galaxy-s | macbook | ipad> [reading.json]
 *
 * Without the second argument it reads <group>-reading-b.json next to this script.
 *
 * THE READING. One JSON object. A key is a saved model id of lib/spec-lists/<group>.ts, its value has one key per cell. Every cell must be
 * there: what no source gives is `null`, never left out and never from memory. Other keys ("sources", "note") are ignored.
 *
 *   "iphone-16": {
 *     "inches": 6.1,                 the screen as it is sold, one decimal. Of an iPhone Duo the inner screen
 *     "width": 71.6,                 the outer size in mm, upright. Of an iPhone Duo it is the open one: 164.6 wide, 117.8 high
 *     "height": 147.6,
 *     "os": "27",                    the newest version it gets, as text. Apple: with the number after the point when it has stopped ("18.7").
 *                                    Android: only the main version ("17")
 *     "released": [2024, 9],         year and month of the first sale, not of the announcement
 *     "screen-type": "OLED, 60 Hz",  "LCD" (that is 60 Hz) | "mini-LED, 120 Hz" | "OLED, 60 Hz" | "OLED, 120 Hz". The highest Hz. AMOLED is OLED
 *     "resolution": [2556, 1179],    pixels, the long side first
 *     "port": "USB-C",               "USB-C" | "Lightning"
 *     "unlock": "Face ID",           "Face ID" | "Touch ID, Home товч" (in the home button) | "Touch ID, хажуугийн товч" (in the side button) |
 *                                    "Хурууны хээ, дэлгэцийн доор" (a Galaxy with the fingerprint reader under the screen)
 *     "weight": 170,                 grams. Two weights: the one without mmWave
 *     "camera": 48,                  megapixels of the main (wide) camera
 *     "battery": 3561,               mAh, the typical value
 *     "water": "IP68",               the IP number, or false when the maker gives no protection
 *     "pencil": false                only in the group iphone: false, or the Apple Pencil it takes ("USB-C")
 *   }
 *   "macbook-air-13-m4": {
 *     "inches": 13.6, "width": 11.97, "depth": 8.46,     in inches, as Apple gives them
 *     "os", "released", "resolution"                     as above
 *     "screen-type"                                      as above. Liquid Retina is "LCD", Liquid Retina XDR is "mini-LED, 120 Hz"
 *     "port": "2 x USB-C (Thunderbolt 4), MagSafe",    every kind once, in any order, with "<count> x " from two on, without the headphone
 *                                                        jack: "USB-C (Thunderbolt 3)" (also for "Thunderbolt / USB 4") | "USB-C (Thunderbolt 4)" |
 *                                                        "USB-C (Thunderbolt 5)" | "USB-C" (no Thunderbolt) | "HDMI" | "SDXC" | "MagSafe"
 *     "unlock": "Touch ID",                              "Touch ID" | "Touch ID (512 GB)" when only that version has it
 *     "weight": 1240,                                    grams, from Apple's kg
 *     "battery-hours": 18,                               Apple's hours of video (streaming or movie playback), not of web
 *     "cores": { "cpu": [10], "gpu": [8, 10] },          every count this model is sold with, the smallest first
 *     "fan": false                                       true or false
 *   }
 *   "ipad-air-5": { "weight": 461 }                      grams, the Wi-Fi model. Nothing else is compared
 */
import { realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { deviceDetails } from "../../lib/spec-lists/details.ts";
import { GALAXY_S_IDS } from "../../lib/spec-lists/galaxy-s-details.ts";
import { ipadList } from "../../lib/spec-lists/ipad.ts";
import { IPHONE_IDS } from "../../lib/spec-lists/iphone-details.ts";
import { MACBOOK_IDS } from "../../lib/spec-lists/macbook-details.ts";

const IDS = new Map([["iphone", IPHONE_IDS], ["galaxy-s", GALAXY_S_IDS], ["macbook", MACBOOK_IDS], ["ipad", ipadList.models.map(({ id }) => id)]]);

const COMMON = ["released", "screen-type", "resolution", "port", "unlock", "weight"];
const round = (number) => Math.round(number * 100) / 100;

/** The cells of one model of the facts file, in the form of a reading. */
export function cellsOf({ group, inches, body: { width, height }, os, facts }) {
  const pick = (...keys) => Object.fromEntries(keys.map((key) => [key, facts[key]]));
  if (group === "ipad") return pick("weight");
  if (group === "macbook") return { inches, width: round(width), depth: round(height), os: os.version, ...pick(...COMMON, "battery-hours", "cores", "fan") };
  const phone = { inches, width: round(width * 25.4), height: round(height * 25.4), os: os.version, ...pick(...COMMON, "camera", "battery", "water") };
  return group === "iphone" ? { ...phone, pencil: facts.pencil ?? false } : phone;
}

export const factsOf = (group) => Object.fromEntries(IDS.get(group).map((id) => [id, cellsOf(deviceDetails(id))]));

/** One text for values that mean the same. */
function normal(key, value) {
  if (key === "os" && typeof value === "number") return normal(key, String(value));
  if (key === "port" && typeof value === "string") return JSON.stringify(value.split(",").map((port) => port.trim()).sort());
  if (key === "cores" && value) return JSON.stringify([value.cpu, value.gpu]);
  return JSON.stringify(value);
}

const shown = (value) => (value === undefined ? "nothing" : JSON.stringify(value));

/** Both are `{ id: { cell: value } }`. A cell that is missing on a side is a difference, also when it is missing on both. */
export function compareReadings(facts, reading) {
  const differences = [];
  let cells = 0;
  for (const [id, mine] of Object.entries(facts)) {
    const other = Object.hasOwn(reading, id) ? reading[id] : null;
    if (!other) {
      differences.push(`${id}: not in the reading`);
      continue;
    }
    for (const [key, value] of Object.entries(mine)) {
      cells += 1;
      if (value === undefined || other[key] === undefined || normal(key, value) !== normal(key, other[key])) differences.push(`${id} ${key}: facts ${shown(value)}, reading ${shown(other[key])}`);
    }
  }
  for (const id of Object.keys(reading)) if (!Object.hasOwn(facts, id)) differences.push(`${id}: not in the facts file`);
  return { cells, differences };
}

async function main([group, path]) {
  if (!IDS.has(group)) throw new Error(`Name a group: ${[...IDS.keys()].join(", ")}`);
  const file = path ?? fileURLToPath(new URL(`${group}-reading-b.json`, import.meta.url));
  const reading = JSON.parse(await readFile(file, "utf8"));
  if (!reading || typeof reading !== "object" || Array.isArray(reading)) throw new Error(`${file} is not an object of models`);
  const facts = factsOf(group);
  const { cells, differences } = compareReadings(facts, reading);
  for (const difference of differences) console.log(difference);
  console.log(`${group}: ${Object.keys(facts).length} models in the facts file, ${Object.keys(reading).length} in the reading, ${cells} cells compared, ${differences.length} differences`);
  if (!cells) throw new Error("Nothing was compared");
  if (differences.length) process.exitCode = 1;
}

// The real path: through a link the two would differ, and the script would end with 0 without comparing.
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
