// A wrong price range or spec is worse than a missing one: an unsure listing stays out of the product.
import assert from "node:assert/strict";
import test from "node:test";
import { compareProducts, saysCellular } from "../../lib/compare.ts";
import { summarize } from "../../lib/report.ts";
import { ipadList } from "../../lib/spec-lists/ipad.ts";
import { USED_IPADS, usedPrice } from "../../lib/used-prices/ipad.ts";

let serial = 0;
const shop = (value) => ({ value, from: "shop" });
const titled = (value) => ({ value, from: "title" });
/** One listing as a scan saves it. Every call has its own address. */
const item = (seller, title, price, extra = {}) => ({ seller, title, price, url: `https://shop.example/p/${++serial}`, match: "exact", stock: "in_stock", confidence: 96, checkedAt: "2027-01-01T05:00:00.000Z", ...extra });
/** A saved report, through JSON as in the database. */
const report = (query, listings) => JSON.parse(JSON.stringify(summarize(query, null, null, [{ seller: "all", searchUrl: "https://shop.example", state: "found", listings }])));
const pick = (listing, reportId = "r1") => ({ reportId, url: listing.url, price: listing.price });
const compare = (reports, picks) => compareProducts(new Map(Object.entries(reports)), picks);
/** The products of a comparison that must work. */
const products = (reports, picks) => {
  const outcome = compare(reports, picks);
  assert.ok(outcome.ok, JSON.stringify(outcome));
  return outcome.products;
};
/** The product of `ticked`, compared with something unrelated. */
const productOf = (ticked, others = [], query = "query") => {
  const other = item("Z", "Dyson V15 Detect", 2_500_000);
  return products({ r1: report(query, [ticked, ...others]), r2: report("Dyson V15", [other]) }, [pick(ticked), pick(other, "r2")])[0];
};
const error = (reports, picks) => {
  const outcome = compare(reports, picks);
  assert.equal(outcome.ok, false);
  return outcome.error;
};
const prices = (product) => product.offers.map((offer) => offer.price);

const AIR_M4 = "Apple iPad Air 11 inch, M4 Chip, Wi-Fi, 128GB, Blue";

test("the picks: 2 to 4, each in a saved report, no product twice", () => {
  const air = item("A", AIR_M4, 2_999_000);
  const same = item("B", "iPad Air M4 11 inch 128GB Purple", 3_100_000);
  const bigger = item("B", "iPad Air M4 11 inch 256GB", 3_600_000);
  const mini = item("C", "iPad mini 6 64GB", 1_500_000);
  const reports = { r1: report("iPad Air", [air, same, bigger]), r2: report("iPad mini", [mini, { ...air }]), gone: null, text: "x" };
  assert.equal(products(reports, [pick(air), pick(mini, "r2"), pick(bigger)]).length, 3);
  assert.deepEqual(error(reports, [pick(air)]), { code: "pick_count", picks: [] });
  assert.deepEqual(error(reports, [1, 2, 3, 4, 5].map(() => pick(air))), { code: "pick_count", picks: [] });
  for (const id of ["nope", "gone", "text"]) assert.deepEqual(error(reports, [pick(air), pick(mini, id)]), { code: "report_missing", picks: [1] });
  assert.deepEqual(error(reports, [pick(air), { ...pick(mini, "r2"), price: 1 }]), { code: "listing_missing", picks: [1] });
  assert.deepEqual(error(reports, [pick(air), pick(mini)]), { code: "listing_missing", picks: [1] }, "the listing is in another report");
  assert.deepEqual(error(reports, [pick(mini, "r2"), pick(air), pick(same)]), { code: "same_product", picks: [1, 2] });
  assert.deepEqual(error(reports, [pick(same), pick(air, "r2")]), { code: "same_product", picks: [0, 1] }, "also across two reports");
});

