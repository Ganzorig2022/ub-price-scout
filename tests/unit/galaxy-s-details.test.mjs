// The compare page draws a Galaxy S from these facts, so a wrong cell is a wrong picture or a wrong buy.
import assert from "node:assert/strict";
import test from "node:test";
import { deviceDetails } from "../../lib/spec-lists/details.ts";
import { GALAXY_S_IDS } from "../../lib/spec-lists/galaxy-s-details.ts";
import { galaxySList } from "../../lib/spec-lists/galaxy-s.ts";

const models = galaxySList.models;

test("every saved Galaxy S has details that agree with the list", () => {
  assert.equal(models.length, 24);
  for (const { id, screen } of models) {
    const details = deviceDetails(id);
    assert.ok(details, id);
    assert.deepEqual([details.group, `${details.inches}"`], ["galaxy-s", screen], id);
  }
});

test("no details without a saved model", () => {
  assert.deepEqual([...GALAXY_S_IDS].sort(), models.map(({ id }) => id).sort());
});

test("the colour of each model: FE is the cheaper one, Edge the thin one, Ultra the big one", () => {
  const family = (id) => (id.endsWith("-ultra") ? "pro" : id.endsWith("-edge") ? "air" : /-(fe|e)$/.test(id) ? "mini" : "base");
  for (const { id } of models) assert.equal(deviceDetails(id).family, family(id), id);
});

test("every number is one a phone can have: no swapped sides, no digit too many", () => {
  const between = (value, low, high, what) => assert.ok(value >= low && value <= high, `${what}: ${value}`);
  for (const { id } of models) {
    const { inches, body, facts, os } = deviceDetails(id);
    const [width, height] = [body.width * 25.4, body.height * 25.4];
    between(width, 65, 85, `${id} width`);
    between(height, 140, 170, `${id} height`);
    // The screen fills most of the front.
    between((inches * 25.4) / Math.hypot(width, height), 0.86, 0.98, `${id} screen to body`);
    const [long, short] = facts.resolution;
    between(long / short, 2, 2.3, `${id} shape of the screen`);
    between(Math.hypot(long, short) / inches, 370, 530, `${id} pixels per inch`);
    between(facts.weight, 150, 250, `${id} weight`);
    between(facts.battery, 3000, 6000, `${id} battery`);
    between(facts.camera, 12, 200, `${id} camera`);
    between(facts.released[0], 2021, 2026, `${id} year`);
    between(facts.released[1], 1, 12, `${id} month`);
    between(Number(os.version), 15, os.newest, `${id} Android`);
  }
});
