// The compare page draws a MacBook from these facts, so a wrong cell is a wrong picture or a wrong buy.
import assert from "node:assert/strict";
import test from "node:test";
import { deviceDetails } from "../../lib/spec-lists/details.ts";
import { MACBOOK_IDS, WIDEST_MACBOOK } from "../../lib/spec-lists/macbook-details.ts";
import { macbookList } from "../../lib/spec-lists/macbook.ts";

// The type of the list is the shared one, but each model also has its line, year and core counts.
const models = macbookList.models;
const FAMILIES = { air: "air", pro: "pro", neo: "mini" };
const PORT = /^(?:[2-9] x )?(?:USB-C(?: \(Thunderbolt [345]\))?|HDMI|SDXC|MagSafe)$/;

test("every saved MacBook has details, and every id with details is in the saved list", () => {
  assert.equal(models.length, 40);
  for (const { id } of models) assert.ok(deviceDetails(id), id);
  assert.deepEqual([...MACBOOK_IDS].sort(), models.map(({ id }) => id).sort());
});

test("the details agree with the list: screen, year, cores and color", () => {
  for (const { id, screen, year, line, cpuCores, gpuCores } of models) {
    const { group, family, inches, facts } = deviceDetails(id);
    assert.deepEqual([group, family, `${inches}"`, facts.released[0]], ["macbook", FAMILIES[line], screen, year], id);
    assert.deepEqual(facts.cores, { cpu: cpuCores, gpu: gpuCores }, id);
  }
});

const between = (value, low, high, what) => assert.ok(value >= low && value <= high, `${what}: ${value}`);

test("every value is one a MacBook can have", () => {
  for (const { id, line } of models) {
    const { body, inches, facts, os } = deviceDetails(id);
    const { released, resolution, port, unlock, weight, cores, fan } = facts;
    // A swapped width and depth leaves these two ratios.
    between(body.width / inches, 0.84, 0.92, `${id} width`);
    between(body.height / body.width, 0.67, 0.73, `${id} depth`);
    between(body.width, 11, 14.5, `${id} width`);
    between(released[1], 1, 12, `${id} month`);
    assert.ok(resolution[0] > resolution[1], id);
    between(Math.hypot(...resolution) / inches, 210, 260, `${id} pixels per inch`);
    for (const one of port.split(", ")) assert.match(one, PORT, id);
    assert.ok(["Touch ID", "Touch ID (512 GB)"].includes(unlock), `${id}: ${unlock}`);
    assert.equal(unlock === "Touch ID (512 GB)", line === "neo", id);
    between(weight, 1200, 2300, `${id} grams`);
    between(facts["battery-hours"], 10, 30, `${id} hours`);
    for (const count of [...cores.cpu, ...cores.gpu]) between(count, 5, 40, `${id} cores`);
    assert.equal(fan, line === "pro", id);
    between(Number(os.version), 27, os.newest, `${id} macOS`);
  }
});

test("the widest MacBook sets the scale of the drawings", () => {
  assert.equal(WIDEST_MACBOOK, Math.max(...models.map(({ id }) => deviceDetails(id).body.width)));
});

// Read on 2027-01-02 from the pages named in macbook-details.ts.
test("details of MacBooks that are easy to mix up", () => {
  const table = {
    // The first Air is not as deep as the ones after it, and its Apple page names the ports without "Thunderbolt 4".
    "macbook-air-13-m1": [[2020, 11], "2560x1600", "2 x USB-C (Thunderbolt 3)", 1290, 18, 8.36],
    // The Pro and the Max of one size share a page but not the weight and the hours.
    "macbook-pro-14-m2-max": [[2023, 1], "3024x1964", "3 x USB-C (Thunderbolt 4), HDMI, SDXC, MagSafe", 1630, 18, 8.71],
    "macbook-pro-16-m4-pro": [[2024, 11], "3456x2234", "3 x USB-C (Thunderbolt 5), HDMI, SDXC, MagSafe", 2140, 24, 9.77],
    "macbook-pro-16-m4-max": [[2024, 11], "3456x2234", "3 x USB-C (Thunderbolt 5), HDMI, SDXC, MagSafe", 2150, 21, 9.77],
    "macbook-neo-13-a18-pro": [[2026, 3], "2408x1506", "2 x USB-C", 1230, 16, 8.12],
  };
  for (const [id, expected] of Object.entries(table)) {
    const { body, facts } = deviceDetails(id);
    const { released, resolution, port, weight } = facts;
    assert.deepEqual([released, resolution.join("x"), port, weight, facts["battery-hours"], body.height], expected, id);
  }
});