test("the same listing twice is the same product, even when nothing else is known about it", () => {
  const plain = item("A", "iPad Air M4 (8th Generation)", 2_800_000);
  assert.equal(error({ r1: report("iPad Air", [plain]), r2: report("iPad", [plain]) }, [pick(plain), pick(plain, "r2")]).code, "same_product");
});

test("one address can hold two listings: the price finds the right one", () => {
  const url = "https://shop.example/search";
  const small = item("A", "iPad mini 6 64GB", 1_500_000, { url });
  const big = item("A", "iPad mini 6 256GB", 1_900_000, { url });
  const [first, second] = products({ r1: report("iPad mini 6", [small, big]) }, [pick(big), pick(small)]);
  assert.deepEqual([first.title, second.title], [big.title, small.title]);
});

test("one product of the saved list: same model and same storage", () => {
  const ticked = item("A", AIR_M4, 2_999_000);
  const product = productOf(ticked, [
    item("B", "iPad Air M4 11 inch 128GB Purple", 3_200_000),
    item("C", "iPad Air M4 11 inch 256GB", 3_700_000),
    item("D", "iPad Air 13 inch M4 128GB", 3_999_000),
    item("E", "iPad Air M4 11 inch", 2_000_000),
    item("F", "iPad Air M3 11 inch 128GB", 2_100_000),
  ]);
  assert.equal(product.modelId, "ipad-air-11-m4");
  assert.equal(product.name, "iPad Air 11-inch (M4) 128 GB");
  assert.deepEqual(product.offers.map(({ seller }) => seller), ["A", "B"]);
  assert.deepEqual(product.price, { state: "range", low: 2_999_000, high: 3_200_000 });
  assert.deepEqual(product.offers[0], { seller: "A", title: AIR_M4, price: 2_999_000, url: ticked.url, stock: "in_stock" });
  assert.equal(product.checkedAt.slice(0, 4), new Date().toISOString().slice(0, 4));
});

test("a model with no stated storage is not merged, not even with another one like it", () => {
  const ticked = item("A", "iPad Air M4 11 inch", 2_800_000);
  assert.deepEqual(prices(productOf(ticked, [item("B", "iPad Air M4 11 inch", 2_900_000), item("C", AIR_M4, 3_000_000)])), [2_800_000]);
});

test("no saved list: same words and no known spec that differs", () => {
  const ticked = item("A", "Xiaomi Redmi Note 13 8GB 256GB", 900_000, { specs: { ram: titled("8 GB"), storage: titled("256 GB") } });
  const product = productOf(ticked, [
    item("B", "Redmi Note 13 Xiaomi 8/256GB", 950_000, { specs: { ram: titled("8 GB"), storage: titled("256 GB") } }),
    item("C", "Xiaomi Redmi Note 13 256GB", 870_000, { specs: { storage: titled("256 GB"), screen: shop('6.67"') } }),
    item("D", "Xiaomi Redmi Note 13 128GB", 700_000, { specs: { storage: titled("128 GB") } }),
    item("E", "Xiaomi Redmi Note 13", 690_000),
    item("F", "Xiaomi Redmi Note 13 Pro 256GB", 1_200_000, { specs: { storage: titled("256 GB") } }),
    item("G", "Xiaomi Redmi Note 12 256GB", 650_000, { specs: { storage: titled("256 GB") } }),
  ]);
  assert.equal(product.modelId, null);
  assert.equal(product.name, ticked.title);
  assert.deepEqual(product.offers.map(({ seller }) => seller), ["C", "A", "B"]);
  assert.deepEqual(product.specs.screen, { state: "stated", value: '6.67"', sellers: ["C"] });
  assert.deepEqual(product.specs.chip, { state: "missing" });
});

