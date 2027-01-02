// A used shop offer stays on the page, but the price range is the one of new devices.
import assert from "node:assert/strict";
import test from "node:test";
import { nameNotes, readCompare } from "../../lib/compare-view.ts";
import { compareProducts } from "../../lib/compare.ts";
import { splitListings, summarize } from "../../lib/report.ts";

const AIR = "Apple MacBook Air 13 M4 16GB 256GB Midnight";
const USED = `${AIR} Used`;
let serial = 0;
const item = (seller, title, price, extra = {}) => ({ seller, title, price, url: `https://shop.example/u/${++serial}`, match: "exact", stock: "in_stock", confidence: 96, checkedAt: "2027-01-01T05:00:00.000Z", ...extra });
const scan = (listings, targetPrice = null, query = "MacBook Air M4") => JSON.parse(JSON.stringify(summarize(query, targetPrice, null, [{ seller: "all", searchUrl: "https://shop.example", state: "found", listings }])));
const prices = (listings) => listings.map(({ price }) => price);
/** As seen live: the two cheapest offers are used ones. */
const macbooks = () => [item("Shop A", AIR, 4_599_900), item("Shop B", USED, 3_790_000), item("Shop B", USED, 3_790_000), item("Shop C", AIR, 4_799_000), item("Shop D", AIR, 5_099_900)];

test("report: low, median and verdict come from the new offers", () => {
  const listings = macbooks();
  const report = scan(listings, 4_400_000);
  assert.deepEqual([report.low, report.median, report.high, report.verdict], [4_599_900, 4_799_000, 5_099_900, "great"]);
  assert.deepEqual(prices(report.exact), [4_599_900, 4_799_000, 5_099_900]);
  assert.deepEqual(report.near.map(({ title, price, match }) => [title, price, match]), [[USED, 3_790_000, "near"], [USED, 3_790_000, "near"]]);
  assert.deepEqual([...report.exact, ...report.near].map(({ url }) => url).sort(), listings.map(({ url }) => url).sort(), "nothing is lost or doubled");
  assert.ok(!("used" in report), "the saved report has no new field");
});

test("report: the block of similar offers stays in the order of the price", () => {
  const report = scan([...macbooks(), item("Shop E", "MacBook Air M2", 3_100_000, { match: "near" }), item("Shop F", USED, 3_500_000, { stock: "out_of_stock" }), item("Shop G", "MacBook Air M3", 4_000_000, { match: "near" })]);
  assert.deepEqual(prices(report.near), [3_100_000, 3_500_000, 3_790_000, 3_790_000, 4_000_000]);
});

test("report: with used offers only there is no range and no verdict", () => {
  const report = scan([item("Shop B", USED, 3_790_000), item("Shop C", USED, 3_900_000)], 3_500_000);
  assert.deepEqual([report.low, report.median, report.high, report.verdict, report.exact.length, report.near.length], [null, null, null, "insufficient", 0, 2]);
});

test("report: the accessory rule runs first, on new and used offers together", () => {
  // Without the used one only two are left, which is too few for the rule.
  const cheap = item("Shop F", AIR, 255_920);
  const { exact, used, near } = splitListings([item("Shop A", AIR, 4_599_900), item("Shop B", USED, 3_790_000), cheap]);
  assert.deepEqual([prices(exact), prices(used), prices(near)], [[4_599_900], [3_790_000], [255_920]]);
  assert.match(near[0].note, /дагалдах хэрэгсэл/);
  // A used accessory is an accessory.
  const both = splitListings([...macbooks(), item("Shop F", "MacBook Air used", 150_000)]);
  assert.deepEqual([prices(both.used), prices(both.near)], [[3_790_000, 3_790_000], [150_000]]);
  assert.match(both.near[0].note, /дагалдах хэрэгсэл/);
});

const dyson = item("Shop Z", "Dyson V15 Detect", 2_500_000);
/** The saved compare of `ticked` with something unrelated. */
const compareOf = (ticked, listings) => {
  const outcome = compareProducts(new Map([["r1", scan(listings)], ["r2", scan([dyson], null, "Dyson V15")]]), [{ reportId: "r1", url: ticked.url, price: ticked.price }, { reportId: "r2", url: dyson.url, price: dyson.price }]);
  assert.ok(outcome.ok, JSON.stringify(outcome));
  return JSON.parse(JSON.stringify(outcome.products));
};
const shown = (products) => readCompare({ compare: { kind: "compare", version: 1, products } });

test("compare: a used offer is no accessory, and it is in one column with the new ones", () => {
  const listings = macbooks();
  const all = [3_790_000, 3_790_000, 4_599_900, 4_799_000, 5_099_900];
  for (const ticked of [listings[0], listings[1]]) {
    const [product] = compareOf(ticked, listings);
    assert.equal(product.modelId, "macbook-air-13-m4", ticked.title);
    assert.equal(product.maybeAccessory, false, ticked.title);
    assert.deepEqual(prices(product.offers), all, ticked.title);
    assert.deepEqual(product.price, { state: "range", low: 3_790_000, high: 5_099_900 }, "the saved range is the one of all offers, as before");
    assert.deepEqual(shown(compareOf(ticked, listings))[0].price, { state: "range", low: 4_599_900, high: 5_099_900 }, ticked.title);
  }
});

