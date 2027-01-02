// A search can find used offers only. The page then says so and opens the block that holds them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { summarize } from "../../lib/report.ts";
import { onlyUsedOnSale, readSources } from "../../lib/used-only.ts";

const PHONE = "iPhone 16 Plus 128GB";
const USED = `${PHONE} Used`;
let serial = 0;
const item = (title, price, extra = {}) => ({ seller: "Shop A", title, price, url: `https://shop.example/o/${++serial}`, match: "exact", stock: "in_stock", confidence: 96, checkedAt: "2027-01-01T05:00:00.000Z", ...extra });
const source = (listings) => ({ seller: "Shop A", searchUrl: "https://shop.example", state: "found", listings });
const scan = (listings) => JSON.parse(JSON.stringify(summarize(PHONE, null, null, [source(listings)])));

test("only used offers on sale", () => {
  assert.equal(onlyUsedOnSale(scan([item(USED, 2_000_000), item(USED, 2_100_000, { stock: "unknown" })])), true);
  assert.equal(onlyUsedOnSale(scan([item(USED, 2_000_000), item(PHONE, 3_000_000, { stock: "out_of_stock" })])), true);
});

test("every other report is not one", () => {
  const no = (listings) => assert.equal(onlyUsedOnSale(scan(listings)), false, JSON.stringify(listings.map(({ title, match, stock }) => [title, match, stock])));
  no([item(USED, 2_000_000, { stock: "out_of_stock" })]);
  no([item(PHONE, 3_000_000), item(USED, 2_000_000)]);
  no([item(PHONE, 3_000_000, { match: "near" })]);
  no([item(PHONE, 3_000_000, { stock: "out_of_stock" })]);
  // A used accessory or another model: the shop search did not call it exact.
  no([item(USED, 2_000_000, { match: "near" })]);
  no([]);
});

test("a saved report with broken or missing sources does not throw", () => {
  const saved = scan([item(USED, 2_000_000)]);
  for (const sources of [undefined, null, "x", 5, {}, [null], ["x"], [{}], [{ listings: "x" }], [{ listings: [null, 5, {}, { title: 5, match: "exact" }] }]]) {
    assert.equal(onlyUsedOnSale({ ...saved, sources }), false, JSON.stringify(sources));
  }
  for (const report of [null, undefined, "x", {}, { exact: null, near: "x" }, { exact: [], near: [null], sources: saved.sources }]) assert.equal(onlyUsedOnSale(report), false, JSON.stringify(report));
});

test("the list of shops keeps only entries that can be shown", () => {
  const good = source([]);
  assert.deepEqual(readSources([null, "x", {}, { ...good, listings: "x" }, good]), [good]);
  for (const sources of [undefined, null, "x", {}]) assert.deepEqual(readSources(sources), []);
});

test("the page may hold it: it brings no title reader with it", () => {
  const imports = [...readFileSync(new URL("../../lib/used-only.ts", import.meta.url), "utf8").matchAll(/^import (?!type ).*from "([^"]+)"/gm)].map(([, from]) => from);
  assert.deepEqual(imports, ["./used-title.ts"]);
});