test("no saved list: a model letter, a Plus and a model number equal to the RAM stay in the words", () => {
  const apart = [
    ["Xbox Series X 1TB", "Xbox Series S 1TB"],
    ["Surface Pro X", "Surface Pro"],
    ["Galaxy Tab A9 +", "Galaxy Tab A9"],
    ["Redmi 12 12/256GB", "Redmi 12/256GB"],
    ["WD Blue 1TB SSD", "WD Red 1TB SSD"],
    ["WD Blue 1TB SSD", "WD Blue 1TB"],
    ["ASUS Vivobook 15 Intel 8GB 512GB", "ASUS Vivobook 15 AMD 8GB 512GB"],
    ["Lenovo IdeaPad Slim 3 i5-13420H 8GB 512GB SSD", "Lenovo IdeaPad Slim 3 8GB 512GB SSD"],
  ];
  // Old reports with no specs: the titles are read again.
  for (const [one, two] of apart) assert.equal(productOf(item("A", one, 1_500_000), [item("B", two, 1_600_000)]).offers.length, 1, `${one} / ${two}`);
  assert.equal(productOf(item("A", "Lenovo V15 G4 i5-13420H 8GB 512GB SSD", 1_500_000), [item("B", "Lenovo V15 G4 Intel Core i5-13420H, 8GB RAM, 512GB SSD", 1_600_000)]).offers.length, 2);
});

test("no saved list: a listing that fits two different products is in neither", () => {
  const eight = item("A", "Xiaomi Pad 6 128GB", 1_000_000, { specs: { storage: titled("128 GB"), ram: shop("6 GB") } });
  const twelve = item("B", "Xiaomi Pad 6 128GB", 1_100_000, { specs: { storage: titled("128 GB"), ram: shop("8 GB") } });
  const silent = item("C", "Xiaomi Pad 6 128GB", 1_200_000, { specs: { storage: titled("128 GB") } });
  const alsoSilent = { ...silent, url: "https://shop.example/silent", price: 1_250_000 };
  const found = products({ r1: report("Xiaomi Pad 6", [eight, twelve, silent, alsoSilent]) }, [pick(eight), pick(twelve), pick(silent)]);
  assert.deepEqual(found.map(prices), [[1_000_000], [1_100_000], [1_200_000]]);
});

test("sold-out offers stay out of the range but stay in the list of shops", () => {
  const ticked = item("A", AIR_M4, 2_500_000, { stock: "out_of_stock" });
  const product = productOf(ticked, [item("B", AIR_M4, 2_999_000), item("C", AIR_M4, 3_100_000, { stock: "unknown" })]);
  assert.deepEqual(product.price, { state: "range", low: 2_999_000, high: 3_100_000 });
  assert.deepEqual(product.offers.map(({ seller, stock }) => [seller, stock]), [["A", "out_of_stock"], ["B", "in_stock"], ["C", "unknown"]]);
});

test("everything sold out: no range, the price of the ticked listing is the last one", () => {
  const ticked = item("A", AIR_M4, 2_999_000, { stock: "out_of_stock" });
  const product = productOf(ticked, [item("B", AIR_M4, 2_500_000, { stock: "out_of_stock" })]);
  assert.deepEqual(product.price, { state: "sold_out", lastPrice: 2_999_000 });
});

test("a ticked near listing gets the range of its own product", () => {
  const near = { match: "near" };
  const ticked = item("A", "iPad Pro 11 M4 256GB", 3_900_000, near);
  const product = productOf(ticked, [item("B", "iPad Pro 11 M4 256GB", 4_100_000, near), item("C", AIR_M4, 2_999_000), item("D", "iPad Pro 11 M4 256GB", 3_500_000, { ...near, stock: "out_of_stock" })], "iPad Air");
  assert.deepEqual(product.price, { state: "range", low: 3_900_000, high: 4_100_000 });
});

