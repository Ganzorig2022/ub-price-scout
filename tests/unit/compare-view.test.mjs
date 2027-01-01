import assert from "node:assert/strict";
import test from "node:test";
import { httpsUrl, isDifferent, readCompare, ulaanbaatarTime } from "../../lib/compare-view.ts";

const stated = (value) => ({ state: "stated", value, sellers: ["A"] });
const differs = (...values) => ({ state: "differs", values: values.map((value) => ({ value, sellers: ["A"] })) });
const product = (extra = {}) => ({
  name: "iPad Air 11 M4 128 GB",
  title: "Apple iPad Air 11 M4 128GB",
  price: { state: "range", low: 1, high: 2 },
  offers: [{ seller: "A", title: "t", price: 1, url: "https://shop.example/1", stock: "in_stock" }],
  specs: { screen: { state: "list", value: '10.9"', marketed: '11"' }, ram: { state: "list", range: { min: "8 GB", max: "16 GB" } }, storage: stated("128 GB"), chip: differs("M3", "M4") },
  used: { low: 1, high: 2, checkedAt: "2027-01-01", note: "n" },
  maybeAccessory: false,
  checkedAt: "2027-01-01T05:00:00.000Z",
  ...extra,
});
const answer = (products, extra = {}) => ({ id: "aaaaaaaaaaaa", compare: { kind: "compare", version: 1, products, createdAt: "2027-01-01T05:00:00.000Z", ...extra } });
const read = (extra) => readCompare(answer([product(extra), product()]))?.[0];

test("a good compare is read as it is", () => {
  const soldOut = product({ price: { state: "sold_out", lastPrice: 5 }, used: null, checkedAt: null, maybeAccessory: true, specs: { ...product().specs, ram: { state: "missing" } } });
  assert.deepEqual(readCompare(answer([{ ...product(), modelId: "ipad-air-11-m4" }, soldOut])), [product(), soldOut]);
});

test("an answer that is not a compare is null", () => {
  for (const payload of [null, "x", [], {}, { compare: null }, answer("x"), answer([]), answer([product()]), answer(Array(5).fill(product())), answer([product(), product()], { version: 2 }), answer([product(), product()], { kind: "other" }), answer([product(), null]), answer([product(), { title: "no name" }]), answer([product(), product({ name: " " })])]) {
    assert.equal(readCompare(payload), null, JSON.stringify(payload)?.slice(0, 80));
  }
});

test("a broken field is left out and the rest stays", () => {
  for (const price of [undefined, {}, { state: "new" }, { state: "range", low: "1", high: 2 }, { state: "range", low: 1 }, { state: "sold_out" }, { state: "sold_out", lastPrice: NaN }]) assert.equal(read({ price }).price, null);
  for (const spec of [undefined, null, "x", { state: "new" }, { state: "stated", value: 5 }, { state: "list" }, { state: "list", range: { min: "8 GB" } }, { state: "differs", values: [] }, { state: "differs" }]) assert.equal(read({ specs: { ram: spec } }).specs.ram, null);
  assert.deepEqual(read({ specs: null }).specs, { screen: null, ram: null, storage: null, chip: null });
  assert.deepEqual(read({ specs: { ram: { state: "differs", values: [null, { value: "8 GB" }, { value: "16 GB", sellers: ["A", 5] }] } } }).specs.ram, { state: "differs", values: [{ value: "8 GB", sellers: [] }, { value: "16 GB", sellers: ["A"] }] });
  const good = product().offers[0];
  assert.deepEqual(read({ offers: [null, {}, { ...good, price: "1" }, { ...good, seller: "" }, { ...good, url: 5, stock: "soon" }, good] }).offers, [{ ...good, url: "", stock: "unknown" }, good]);
  assert.deepEqual(read({ offers: "x" }).offers, []);
  assert.equal(read({ used: { low: 1 } }).used, null);
  assert.deepEqual(read({ used: { low: 1, high: 2 } }).used, { low: 1, high: 2, checkedAt: "", note: "" });
  assert.equal(read({ checkedAt: "soon" }).checkedAt, null);
  assert.equal(read({ title: 5 }).title, product().name);
  assert.equal(read({ maybeAccessory: "x" }).maybeAccessory, false);
});

test("only an https address is a link", () => {
  assert.equal(httpsUrl("https://shop.example/a?b=1"), "https://shop.example/a?b=1");
  for (const url of ["http://shop.example/", "javascript:alert(1)", "data:text/html,x", "//shop.example", "/a", "", "https://"]) assert.equal(httpsUrl(url), null, url);
});

test("the time of a check is the Ulaanbaatar one", () => {
  assert.equal(ulaanbaatarTime("2027-01-01T17:05:00.000Z"), "2027-01-02 01:05");
  assert.equal(ulaanbaatarTime("2026-12-31"), "2026-12-31 08:00");
  assert.equal(ulaanbaatarTime("soon"), "");
});

test("products differ only when their known values cannot be the same", () => {
  const missing = { state: "missing" };
  const range = { state: "list", range: { min: "8 GB", max: "16 GB" } };
  const list = (value, marketed) => ({ state: "list", value, ...(marketed ? { marketed } : {}) });
  for (const specs of [[stated("8 GB"), stated("16 GB")], [stated("8 GB"), missing, stated("16 GB")], [stated("8 GB"), stated("8 GB"), stated("12 GB")], [differs("8 GB", "12 GB"), stated("16 GB")], [list("M4"), stated("M4 Pro")], [stated("Core i5"), stated("Core i7-13620H")]]) assert.equal(isDifferent(specs), true, JSON.stringify(specs));
  for (const specs of [[stated("8 GB"), stated("8 GB")], [stated("8 GB"), missing], [stated("8 GB"), null], [missing, missing], [range, stated("32 GB")], [differs("8 GB", "12 GB"), stated("12 GB")], [list('10.9"', '11"'), stated('11"')], [list("Snapdragon 8 Elite Gen 5 (US/CN) / Exynos 2600 (ROW)"), stated("Exynos 2600")], [stated("Core i5"), stated("Core i5-13420H")], [stated("Ryzen 5"), stated("Ryzen 5 7520U")]]) assert.equal(isDifferent(specs), false, JSON.stringify(specs));
});
