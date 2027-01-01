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
  assert.deepEqual(readCompare(answer([product(), soldOut])), [product(), soldOut].map((item) => ({ ...item, device: null })));
});

test("the saved model id gives a device its details, in a link of any age", () => {
  const { group, family, inches, os } = read({ modelId: "ipad-air-11-m4" }).device;
  assert.deepEqual([group, family, inches, os.version], ["ipad", "air", 10.9, "27"]);
  for (const modelId of [undefined, null, 5, {}, "", "iphone-99", "ipad-99", "constructor"]) assert.equal(read({ modelId }).device, null, String(modelId));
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

test("names that start differently have no note", () => {
  for (const names of [
    ["iPad Air (5th gen) 64 GB", "iPad Air 11-inch (M4) 128 GB"],
    ["MacBook Air 13-inch (M1) 8 GB / 256 GB", "MacBook Pro 14-inch (M4) 16 GB / 512 GB", "Mac mini"],
    ["iPad 9", "iPad 9 64 GB"],
    [LAPTOP, "Lenovo V15 G4 i7-1355U 16GB 512GB SSD Black Business model"],
  ]) assert.deepEqual(nameNotes(names.map((name, index) => named(name, { storage: stated(`${index + 1} TB`) }))), names.map(() => ""), names[0]);
});

test("names that start the same get the known specs that differ", () => {
  const one = (storage, ram, extra = {}) => named(`${LAPTOP}, ${storage}, ${ram}`, { storage: stated(storage), ram: stated(ram), chip: stated("Ryzen 5 40"), ...extra });
  assert.deepEqual(nameNotes([one("256 GB", "8 GB"), one("512 GB", "8 GB")]), ["256 GB", "512 GB"]);
  assert.deepEqual(nameNotes([one("512 GB", "8 GB"), one("512 GB", "16 GB")]), ["8 GB RAM", "16 GB RAM"]);
  // One more spec only for those that the first one leaves the same, and nothing for a name that is not like the others.
  assert.deepEqual(nameNotes([one("256 GB", "8 GB"), one("512 GB", "8 GB"), one("512 GB", "16 GB"), named("Mac mini")]), ["256 GB", "512 GB · 8 GB RAM", "512 GB · 16 GB RAM", ""]);
  // A product with no known storage needs something of its own. The others have their note already, so they stay short.
  assert.deepEqual(nameNotes([one("256 GB", "8 GB"), one("512 GB", "8 GB"), named(`${LAPTOP} Touch`)]), ["256 GB", "512 GB", "3-р бараа"]);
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
  ]) assert.deepEqual(plain(nameNotes([named(`${LAPTOP} No OS`, specs), other])), ["1-р бараа", "2-р бараа"], JSON.stringify(specs));
});

const priced = (name, value, specs = {}) => named(name, specs, { price: { state: "range", low: value, high: value } });

test("names that start the same get a note, wherever the screen cuts them", () => {
  for (const names of [
    ["SAMSUNG GALAXY TAB S10 FE WIFI 128GB GRAY", "SAMSUNG GALAXY TAB S10 FE WIFI 128GB BLUE"],
    ["SAMSUNG GALAXY WATCH ULTRA LTE SM-L705 BLUE", "SAMSUNG GALAXY WATCH ULTRA LTE SM-L705 GRAY"],
    ["Samsung Odyssey G5 Monitor 27 inch WQHD 165Hz", "Samsung Odyssey G5 Monitor 27 inch WQHD 180Hz"],
    // Seen in the browser at 320 px: all of these looked the same with no note when the code guessed where a name is cut.
    ["HUAWEI MATEBOOK D16 WINDOWS BLACK", "HUAWEI MATEBOOK D16 WINDOWS WHITE"],
    ["ТОГООНЫ ШИЛЭН ТАГТАЙ ИЖ БҮРДЭЛ BLACK", "ТОГООНЫ ШИЛЭН ТАГТАЙ ИЖ БҮРДЭЛ WHITE"],
    ["Galaxy Tab A7 SM-T225NZACOKD Gray", "Galaxy Tab A7 SM-T225NZACOKD Silver"],
    ["Монитор LG Ultra-Wide-Curved 34 BLACK", "Монитор LG Ultra-Wide-Curved 34 WHITE"],
    ["SAMSUNG MONITOR ODYSSEY G5", "SAMSUNG MONITOR ODYSSEY G5 CURVED EDITION"],
    // Nobody sees these differences.
    ["iPad Air 11 M4", "iPad  Air 11\u200b M4"],
    ["iPad Air 11 M4", "IPAD AIR 11 M4"],
  ]) {
    const [first, second] = nameNotes(names.map((name, index) => priced(name, index + 1)));
    assert.ok(first && second && first !== second, names[0]);
  }
});

test("a note is never made from the words of a name", () => {
  const notes = nameNotes([priced(`${LAPTOP} No FP, Win 11`, 1_000_000), priced(`${LAPTOP} FP, No OS`, 2_000_000)]);
  assert.match(notes[0], /^1.000.000₮$/);
  assert.match(notes[1], /^2.000.000₮$/);
  assert.doesNotMatch(notes.join(" "), /OS|FP/);
});

test("equal names get the price, or the place in the table", () => {
  const range = (low, high = low) => ({ state: "range", low, high });
  const one = (extra) => named("iPad 9", {}, { price: range(5_000), ...extra });
  const notes = (...products) => plain(nameNotes(products.map(one)));
  const [first, second, third] = notes({}, { price: range(5_000, 7_000) }, { price: { state: "sold_out", lastPrice: 5_000 } });
  assert.match(first, /^5.000₮$/);
  assert.match(second, /^5.000₮ - 7.000₮$/);
  assert.match(third, /^Дууссан 5.000₮$/);
  assert.deepEqual(notes({}, {}), ["1-р бараа", "2-р бараа"]);
  assert.deepEqual(notes({ price: null }, { price: null }, { price: null }), ["1-р бараа", "2-р бараа", "3-р бараа"]);
});

test("a text that another product has as its note already does not tell them apart", () => {
  // Shops write the spec values, so one can read like a price.
  const notes = nameNotes([priced("iPad 9", 9, { storage: stated("5₮") }), priced("iPad 9", 5), priced("iPad 9", 9, { storage: stated("2 TB") })]);
  assert.equal(new Set(notes).size, 3, JSON.stringify(notes));
});

test("two products with names that look the same never get the same note", () => {
  let seed = 1;
  const pick = (values) => values[(seed = (seed * 48_271) % 2_147_483_647) % values.length];
  const spec = () => pick([null, { state: "missing" }, stated("8 GB"), stated("16 GB"), stated("5₮"), differs("8 GB", "16 GB")]);
  for (let round = 0; round < 5_000; round += 1) {
    const products = Array.from({ length: pick([2, 3, 4]) }, () =>
      named(pick(["iPad 9", `${LAPTOP} Used`, `${LAPTOP} New`]), { storage: spec(), ram: spec(), chip: spec(), screen: spec() }, { price: pick([null, { state: "range", low: 5, high: 5 }, { state: "range", low: 9, high: 9 }, { state: "sold_out", lastPrice: 5 }]) }),
    );
    const notes = nameNotes(products);
    // The two laptop names start the same.
    const looks = products.map(({ name }) => name.slice(0, 20));
    looks.forEach((look, one) => looks.forEach((other, two) => {
      if (one < two && look === other) assert.notEqual(notes[one], notes[two], JSON.stringify({ round, notes, products }));
    }));
  }
});