test("a cheap outlier never becomes the low end", () => {
  const laptop = (price, extra) => item("A", "Lenovo IdeaPad Slim 3", price, extra);
  for (const extra of [{}, { match: "near" }]) {
    const film = item("F", "Lenovo IdeaPad Slim 3", 89_000, extra);
    assert.deepEqual(prices(productOf(laptop(1_900_000, extra), [film, laptop(2_100_000, extra)])), [1_900_000, 2_100_000]);
    // Two listings are too few for the report's rule, and a sold-out price is still evidence.
    assert.deepEqual(productOf(laptop(1_900_000, extra), [film]).price, { state: "range", low: 1_900_000, high: 1_900_000 });
    assert.deepEqual(productOf(laptop(1_900_000, { ...extra, stock: "out_of_stock" }), [film]).price, { state: "sold_out", lastPrice: 1_900_000 });
  }
});

test("a ticked outlier is shown alone and does not get the specs of the device it is named after", () => {
  const film = item("F", 'Macbook Air 13.6" M2(2022)', 255_920);
  const laptops = [2_590_000, 3_290_000, 4_200_000].map((price) => item("A", 'MacBook Air 13.6" M2 8GB 256GB SSD', price));
  const product = productOf(film, laptops, "MacBook Air");
  assert.deepEqual(prices(product), [255_920]);
  assert.equal(product.modelId, null);
  assert.equal(productOf(laptops[0], [film, laptops[1]], "MacBook Air").modelId, "macbook-air-13-m2");
  // The report calls it an outlier next to other models only.
  const others = [4_100_000, 4_300_000, 4_600_000].map((price) => item("A", 'MacBook Air 13.6" M4 16GB 256GB SSD', price));
  assert.equal(productOf(film, others, "MacBook Air").modelId, null);
  // The same when the report has all of them as near.
  const near = (listing) => ({ ...listing, match: "near" });
  assert.equal(productOf(near(film), laptops.map(near), "MacBook Air").modelId, null);
});

test("an accessory named like the device gets nothing from the saved list", () => {
  const film = item("F", "iPad Air 11 M4 128GB", 2_900_000, { url: "https://shop.example/screen-protector-ipad-air-11-m4" });
  const product = productOf(film, [item("A", AIR_M4, 2_999_000)], "iPad Air 11 case");
  assert.deepEqual([product.modelId, product.used, product.offers.length], [null, null, 1]);
});

test("specs: a saved list wins and names both screen sizes", () => {
  const ticked = item("A", AIR_M4, 2_999_000, { specs: { screen: titled('11"'), ram: shop("8 GB"), storage: titled("128 GB"), chip: titled("M4") } });
  assert.deepEqual(productOf(ticked).specs, {
    screen: { state: "list", value: '10.9"', marketed: '11"' },
    ram: { state: "list", value: "12 GB" },
    storage: { state: "stated", value: "128 GB", sellers: ["A"] },
    chip: { state: "list", value: "M4" },
  });
  const galaxy = productOf(item("A", "Samsung Galaxy S26 256GB", 4_000_000, { specs: { chip: shop("Exynos 2600"), storage: titled("256 GB") } }));
  assert.deepEqual(galaxy.specs.chip, { state: "list", value: "Snapdragon 8 Elite Gen 5 (North America/CN/JP) / Exynos 2600 (ROW)" });
  assert.deepEqual(galaxy.specs.screen, { state: "list", value: '6.3"' });
});

test("specs: the range of a list is only for what no shop states", () => {
  const specs = (title, stated = {}) => productOf(item("A", title, 4_000_000, { specs: stated })).specs;
  const silent = specs("iPad Pro 11 M4");
  assert.deepEqual(silent.ram, { state: "list", range: { min: "8 GB", max: "16 GB" } });
  assert.deepEqual(silent.storage, { state: "list", range: { min: "256 GB", max: "2 TB" } });
  assert.deepEqual(specs("iPad Pro 11 M4 1TB", { storage: titled("1 TB") }).ram, { state: "list", value: "16 GB" });
  assert.deepEqual(specs("iPad Pro 11 M4 1TB", { storage: titled("1 TB"), ram: shop("8 GB") }).ram, { state: "stated", value: "8 GB", sellers: ["A"] });
  // The list has no rule for this size.
  assert.deepEqual(specs("Samsung Galaxy S23 Ultra 256GB", { storage: titled("256 GB") }).ram, { state: "list", range: { min: "8 GB", max: "12 GB" } });
});

