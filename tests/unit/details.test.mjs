// The phones and MacBooks of the compare page: what is drawn, in which color, to which scale, and the text of the facts.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { columnInches, deviceDetails, factText } from "../../lib/spec-lists/details.ts";
import { galaxySList } from "../../lib/spec-lists/galaxy-s.ts";
import { iphoneList } from "../../lib/spec-lists/iphone.ts";
import { macbookList } from "../../lib/spec-lists/macbook.ts";

const MM = 25.4;
// Outer sizes read on 2027-01-01 from the pages named in each details file.
const SAMPLES = [
  [iphoneList, "iphone-duo", "pro", 164.6 / MM, 117.8 / MM, "iOS", 27],
  [iphoneList, "iphone-16", "base", 71.6 / MM, 147.6 / MM, "iOS", 27],
  [galaxySList, "galaxy-s26-ultra", "pro", 78.1 / MM, 163.6 / MM, "Android", 17],
  [galaxySList, "galaxy-s24", "base", 70.6 / MM, 147 / MM, "Android", 17],
  [macbookList, "macbook-pro-16-m5-max", "pro", 14.01, 9.77, "macOS", 27],
  [macbookList, "macbook-air-13-m4", "air", 11.97, 8.46, "macOS", 27],
];

test("a phone and a MacBook have details that agree with the saved list", () => {
  for (const [{ group, models }, id, family, width, height, system, newest] of SAMPLES) {
    const details = deviceDetails(id);
    assert.ok(details, id);
    assert.deepEqual([details.group, details.family, `${details.inches}"`], [group, family, models.find((model) => model.id === id).screen], id);
    assert.deepEqual([details.body.width, details.body.height].map((inches) => inches.toFixed(2)), [width, height].map((inches) => inches.toFixed(2)), id);
    assert.deepEqual([details.os.name, details.os.version, details.os.newest, details.checked], [system, String(newest), newest, group === "macbook" || group === "iphone" ? "2027-01-02" : "2027-01-01"], id);
  }
});

test("every fact has one text form, whichever group it is from", () => {
  const text = (key, value, id = "iphone-16") => factText({ ...deviceDetails(id), facts: { [key]: value } }, key);
  const table = [
    ["released", [2024, 9], "2024 оны 9-р сар"], ["resolution", [2556, 1179], "2556 x 1179"],
    // The iPads have these two as text.
    ["released", "2022 оны 3-р сар", "2022 оны 3-р сар"], ["resolution", "2360 x 1640", "2360 x 1640"],
    ["camera", 48, "48 MP"], ["battery", 3561, "3561 мАч"], ["battery-hours", 24, "24 цаг хүртэл"],
    ["weight", 170, "170 г"], ["weight", 999, "999 г"], ["weight", 1000, "1.00 кг"], ["weight", 1240, "1.24 кг"], ["weight", 2100, "2.10 кг"],
    ["water", "IP68", "IP68"], ["water", false, "Байхгүй"],
    ["cores", { cpu: [10], gpu: [8] }, "10 / 8"], ["cores", { cpu: [8], gpu: [7, 8] }, "8 / 7-8"], ["cores", { cpu: [14, 16], gpu: [32, 40] }, "14-16 / 32-40"],
    ["fan", true, "Сэнстэй"], ["fan", false, "Сэнсгүй"], ["pencil", false, "Дэмжихгүй"], ["pencil", "USB-C", "USB-C"],
  ];
  for (const [key, value, expected] of table) assert.equal(text(key, value), expected, `${key} ${JSON.stringify(value)}`);
});

test("a fact that nobody saved has no text, but one that is true for the whole group has", () => {
  const empty = (id) => ["pencil", "fan", "camera", "weight"].map((key) => factText({ ...deviceDetails(id), facts: {} }, key));
  assert.deepEqual(empty("iphone-16"), ["Дэмжихгүй", "Сэнсгүй", undefined, undefined]);
  assert.deepEqual(empty("galaxy-s24"), ["Дэмжихгүй", "Сэнсгүй", undefined, undefined]);
  assert.deepEqual(empty("macbook-air-13-m4"), ["Дэмжихгүй", undefined, undefined, undefined]);
  assert.deepEqual(empty("ipad-air-5"), [undefined, "Сэнсгүй", undefined, undefined]);
  // `null` is "looked for and not found".
  assert.equal(factText({ ...deviceDetails("iphone-16"), facts: { battery: null } }, "battery"), undefined);
});

test("the biggest group of a compare sets the scale, whichever of its models is there", () => {
  const scale = (...ids) => columnInches(ids.map(deviceDetails)).toFixed(2);
  const duo = (164.6 / MM).toFixed(2);
  assert.equal(scale("iphone-16", "galaxy-s24"), duo);
  assert.equal(scale("galaxy-s24", "galaxy-s26-ultra"), duo);
  assert.equal(scale("iphone-duo", "iphone-16"), duo);
  // The screen of the 13 inch iPad is 7.80 wide, with 0.35 of frame on both sides.
  assert.equal(scale("ipad-mini-5", "ipad-2"), "8.50");
  assert.equal(scale("iphone-duo", "ipad-mini-5"), "8.50");
  assert.equal(scale("macbook-air-13-m4", "iphone-16"), "14.01");
  assert.equal(scale("ipad-pro-13-m5", "galaxy-s24", "macbook-air-13-m4"), "14.01");
});

test("no title reader comes into the page with the details", async () => {
  const folder = new URL("../../lib/spec-lists/", import.meta.url);
  const files = (await readdir(folder)).filter((file) => /^(?:.+-)?details\.ts$/.test(file));
  assert.equal(files.length, 5);
  for (const file of files) {
    const source = await readFile(new URL(file, folder), "utf8");
    const imported = [...source.matchAll(/^import (?!type )[^;]*from "([^"]+)"/gm)].map(([, name]) => name);
    assert.deepEqual(imported.filter((name) => !name.endsWith("-details.ts")), [], file);
  }
});
