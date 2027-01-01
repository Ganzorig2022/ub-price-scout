// The browser sends only what finds a listing. Everything else in the body is ignored or refused.
import assert from "node:assert/strict";
import test from "node:test";
import { COMPARE_ERRORS, readPicks, readSaved } from "../../lib/compare-request.ts";

const pick = (extra = {}) => ({ reportId: "0123456789ab", url: "https://shop.example/p/1", price: 100, ...extra });
const read = (picks, extra = {}) => readPicks(JSON.stringify({ picks, ...extra }));

test("reads 2 to 4 picks and keeps only the three fields that find a listing", () => {
  assert.deepEqual(read([pick({ title: "x", seller: "y" }), pick({ price: 0.5 })], { products: [1] }), { ok: true, picks: [pick(), pick({ price: 0.5 })] });
  assert.equal(read([pick(), pick(), pick(), pick()]).ok, true);
});

test("a wrong number of picks has its own code", () => {
  for (const picks of [[], [pick()], Array(5).fill(pick())]) assert.deepEqual(read(picks), { ok: false, code: "pick_count", picks: [] });
});

test("a body or a pick of another shape is refused, with the places of the broken picks", () => {
  for (const text of ["", "{", "null", "[]", "1", "{}", '{"picks":{"length":2}}', '{"picks":"ab"}']) assert.deepEqual(readPicks(text), { ok: false, code: "bad_request", picks: [] }, text);
  const broken = [null, "x", [], {}, pick({ reportId: "0123456789AB" }), pick({ reportId: "0123456789abc" }), pick({ reportId: 123456789012 }), pick({ url: "" }), pick({ url: 1 }), pick({ url: "x".repeat(2_001) }), pick({ price: 0 }), pick({ price: -1 }), pick({ price: "100" }), pick({ price: null })];
  for (const wrong of broken) assert.deepEqual(read([pick(), wrong]), { ok: false, code: "bad_request", picks: [1] }, JSON.stringify(wrong));
  // JSON can hold a number that is too big to be finite.
  assert.equal(readPicks(JSON.stringify({ picks: [pick(), pick()] }).replace("100", "1e999")).ok, false);
  assert.deepEqual(read([null, pick(), null]), { ok: false, code: "bad_request", picks: [0, 2] });
});

test("a saved row is a compare, a report or unreadable", () => {
  const compare = { kind: "compare", version: 1, products: [], createdAt: "2027-01-01T05:00:00.000Z" };
  assert.deepEqual(readSaved(JSON.stringify(compare)), { compare });
  assert.deepEqual(readSaved('{"query":"iPad"}'), { report: { query: "iPad" } });
  for (const text of ["", "{", "null", "1", "[]"]) assert.deepEqual(readSaved(text), {}, text);
  // A row that says it is a compare, but not one this version can show, is not a report either.
  for (const wrong of [{ version: undefined }, { version: 2 }, { version: "1" }, { products: undefined }, { products: null }, { products: {} }]) assert.deepEqual(readSaved(JSON.stringify({ ...compare, ...wrong })), {}, JSON.stringify(wrong));
});

test("every error of a comparison has a status and a text", () => {
  const statuses = Object.fromEntries(Object.entries(COMPARE_ERRORS).map(([code, { status }]) => [code, status]));
  assert.deepEqual(statuses, { bad_request: 400, too_large: 413, pick_count: 400, report_missing: 404, listing_missing: 404, same_product: 409 });
  for (const { text } of Object.values(COMPARE_ERRORS)) assert.match(text, /^[А-ЯӨҮЁ][^a-z]+\.$/);
});