test("specs: shops that do not agree are all named", () => {
  // 1 TB comes with one RAM size only, so the shops' texts do not split the product.
  const pro = (seller, ram) => item(seller, "iPad Pro 11 M4 1TB", 6_000_000, { specs: { storage: titled("1 TB"), ...(ram ? { ram: shop(ram) } : {}) } });
  const product = productOf(pro("A", "8 GB"), [pro("B", "16 GB"), pro("C", "8 GB"), pro("C", "8 GB"), pro("D")]);
  assert.deepEqual(product.specs.ram, { state: "differs", values: [{ value: "8 GB", sellers: ["A", "C"] }, { value: "16 GB", sellers: ["B"] }] });
  assert.equal(product.name, "iPad Pro 11-inch (M4) 1 TB");
});

const air = (seller, price, ram, extra = {}) => item(seller, "MacBook Air 13 M2 256GB", price, { specs: { storage: titled("256 GB"), ...(ram ? { ram: shop(ram) } : {}) }, ...extra });

test("different RAM of a model sold with several is two products", () => {
  const [eight, sixteen, other8, other16, silent] = [air("A", 3_000_000, "8 GB"), air("B", 3_800_000, "16 GB"), air("C", 3_200_000, "8 GB"), air("D", 4_000_000, "16 GB"), air("E", 3_500_000)];
  const reports = { r1: report("MacBook Air", [eight, sixteen, other8, other16, silent]) };
  const found = products(reports, [pick(eight), pick(sixteen), pick(silent)]);
  assert.deepEqual(found.map(prices), [[3_000_000, 3_200_000], [3_800_000, 4_000_000], [3_500_000]]);
  assert.deepEqual(found.map(({ name }) => name), ["MacBook Air 13-inch (M2) 8 GB / 256 GB", "MacBook Air 13-inch (M2) 16 GB / 256 GB", "MacBook Air 13-inch (M2) 256 GB"]);
  assert.deepEqual(found[1].specs.ram, { state: "stated", value: "16 GB", sellers: ["B", "D"] });
});

test("a silent listing joins when every stated RAM is the same", () => {
  assert.deepEqual(prices(productOf(air("A", 3_000_000, "8 GB"), [air("B", 3_100_000, "8 GB"), air("C", 3_200_000)])), [3_000_000, 3_100_000, 3_200_000]);
  assert.deepEqual(prices(productOf(air("C", 3_200_000), [air("B", 3_100_000, "8 GB")])), [3_100_000, 3_200_000]);
});

test("a model with one RAM size is not split by a shop's wrong RAM text", () => {
  const ipad = (seller, ram) => item(seller, AIR_M4, 2_999_000, { specs: { storage: titled("128 GB"), ram: shop(ram) } });
  const product = productOf(ipad("A", "8 GB"), [ipad("B", "12 GB")]);
  assert.equal(product.offers.length, 2);
  assert.equal(product.name, "iPad Air 11-inch (M4) 128 GB");
});

test("an iPad that says Cellular is its own product", () => {
  const wifi = item("A", AIR_M4, 2_999_000);
  const silent = item("B", "iPad Air M4 11 inch 128GB", 3_100_000);
  const cell = item("C", "iPad Air M4 11 inch 128GB Wi-Fi + Cellular", 3_900_000);
  const lte = item("D", "iPad Air M4 11 inch 128GB LTE", 4_100_000);
  const found = products({ r1: report("iPad Air", [wifi, silent, cell, lte]) }, [pick(wifi), pick(cell)]);
  assert.deepEqual(found.map(prices), [[2_999_000, 3_100_000], [3_900_000, 4_100_000]]);
  assert.deepEqual(found.map(({ name }) => name), ["iPad Air 11-inch (M4) 128 GB", "iPad Air 11-inch (M4) 128 GB Cellular"]);
  assert.equal(found[1].modelId, "ipad-air-11-m4");
});

