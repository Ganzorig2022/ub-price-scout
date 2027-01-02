// The compare page draws an iPhone from these facts, so a wrong cell is a wrong picture or a wrong buy.
import assert from "node:assert/strict";
import test from "node:test";
import { deviceDetails } from "../../lib/spec-lists/details.ts";
import { IPHONE_IDS } from "../../lib/spec-lists/iphone-details.ts";
import { iphoneList } from "../../lib/spec-lists/iphone.ts";

const models = iphoneList.models;
/** The outer size in mm, as Apple gives it. */
const mm = (inches) => Math.round(inches * 25.4 * 10) / 10;

test("every saved iPhone has details that agree with the list", () => {
  assert.equal(models.length, 30);
  for (const { id, screen } of models) {
    const details = deviceDetails(id);
    assert.ok(details, id);
    assert.deepEqual([details.group, `${details.inches}"`, details.checked], ["iphone", screen, "2027-01-02"], id);
  }
});

test("no details without a model in the list", () => {
  assert.deepEqual([...IPHONE_IDS].sort(), models.map(({ id }) => id).sort());
});

// The normal model and Plus are "base". The small or cheaper ones are "mini".
test("the color of each family", () => {
  const family = (id) => (id === "iphone-air" ? "air" : /-pro(-max)?$|-duo$/.test(id) ? "pro" : /-mini$|-se-|\de$/.test(id) ? "mini" : "base");
  for (const { id } of models) assert.equal(deviceDetails(id).family, family(id), id);
});

test("the values are in the range of a phone", () => {
  const within = (value, low, high, what) => assert.ok(value >= low && value <= high, `${what}: ${value}`);
  for (const { id } of models) {
    const { inches, body, facts, os } = deviceDetails(id);
    const { released, resolution: [long, short], camera, battery, weight } = facts;
    const [width, height] = [mm(body.width), mm(body.height)];
    // Only the open iPhone Duo is wider than it is high.
    const open = id === "iphone-duo";
    within(width, open ? 150 : 60, open ? 180 : 85, `${id} width`);
    within(height, open ? 110 : 125, open ? 130 : 175, `${id} height`);
    within(released[0], 2020, 2026, `${id} year`);
    within(released[1], 1, 12, `${id} month`);
    within(long, 1300, 3000, `${id} long side`);
    within(short, 700, 2000, `${id} short side`);
    assert.ok(long > short, id);
    // Pixels per inch, so that a wrong digit in the resolution or the screen fails.
    within(Math.hypot(long, short) / inches, 320, 480, `${id} density`);
    within(camera, 12, 48, `${id} camera`);
    within(battery, 1800, 6000, `${id} battery`);
    within(weight, 130, 260, `${id} weight`);
    assert.match(facts.water, /^IP6[78]$/, id);
    assert.deepEqual([os.name, os.version, os.newest], ["iOS", "27", 27], id);
  }
});

// Read from https://support.apple.com/en-us/<number> and the Wikipedia page of each model on 2027-01-02.
test("details of iPhones that are easy to mix up", () => {
  const facts = (id) => {
    const { body, facts: { released, "screen-type": screenType, port, unlock, battery, weight, pencil } } = deviceDetails(id);
    return [released.join("-"), screenType, port, unlock, battery, weight, `${mm(body.width)}x${mm(body.height)}`, pencil ?? false];
  };
  const table = {
    "iphone-se-2022": ["2022-3", "LCD", "Lightning", "Touch ID, Home товч", 2018, 144, "67.3x138.4", false],
    "iphone-14-pro": ["2022-9", "OLED, 120 Hz", "Lightning", "Face ID", 3200, 206, "71.5x147.5", false],
    "iphone-15": ["2023-9", "OLED, 60 Hz", "USB-C", "Face ID", 3349, 171, "71.6x147.6", false],
    "iphone-17": ["2025-9", "OLED, 120 Hz", "USB-C", "Face ID", 3692, 177, "71.5x149.6", false],
    "iphone-17e": ["2026-3", "OLED, 60 Hz", "USB-C", "Face ID", 4005, 169, "71.5x146.7", false],
    // The version with a physical SIM.
    "iphone-18-pro-max": ["2026-9", "OLED, 120 Hz", "USB-C", "Face ID", 5391, 249, "78x163.4", false],
    "iphone-duo": ["2026-10", "OLED, 120 Hz", "USB-C", "Touch ID, хажуугийн товч", 4883, 254, "164.6x117.8", "USB-C"],
  };
  for (const [id, expected] of Object.entries(table)) assert.deepEqual(facts(id), expected, id);
});

// The US pages of Apple give 1 to 2 g more, because only the US phones have mmWave.
test("the weight of the iPhone 12 and 13 is the one without mmWave", () => {
  const table = {
    "iphone-12-mini": 133,
    "iphone-12": 162,
    "iphone-12-pro": 187,
    "iphone-12-pro-max": 226,
    "iphone-13-mini": 140,
    "iphone-13": 173,
    "iphone-13-pro": 203,
    "iphone-13-pro-max": 238,
  };
  for (const [id, weight] of Object.entries(table)) assert.equal(deviceDetails(id).facts.weight, weight, id);
});
