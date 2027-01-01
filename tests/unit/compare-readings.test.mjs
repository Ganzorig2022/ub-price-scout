// The second reading of the facts is worth something only when the script that compares it cannot pass by accident.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { cellsOf, compareReadings, factsOf } from "../../specs/2-pricescout-compare-looks/compare-readings.mjs";
import { deviceDetails } from "../../lib/spec-lists/details.ts";

const SCRIPT = fileURLToPath(new URL("../../specs/2-pricescout-compare-looks/compare-readings.mjs", import.meta.url));
const copy = (value) => JSON.parse(JSON.stringify(value));

test("equal readings have no difference, and the cells are counted", () => {
  for (const [group, perModel] of [["iphone", 14], ["galaxy-s", 13], ["macbook", 13]]) {
    const facts = factsOf(group);
    const models = Object.keys(facts).length;
    assert.ok(models >= 2, group);
    assert.deepEqual(compareReadings(facts, copy(facts)), { cells: models * perModel, differences: [] }, group);
  }
});

test("the cells are raw values in the units of the sources", () => {
  assert.deepEqual(cellsOf(deviceDetails("iphone-16")), {
    inches: 6.1, width: 71.6, height: 147.6, os: "27", released: [2024, 9], "screen-type": "OLED, 60 Hz", resolution: [2556, 1179], port: "USB-C", unlock: "Face ID", weight: 170,
    camera: 48, battery: 3561, water: "IP68", pencil: false,
  });
  const { width, depth, weight, cores, fan } = cellsOf(deviceDetails("macbook-air-13-m4"));
  assert.deepEqual([width, depth, weight, cores, fan], [11.97, 8.46, 1240, { cpu: [10], gpu: [8, 10] }, false]);
  // Of an iPad only the weight is read twice.
  assert.deepEqual(Object.keys(cellsOf(deviceDetails("ipad-air-5"))), ["weight"]);
});

test("a changed, a missing and an empty cell are differences, and so is a model on one side only", () => {
  const facts = { one: { weight: 170, water: "IP68", battery: null }, two: { weight: 180, water: false, battery: 4000 } };
  const differences = (change) => {
    const reading = copy(facts);
    change(reading);
    return compareReadings(facts, reading).differences;
  };
  assert.deepEqual(differences(() => {}), []);
  assert.deepEqual(differences((reading) => { reading.one.weight = 171; }), ["one weight: facts 170, reading 171"]);
  assert.deepEqual(differences((reading) => { delete reading.one.water; }), ['one water: facts "IP68", reading nothing']);
  assert.deepEqual(differences((reading) => { delete reading.one.battery; }), ["one battery: facts null, reading nothing"]);
  assert.deepEqual(differences((reading) => { reading.two.battery = null; }), ["two battery: facts 4000, reading null"]);
  assert.deepEqual(differences((reading) => { delete reading.two; }), ["two: not in the reading"]);
  assert.deepEqual(differences((reading) => { reading.three = reading.two; }), ["three: not in the facts file"]);
  // A fact that nobody has filled is not equal to a reading without it.
  assert.deepEqual(compareReadings({ one: { weight: undefined } }, { one: {} }).differences, ["one weight: facts nothing, reading nothing"]);
});

test("the order of the ports and the form of a number do not matter", () => {
  const facts = { mac: { port: "2 x USB-C (Thunderbolt 4), MagSafe", os: "27", cores: { cpu: [10], gpu: [8, 10] } } };
  assert.deepEqual(compareReadings(facts, { mac: { port: "MagSafe, 2 x USB-C (Thunderbolt 4)", os: 27, cores: { gpu: [8, 10], cpu: [10] } } }).differences, []);
  assert.equal(compareReadings(facts, { mac: { port: "MagSafe, 3 x USB-C (Thunderbolt 4)", os: "27", cores: { cpu: [10], gpu: [8] } } }).differences.length, 2);
});

test("the exit code: 0 only when everything was compared and is equal", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "readings-"));
  t.after(() => rm(folder, { recursive: true }));
  const run = async (content, group = "iphone") => {
    const file = join(folder, "reading.json");
    if (content !== null) await writeFile(file, typeof content === "string" ? content : JSON.stringify(content));
    return new Promise((resolve) => {
      execFile(process.execPath, ["--experimental-strip-types", "--no-warnings", SCRIPT, group, content === null ? join(folder, "none.json") : file], (error, stdout, stderr) => resolve([error?.code ?? 0, stdout + stderr]));
    });
  };
  const facts = factsOf("iphone");
  const [code, output] = await run(facts);
  assert.equal(code, 0, output);
  assert.match(output, /cells compared, 0 differences/);
  const changed = copy(facts);
  changed["iphone-16"].battery += 1;
  const [changedCode, changedOutput] = await run(changed);
  assert.equal(changedCode, 1);
  assert.match(changedOutput, /iphone-16 battery: facts 3561, reading 3562/);
  for (const [name, content, group] of [["no file", null], ["broken file", "{"], ["a list", []], ["null", "null"], ["empty", {}], ["a model that is null", { ...facts, "iphone-16": null }], ["unknown group", facts, "ipod"], ["a name of every object", facts, "constructor"]]) {
    const [exit, text] = await run(content, group);
    assert.equal(exit, 1, `${name}: ${text}`);
    assert.doesNotMatch(text, /^\s+at /m, name);
  }
});
