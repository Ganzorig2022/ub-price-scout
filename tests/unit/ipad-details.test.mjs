// The compare page draws an iPad from these facts, so a wrong cell is a wrong picture or a wrong buy.
import assert from "node:assert/strict";
import test from "node:test";
import { deviceDetails, osState } from "../../lib/spec-lists/details.ts";
import { ipadList } from "../../lib/spec-lists/ipad.ts";

const models = ipadList.models;
/** "2360 x 1640" as numbers, short side first. */
const pixels = ({ facts }) => facts.resolution.split(" x ").map(Number).reverse();

test("every saved iPad has details that agree with the list", () => {
  assert.equal(models.length, 46);
  for (const { id, family, screen, year } of models) {
    const details = deviceDetails(id);
    assert.ok(details, id);
    assert.deepEqual([details.group, details.family, `${details.inches}"`, parseInt(details.facts.released, 10)], ["ipad", family, screen, year], id);
  }
});

test("the pixels fit the diagonal: Apple uses only four densities", () => {
  for (const { id } of models) {
    const details = deviceDetails(id);
    const [width, height] = pixels(details);
    const density = Math.hypot(width, height) / details.inches;
    assert.ok(width < height, id);
    assert.ok([132, 163, 264, 326].some((known) => Math.abs(density / known - 1) < 0.015), `${id}: ${density}`);
  }
});

test("one iPad in the shape of all devices", () => {
  const { body, ...details } = deviceDetails("ipad-air-3");
  assert.deepEqual(details, {
    group: "ipad",
    family: "air",
    inches: 10.5,
    facts: { released: "2019 оны 3-р сар", "screen-type": "LCD, laminated", resolution: "2224 x 1668", port: "Lightning", unlock: "Touch ID, Home товч", pencil: "1-р үе", weight: 456 },
    os: { name: "iPadOS", version: "26.7", newest: 27 },
    checked: "2027-01-01",
  });
  // A 3:4 screen of 6.3 x 8.4 inches with 0.35 of frame on each side.
  assert.deepEqual([body.width.toFixed(2), body.height.toFixed(2)], ["7.00", "9.10"]);
});

test("every saved iPad has a weight, in grams", () => {
  for (const { id } of models) {
    const { weight } = deviceDetails(id).facts;
    // The smallest mini is about 250 g, the first 13-inch Pro about 710 g. One digit too many or too few is outside.
    assert.ok(typeof weight === "number" && weight >= 250 && weight <= 750, `${id}: ${weight}`);
  }
});

// Read from https://en.wikipedia.org/wiki/List_of_iPad_models on 2027-01-01.
test("details of iPads that are easy to mix up", () => {
  const facts = (id) => {
    const details = deviceDetails(id);
    const { released, "screen-type": screenType, port, unlock, pencil } = details.facts;
    return [released, screenType, pixels(details).join("x"), port, unlock, pencil, details.os.version];
  };
  const table = {
    "ipad-1": ["2010 оны 4-р сар", "LCD", "768x1024", "30-pin", "Зөвхөн код", "Дэмжихгүй", "5.1"],
    "ipad-8": ["2020 оны 9-р сар", "LCD", "1620x2160", "Lightning", "Touch ID, Home товч", "1-р үе", "26.7"],
    "ipad-10": ["2022 оны 10-р сар", "LCD", "1640x2360", "USB-C", "Touch ID, дээд товч", "1-р үе, USB-C", "27"],
    "ipad-air-1": ["2013 оны 11-р сар", "LCD", "1536x2048", "Lightning", "Зөвхөн код", "Дэмжихгүй", "12.5"],
    "ipad-air-13-m2": ["2024 оны 5-р сар", "LCD, laminated", "2048x2732", "USB-C", "Touch ID, дээд товч", "Pro, USB-C", "27"],
    // Only the large one of these two has the mini-LED screen.
    "ipad-pro-11-m1": ["2021 оны 5-р сар", "LCD, laminated, 120 Hz", "1668x2388", "USB-C, Thunderbolt", "Face ID", "2-р үе, USB-C", "27"],
    "ipad-pro-12-9-m1": ["2021 оны 5-р сар", "mini-LED, 120 Hz", "2048x2732", "USB-C, Thunderbolt", "Face ID", "2-р үе, USB-C", "27"],
    "ipad-pro-12-9-2018": ["2018 оны 11-р сар", "LCD, laminated, 120 Hz", "2048x2732", "USB-C", "Face ID", "2-р үе, USB-C", "26.7"],
    "ipad-pro-13-m5": ["2025 оны 10-р сар", "OLED, 120 Hz", "2064x2752", "USB-C, Thunderbolt", "Face ID", "Pro, USB-C", "27"],
    "ipad-mini-a20-pro": ["2026 оны 11-р сар", "OLED, 60 Hz", "1512x2316", "USB-C", "Touch ID, дээд товч", "Pro, USB-C", "27"],
    "ipad-mini-3": ["2014 оны 10-р сар", "LCD", "1536x2048", "Lightning", "Touch ID, Home товч", "Дэмжихгүй", "12.5"],
  };
  for (const [id, expected] of Object.entries(table)) assert.deepEqual(facts(id), expected, id);
});

test("an id that is in no list has no details", () => {
  for (const id of [undefined, null, 5, {}, "", "iphone-99", "ipad", "constructor", "__proto__", "toString"]) assert.equal(deviceDetails(id), null, String(id));
});

test("the state of a system: newest, one behind, old", () => {
  const states = (newest, versions) => versions.map((version) => osState({ name: "", version, newest }));
  assert.deepEqual(states(27, ["27", "27.3", "26.7", "18.7", "9.3"]), ["newest", "newest", "behind", "old", "old"]);
  // Each system has its own newest version.
  assert.deepEqual(states(17, ["17", "16", "15"]), ["newest", "behind", "old"]);
});