test("compare: a used offer alone with its name is no accessory either", () => {
  // No saved list knows it, so the used and the new one are two products.
  const listings = [item("Shop A", "Lenovo IdeaPad Slim 3", 1_900_000), item("Shop B", "Lenovo IdeaPad Slim 3 Used", 450_000, { match: "near" }), item("Shop C", "Lenovo IdeaPad Slim 3 Used", 500_000, { match: "near" })];
  const [product] = compareOf(listings[1], listings);
  assert.deepEqual([product.maybeAccessory, prices(product.offers), product.price], [false, [450_000, 500_000], { state: "range", low: 450_000, high: 500_000 }]);
  assert.deepEqual(shown(compareOf(listings[1], listings))[0].price, { state: "range", low: 450_000, high: 500_000, used: true });
});

// ---------------------------------------------------------------- the shown price of a saved compare

const offer = (title, price, stock = "in_stock") => ({ seller: "Shop A", title, price, url: "https://shop.example/a", stock });
const saved = (extra) => ({
  name: "MacBook Air 13-inch (M4) 16 GB / 256 GB",
  title: AIR,
  modelId: null,
  price: { state: "range", low: 3_790_000, high: 4_599_900 },
  offers: [offer(USED, 3_790_000), offer(USED, 3_790_000), offer(AIR, 4_599_900)],
  specs: {},
  used: null,
  maybeAccessory: false,
  checkedAt: null,
  ...extra,
});
const priceOf = (extra) => shown([saved(extra), saved()])[0].price;

test("an old saved compare shows the price of the new offers only", () => {
  assert.deepEqual(priceOf(), { state: "range", low: 4_599_900, high: 4_599_900 });
  assert.deepEqual(priceOf({ title: USED }), { state: "range", low: 4_599_900, high: 4_599_900 });
  // A used one can be the dearest too, and "stock not known" counts as on sale.
  const price = { state: "range", low: 4_000_000, high: 5_000_000 };
  assert.deepEqual(priceOf({ price, offers: [offer(AIR, 4_000_000, "unknown"), offer(AIR, 4_200_000), offer(USED, 5_000_000, "unknown")] }), { state: "range", low: 4_000_000, high: 4_200_000 });
});

test("with only used offers on sale the saved price is shown and marked", () => {
  const price = { state: "range", low: 3_790_000, high: 3_900_000 };
  const offers = [offer(USED, 3_790_000), offer(USED, 3_900_000)];
  assert.deepEqual(priceOf({ price, offers }), { ...price, used: true });
  assert.deepEqual(priceOf({ price, offers: [...offers, offer(AIR, 3_850_000, "out_of_stock")] }), { ...price, used: true }, "a sold-out new one is not on sale");
});

test("sold out: the last price is a used one when the ticked title says so", () => {
  const price = { state: "sold_out", lastPrice: 3_790_000 };
  const offers = [offer(USED, 3_790_000, "out_of_stock"), offer(AIR, 4_599_900, "out_of_stock")];
  assert.deepEqual(priceOf({ price, offers, title: USED }), { ...price, used: true });
  assert.deepEqual(priceOf({ price, offers }), price);
});

test("without a used offer on sale the saved price stays as it is", () => {
  const price = { state: "range", low: 4_000_000, high: 5_000_000 };
  for (const offers of [[], "x", [offer(AIR, 4_500_000)], [offer(AIR, 4_500_000), offer(USED, 4_200_000, "out_of_stock")], [offer(AIR, 4_500_000), offer(USED, 100_000)]]) assert.deepEqual(priceOf({ price, offers }), price, JSON.stringify(offers));
  assert.equal(priceOf({ price: null }), null);
});

test("an accessory outside of the saved range does not come in", () => {
  const cheap = offer(AIR, 255_920);
  assert.deepEqual(priceOf({ offers: [cheap, ...saved().offers] }), { state: "range", low: 4_599_900, high: 4_599_900 });
  const price = { state: "range", low: 3_790_000, high: 3_790_000 };
  assert.deepEqual(priceOf({ price, offers: [cheap, offer(USED, 3_790_000)] }), { ...price, used: true });
});

test("the note under equal names says that the price is a used one", () => {
  const notes = (...extras) => nameNotes(shown(extras.map((extra) => saved({ name: "iPad 9", ...extra })))).map((note) => note.replace(/(\d)\D(?=\d{3})/g, "$1,"));
  const used = { price: { state: "range", low: 3_790_000, high: 3_790_000 }, offers: [offer(USED, 3_790_000)] };
  const soldOut = { price: { state: "sold_out", lastPrice: 3_790_000 }, offers: [], title: USED };
  assert.deepEqual(notes(used, {}, soldOut), ["Хуучин 3,790,000₮", "4,599,900₮", "Дууссан · Хуучин 3,790,000₮"]);
});
