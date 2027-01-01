import assert from "node:assert/strict";
import test from "node:test";
import { httpsUrl, isDifferent, nameNotes, offersInOrder, readCompare, ulaanbaatarTime } from "../../lib/compare-view.ts";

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

test("the offers that can still be bought come first, each part by price", () => {
  const offer = (price, stock) => ({ seller: "A", title: "t", price, url: "", stock });
  const offers = [offer(1, "out_of_stock"), offer(3, "out_of_stock"), offer(2, "out_of_stock"), offer(6, "in_stock"), offer(4, "unknown"), offer(5, "in_stock")];
  const saved = structuredClone(offers);
  assert.deepEqual(offersInOrder(offers).map(({ price }) => price), [4, 5, 6, 1, 2, 3]);
  assert.deepEqual(offers, saved);
  assert.deepEqual(offersInOrder([]), []);
});

const UNKNOWN = { screen: { state: "missing" }, ram: { state: "missing" }, storage: null, chip: { state: "missing" } };
const named = (name, specs = {}, extra = {}) => product({ name, title: name, specs: { ...UNKNOWN, ...specs }, offers: [{ seller: "Shop A", title: name, price: 1, url: "", stock: "in_stock" }], ...extra });
const LAPTOP = "Lenovo IdeaPad Slim 3 15AMN8, AMD Ryzen 5 40, AMD Radeon 610M, 15.6 inch, 8GB DDR5";
const plain = (notes) => notes.map((note) => note.replaceAll("\u00a0", " "));

test("names that differ where everybody sees it have no note", () => {
  for (const names of [
    ["iPad Air (5th gen) 64 GB", "iPad Air 11-inch (M4) 128 GB"],
    ["iPad Air (5th gen) 256 GB Cellular", "iPad Air (5th gen) 256 GB"],
    ["MacBook Air 13-inch (M1) 8 GB / 256 GB", "MacBook Air 13-inch (M1) 8 GB / 512 GB", "MacBook Air 13-inch (M5) 16 GB / 512 GB"],
    [LAPTOP, "Lenovo V15 G4 i7-1355U 16GB 512GB SSD Black Business model"],
  ]) assert.deepEqual(nameNotes(names.map((name, index) => named(name, { storage: stated(`${index + 1} TB`) }))), names.map(() => ""), names[0]);
});

test("names that are cut before they differ get the known specs that differ", () => {
  const one = (storage, ram, extra = {}) => named(`${LAPTOP}, ${storage}, ${ram}`, { storage: stated(storage), ram: stated(ram), chip: stated("Ryzen 5 40"), ...extra });
  assert.deepEqual(nameNotes([one("256 GB", "8 GB"), one("512 GB", "8 GB")]), ["256 GB", "512 GB"]);
  assert.deepEqual(nameNotes([one("512 GB", "8 GB"), one("512 GB", "16 GB")]), ["8 GB RAM", "16 GB RAM"]);
  // One more spec only for those that the first one leaves the same, and nothing for a name that is not like the others.
  assert.deepEqual(nameNotes([one("256 GB", "8 GB"), one("512 GB", "8 GB"), one("512 GB", "16 GB"), named("Mac mini")]), ["256 GB", "512 GB · 8 GB RAM", "512 GB · 16 GB RAM", ""]);
  // A product with no known storage needs something of its own. The others have their note already, so they stay short.
  assert.deepEqual(plain(nameNotes([one("256 GB", "8 GB"), one("512 GB", "8 GB"), named(`${LAPTOP} Touch`)])), ["256 GB", "512 GB", "Touch"]);
  const chip = (value) => named(`${LAPTOP} ${value}`, { chip: stated(value) });
  assert.deepEqual(nameNotes([chip("Core i5-1235U"), chip("Core i7-1255U")]), ["Core i5-1235U", "Core i7-1255U"]);
  const screen = (value, marketed) => named(`${LAPTOP} ${value}`, { screen: { state: "list", value, ...(marketed ? { marketed } : {}) } });
  assert.deepEqual(nameNotes([screen('10.9"', '11"'), screen('13"')]), ['10.9"', '13"']);
});