test("the words for Cellular, whole and not denied", () => {
  for (const words of ["CELLULAR", "lte", "4G", "5G", "SIM", "eSIM", "сим", "СИМ картаар", "Wi-Fi+5G", "(Sim)", "nano sim", "+ сим,"]) assert.equal(saysCellular(`iPad 128GB ${words}`), true, words);
  for (const words of ["Wi-Fi", "no sim", "No SIM", "without sim", "simгүй", "sim гүй", "sim-гүй", "симгүй", "сим гүй", "СИМГҮЙ", "SIM ГҮЙ", "similar", "симтэй", "4GB", "24g", "5gen", "ultralte", "Симфони"]) assert.equal(saysCellular(`iPad 128GB ${words}`), false, words);
  // Every phone has a SIM.
  assert.equal(productOf(item("A", "Samsung Galaxy S25 256GB 5G eSIM", 3_000_000)).name, "Galaxy S25 256 GB");
});

test("one listing in two searches is the same product also after its price changed", () => {
  for (const title of ["iPad Air M4 11 inch", "MacBook Air 13 M2", "Redmi 12/256GB"]) {
    const before = item("A", title, 2_800_000);
    const after = { ...before, price: 2_750_000 };
    assert.equal(error({ r1: report("one", [before]), r2: report("two", [after]) }, [pick(before), pick(after, "r2")]).code, "same_product", title);
    // Inside one report the price tells two listings of one address apart.
    assert.equal(products({ r1: report("one", [before, after]) }, [pick(before), pick(after)]).length, 2, title);
  }
  const small = item("A", "iPad Air M4 11 inch", 2_800_000, { specs: { storage: shop("128 GB") } });
  const big = { ...small, price: 3_400_000, specs: { storage: shop("256 GB") } };
  assert.equal(products({ r1: report("one", [small]), r2: report("two", [big]) }, [pick(small), pick(big, "r2")]).length, 2);
});

const dearIpads = () => [2_000_000, 3_000_000, 4_000_000].map((price) => item("A", AIR_M4, price));

test("a real used iPad far below the report's other prices keeps its saved model", () => {
  const old = item("B", "iPad 8th gen 32GB", 490_000);
  const product = productOf(old, dearIpads(), "iPad");
  assert.equal(product.modelId, "ipad-8");
  assert.equal(product.used.low, 490_000);
  assert.equal(product.specs.chip.state, "list");
  assert.equal(product.maybeAccessory, false);
  const tooCheap = productOf(item("B", "iPad 8th gen 32GB", 400_000), dearIpads(), "iPad");
  assert.deepEqual([tooCheap.modelId, tooCheap.maybeAccessory], [null, true]);
});

test("a listing that may be an accessory is marked", () => {
  const laptops = [2_590_000, 3_290_000, 4_200_000].map((price) => item("A", 'MacBook Air 13.6" M2 8GB 256GB SSD', price));
  const film = item("F", 'Macbook Air 13.6" M2(2022)', 255_920);
  assert.equal(productOf(film, laptops, "MacBook Air").maybeAccessory, true, "an outlier of the report");
  assert.equal(productOf(laptops[0], laptops.slice(1), "MacBook Air").maybeAccessory, false);
  // Two listings are too few for the report's rule: only the rule for one name sees it.
  const small = item("F", "Lenovo IdeaPad Slim 3", 89_000);
  assert.equal(productOf(small, [item("A", "Lenovo IdeaPad Slim 3", 1_900_000)]).maybeAccessory, true, "an outlier of its name");
  const bag = item("A", "iPad Air M4 11 inch 128GB цүнх", 2_900_000);
  assert.equal(productOf(bag, [], "iPad Air").maybeAccessory, true, "unsure");
  assert.equal(productOf(bag, [], "iPad Air цүнх").maybeAccessory, false, "the search asked for the bag");
  // An old report can still hold one that the search drops today.
  const cover = item("A", "iPad Air case", 2_900_000);
  assert.equal(productOf(cover, [], "iPad Air").maybeAccessory, true, "surely an accessory");
  assert.equal(productOf(cover, [], "iPad Air case").maybeAccessory, false, "the search asked for the case");
  for (const query of [undefined, 7]) assert.equal(products({ r1: { query, exact: [bag, ...laptops] } }, [pick(bag), pick(laptops[0])])[0].maybeAccessory, true);
});

