// The phones and MacBooks of the compare page: what is drawn, in which color, and to which scale.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { columnInches, deviceDetails } from "../../lib/spec-lists/details.ts";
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
    assert.deepEqual([details.os.name, details.os.version, details.os.newest, details.checked], [system, String(newest), newest, "2027-01-01"], id);
  }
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