test("a spec that is not one sure value is not in a note", () => {
  const other = named(`${LAPTOP} Win 11`, { ram: stated("32 GB"), chip: stated("Core i5-1235U") });
  for (const specs of [
    { ram: { state: "missing" } },
    { ram: null },
    { ram: { state: "list", range: { min: "8 GB", max: "16 GB" } } },
    { ram: differs("8 GB", "16 GB") },
    { chip: { state: "list", value: "Chip A (US) / Chip B (ROW)" } },
    { chip: stated("Core i5") },
    { chip: stated("x".repeat(200)) },
  ]) assert.deepEqual(plain(nameNotes([named(`${LAPTOP} No OS`, specs), other])), ["No OS", "Win 11"], JSON.stringify(specs));
});

test("without a spec the note has the words that the other name does not have", () => {
  const notes = (...names) => plain(nameNotes(names.map((name) => named(name))));
  assert.deepEqual(notes(`${LAPTOP}, 256GB SSD, No OS, (Grey)`, `${LAPTOP}, 256 GB SSD, Win 11 Home, Grey`), ["No OS", "Win 11 Home"]);
  assert.deepEqual(notes(`${LAPTOP} 16GB/512GB Used`, `${LAPTOP} 16GB 512GB New`), ["Used", "New"]);
  assert.deepEqual(notes(LAPTOP, `${LAPTOP} Touch`), ["", "Touch"]);
  assert.deepEqual(notes(`${LAPTOP} Blue Used`, `${LAPTOP} Blue New`, `${LAPTOP} Pink New`), ["Used", "Blue New", "Pink"]);
  // What a shop says about the other one is not a difference, also when its name does not say it.
  const full = { storage: stated("512 GB"), chip: stated("Core i7-1355U") };
  assert.deepEqual(nameNotes([named(`${LAPTOP} i7-1355U 512GB Used`, full), named(`${LAPTOP} New`, full)]), ["Used", "New"]);
  // A few words are enough: the note is never cut, so it must be short.
  const [long] = notes(`${LAPTOP} one two three four five six seven eight`, `${LAPTOP} nine`);
  assert.equal(long, "one two three four");
  assert.deepEqual(notes(`${"A".repeat(60)} Used`, `${"A".repeat(60)} New`), ["Used", "New"]);
});

test("equal names get the shop, the price, or the place in the table", () => {
  const offer = (seller, title) => ({ seller, title, price: 5, url: "", stock: "in_stock" });
  const range = (low, high = low) => ({ state: "range", low, high });
  const one = (extra) => named("iPad 9", {}, { title: "iPad 9 Used", offers: [offer("Shop A", "iPad 9 Used")], price: range(5_000), ...extra });
  const notes = (...products) => plain(nameNotes(products.map(one)));
  // Only the shop of the ticked offer: the others sell the product too.
  assert.deepEqual(notes({}, { offers: [offer("Shop A", "iPad 9"), offer("Shop B", "iPad 9 Used")] }), ["Shop A", "Shop B"]);
  const unsure = { offers: [offer("Shop C", "iPad 9 Used"), offer("Shop B", "iPad 9 Used")] };
  for (const extra of [{}, unsure, { offers: [] }, { offers: [offer("Long shop name ".repeat(9), "iPad 9 Used")] }]) {
    const [first, second, third] = notes({}, { ...extra, price: range(5_000, 7_000) }, { ...extra, price: { state: "sold_out", lastPrice: 5_000 } });
    assert.match(first, /^5.000₮$/);
    assert.match(second, /^5.000₮ - 7.000₮$/);
    assert.match(third, /^Дууссан 5.000₮$/);
  }
  assert.deepEqual(notes({}, {}), ["1-р бараа", "2-р бараа"]);
  assert.deepEqual(notes({ price: null, offers: [] }, { price: null, offers: [] }, { price: null, offers: [] }), ["1-р бараа", "2-р бараа", "3-р бараа"]);
});