test("specs: a short chip name agrees with the full one", () => {
  const laptop = (seller, chip) => item(seller, "Lenovo Legion 5", 3_000_000, { specs: { chip: shop(chip) } });
  const chip = (...chips) => {
    const [ticked, ...others] = chips.map((name, index) => laptop("ABC"[index], name));
    return productOf(ticked, others).specs.chip;
  };
  assert.deepEqual(chip("Core i5", "Core i5-13420H"), { state: "stated", value: "Core i5-13420H", sellers: ["A", "B"] });
  assert.deepEqual(chip("Ryzen 5 5500U", "Ryzen 5"), { state: "stated", value: "Ryzen 5 5500U", sellers: ["A", "B"] });
  const pair = "Snapdragon 8 Elite Gen 5 (US/CN) / Exynos 2600 (ROW)";
  assert.deepEqual(chip("Exynos 2600", pair), { state: "stated", value: pair, sellers: ["A", "B"] });
  // Another chip, not a shorter name: two products.
  for (const [one, two] of [["M4", "M4 Pro"], ["Snapdragon 8 Elite", "Snapdragon 8 Elite Gen 5"], ["Core i5", "Core i7-1255U"], ["Exynos 2500", pair]]) assert.deepEqual(chip(one, two), { state: "stated", value: one, sellers: ["A"] });
  assert.deepEqual(chip("Core i5", "Core i5-13420H", "Core i5-1235U"), { state: "stated", value: "Core i5", sellers: ["A"] }, "it can be either");
});

test("an old report with no specs: the title is read again", () => {
  const product = productOf(item("A", "Lenovo V15 G4 i5-13420H 8GB 512GB SSD 15.6 inch", 1_999_900));
  assert.deepEqual(Object.values(product.specs).map(({ value }) => value), ['15.6"', "8 GB", "512 GB", "Core i5-13420H"]);
});

test("a new report: a listing with no specs had nothing sure to read, so its title is not read again", () => {
  const ticked = item("A", "Lenovo V15 G4 i5-13420H 8GB 512GB SSD", 1_999_900);
  const product = productOf(ticked, [item("B", "Something 128GB", 2_000_000, { specs: { storage: titled("128 GB") } })]);
  assert.deepEqual(product.specs.ram, { state: "missing" });
});

