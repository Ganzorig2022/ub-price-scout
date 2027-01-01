// The compare page draws an iPad from these facts, so a wrong cell is a wrong picture or a wrong buy.
import assert from "node:assert/strict";
import test from "node:test";
import { ipadDetails, osState } from "../../lib/spec-lists/ipad-details.ts";
import { ipadList } from "../../lib/spec-lists/ipad.ts";

const models = ipadList.models;

test("every saved iPad has details that agree with the list", () => {
  assert.equal(models.length, 46);
  for (const { id, family, screen, year } of models) {
    const details = ipadDetails(id);
    assert.ok(details, id);
    assert.deepEqual([details.family, `${details.inches}"`, parseInt(details.released, 10)], [family, screen, year], id);
  }
});

test("the pixels fit the diagonal: Apple uses only four densities", () => {
  for (const { id } of models) {
    const { pixels: [width, height], inches } = ipadDetails(id);
    const density = Math.hypot(width, height) / inches;
    assert.ok(width < height, id);
    assert.ok([132, 163, 264, 326].some((known) => Math.abs(density / known - 1) < 0.015), `${id}: ${density}`);
  }
});

// Read from https://en.wikipedia.org/wiki/List_of_iPad_models on 2027-01-01.
test("details of iPads that are easy to mix up", () => {
  const facts = (id) => {
    const { pixels, released, screenType, port, unlock, pencil, os } = ipadDetails(id);
    return [released, screenType, pixels.join("x"), port, unlock, pencil, os];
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

test("an id that is no iPad has no details", () => {
  for (const id of ["", "iphone-16", "ipad", "constructor", "__proto__", "toString"]) assert.equal(ipadDetails(id), null, id);
});

test("the iPadOS state: newest, one behind, old", () => {
  assert.deepEqual(["27", "27.3", "26.7", "18.7", "9.3"].map(osState), ["newest", "newest", "behind", "old", "old"]);
});