test("stored data of any shape: a broken listing is skipped and nothing throws", () => {
  const ticked = item("A", AIR_M4, 2_999_000);
  const mini = item("C", "iPad mini 6 64GB", 1_500_000, { url: "https://shop.example/100%-new" });
  const broken = [null, 5, "x", [], {}, { ...ticked, price: "1" }, { ...ticked, price: -5 }, { ...ticked, price: NaN }, { ...ticked, title: null }, { ...ticked, title: "  " }, { ...ticked, url: 7 }, { ...ticked, seller: undefined }];
  const specs = [null, "x", [], { ram: 5, screen: null, storage: { value: 128 }, chip: { value: "" } }, { storage: { value: "a lot", from: "title" } }];
  const shapes = [
    { exact: [...broken, ticked, mini] },
    { near: [ticked, mini], exact: "no", sources: { listings: 1 } },
    { sources: [null, {}, { listings: null }, { listings: [...broken, ticked, mini] }], exact: null },
    ...specs.map((value) => ({ exact: [{ ...ticked, specs: value, match: 1, stock: "?" }, mini] })),
  ];
  for (const shape of shapes) {
    const [product] = products({ r1: shape }, [pick(ticked), pick(mini)]);
    assert.deepEqual([product.modelId, prices(product), product.checkedAt], ["ipad-air-11-m4", [2_999_000], null]);
  }
  for (const empty of [{}, { kind: "compare", version: 1 }, { exact: broken }]) assert.equal(error({ r1: empty }, [pick(ticked), pick(mini)]).code, "listing_missing");
  for (const reports of [{}, { r1: [] }, { r1: undefined }]) assert.equal(error(reports, [pick(ticked), pick(mini)]).code, "report_missing");
});

test("outside text does not make it slow", () => {
  const long = (text) => text.repeat(200_000 / text.length);
  const listings = ["8gb ", "+ ", "1/", "a ", "ipad ", " \t"].map((text, index) => item("A", `x${long(text)}`, 1_000_000 + index, { url: `https://shop.example/${index}${long("%20")}` }));
  const good = [item("A", AIR_M4, 2_999_000), item("B", "iPad mini 6 64GB", 1_500_000)];
  const start = performance.now();
  products({ r1: { exact: [...listings, ...listings.map((entry, index) => ({ ...entry, url: `https://shop.example/l${index}` })), ...good] } }, good.map((listing) => pick(listing)));
  assert.ok(performance.now() - start < 200);
});

test("used iPad prices: every model is in the saved list, with its dates and what the price covers", () => {
  const models = new Map(ipadList.models.map((model) => [model.id, model]));
  assert.equal(USED_IPADS.length, 26);
  assert.equal(new Set(USED_IPADS.map(({ modelId }) => modelId)).size, 26);
  for (const { modelId, low, high, checkedAt, note } of USED_IPADS) {
    assert.ok(models.has(modelId), modelId);
    assert.ok(low >= 400_000 && low <= high && high <= 6_000_000, modelId);
    assert.equal(checkedAt, "2027-01-01");
    const sizes = ipadList.models.filter(({ generation }) => generation === models.get(modelId).generation);
    assert.ok(note.includes("Unegui, Facebook"), modelId);
    assert.equal(note.includes("хоёр хэмжээ"), sizes.length === 2, `${modelId}: one price for both sizes`);
    // Both sizes of a generation have the same price.
    for (const { id } of sizes) assert.equal(usedPrice(id)?.low, low, id);
    assert.ok(!/https?:|\d{8}/.test(note), "no link and no phone number");
  }
  assert.equal(new Set(USED_IPADS.map(({ modelId }) => models.get(modelId).generation)).size, 18);
});

test("used iPad prices: as on the poster, and nothing where it has no used price", () => {
  const price = (id) => { const found = usedPrice(id); return found && [found.low, found.high]; };
  assert.deepEqual(price("ipad-a16"), [1_000_000, 1_800_000]);
  assert.deepEqual(price("ipad-air-13-m4"), [2_100_000, 2_950_000]);
  assert.deepEqual(price("ipad-air-4"), [650_000, 650_000]);
  assert.match(usedPrice("ipad-pro-11-2020").note, /Pencil, гартай/);
  for (const none of ["ipad-7", "ipad-air-3", "ipad-pro-11-2018", "ipad-mini-a20-pro", "iphone-15", "constructor"]) assert.equal(usedPrice(none), null, none);
  assert.equal(productOf(item("A", AIR_M4, 2_999_000)).used.high, 2_950_000);
  assert.equal(productOf(item("A", "Samsung Galaxy S25 256GB", 3_000_000)).used, null);
});
