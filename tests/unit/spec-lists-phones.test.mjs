// A wrong match shows a wrong spec, so most of these tests name the titles that must give null.
import assert from "node:assert/strict";
import test from "node:test";
import { galaxySList } from "../../lib/spec-lists/galaxy-s.ts";
import { ipadList } from "../../lib/spec-lists/ipad.ts";
import { matchModel } from "../../lib/spec-lists/index.ts";
import { iphoneList } from "../../lib/spec-lists/iphone.ts";

const id = (title) => matchModel(title)?.id ?? null;
/** Every title of the table must give the id next to it. */
const check = (table) => {
  for (const [title, expected] of table) assert.equal(id(title), expected, title);
};
const nulls = (titles) => check(titles.map((title) => [title, null]));
const phones = [...iphoneList.models, ...galaxySList.models];

test("list: the saved ids, which never change", () => {
  assert.deepEqual(iphoneList.models.map((model) => model.id), [
    "iphone-12-mini", "iphone-12", "iphone-12-pro", "iphone-12-pro-max",
    "iphone-13-mini", "iphone-13", "iphone-13-pro", "iphone-13-pro-max",
    "iphone-se-2022",
    "iphone-14", "iphone-14-plus", "iphone-14-pro", "iphone-14-pro-max",
    "iphone-15", "iphone-15-plus", "iphone-15-pro", "iphone-15-pro-max",
    "iphone-16", "iphone-16-plus", "iphone-16-pro", "iphone-16-pro-max", "iphone-16e",
    "iphone-17", "iphone-air", "iphone-17-pro", "iphone-17-pro-max", "iphone-17e",
    "iphone-18-pro", "iphone-18-pro-max", "iphone-duo",
  ]);
  assert.deepEqual(galaxySList.models.map((model) => model.id), [
    "galaxy-s21", "galaxy-s21-plus", "galaxy-s21-ultra", "galaxy-s21-fe",
    "galaxy-s22", "galaxy-s22-plus", "galaxy-s22-ultra",
    "galaxy-s23", "galaxy-s23-plus", "galaxy-s23-ultra", "galaxy-s23-fe",
    "galaxy-s24", "galaxy-s24-plus", "galaxy-s24-ultra", "galaxy-s24-fe",
    "galaxy-s25", "galaxy-s25-plus", "galaxy-s25-ultra", "galaxy-s25-edge", "galaxy-s25-fe",
    "galaxy-s26", "galaxy-s26-plus", "galaxy-s26-ultra", "galaxy-s26-fe",
  ]);
});

test("list: ids and names are unique over all lists, and every name finds its own entry", () => {
  const all = [...ipadList.models, ...phones];
  for (const key of ["id", "name"]) assert.equal(new Set(all.map((model) => model[key])).size, all.length);
  // spec-lists.test.mjs wants null for the bare "iPhone Air", so that one is checked with its storage.
  for (const model of phones) assert.equal(id(model.id === "iphone-air" ? "iPhone Air 256GB" : model.name), model.id, model.name);
});

test("list: every value has the one written form", () => {
  const sizes = ["64 GB", "128 GB", "256 GB", "512 GB", "1 TB", "2 TB"];
  for (const model of phones) {
    assert.match(model.screen, /^\d\.\d"$/, model.id);
    for (const { value, region } of model.chips) {
      assert.match(value, /^(?:A\d\d(?: Pro)?|Snapdragon (?:888|8 Gen [123]|8 Elite(?: Gen 5)?)|Exynos \d{4}e?)$/, model.id);
      assert.equal(Boolean(region), model.chips.length > 1, model.id);
    }
    for (const size of [model.ram.min, model.ram.max]) assert.match(size, /^(?:4|6|8|12|16) GB$/, model.id);
    const places = model.storageSizes.map((size) => sizes.indexOf(size));
    assert.ok(!places.includes(-1) && places.every((place, at) => !at || place > places[at - 1]), model.id);
    assert.deepEqual(model.storage, { min: model.storageSizes[0], max: model.storageSizes.at(-1) }, model.id);
    for (const { storage, ram } of model.ramByStorage?.rules ?? []) {
      assert.ok(storage.every((size) => model.storageSizes.includes(size)), model.id);
      assert.ok([model.ram.min, model.ram.max].includes(ram), model.id);
    }
    if (model.ramByStorage) assert.match(model.ramByStorage.source.url, /^https:\/\//);
  }
});

test("list: some entries in full", () => {
  const { storage, ...pro } = matchModel("iPhone 15 Pro Max 256GB");
  assert.deepEqual(storage, { min: "256 GB", max: "1 TB" });
  assert.deepEqual(pro, { id: "iphone-15-pro-max", name: "iPhone 15 Pro Max", screen: '6.7"', chips: [{ value: "A17 Pro" }], ram: { min: "8 GB", max: "8 GB" }, storageSizes: ["256 GB", "512 GB", "1 TB"] });
  const plus = matchModel("Samsung Galaxy S26+ /256GB/ Blue Sky");
  assert.deepEqual([plus.id, plus.screen, plus.ram.min, plus.storageSizes], ["galaxy-s26-plus", '6.7"', "12 GB", ["256 GB", "512 GB"]]);
  assert.deepEqual(plus.chips, [{ value: "Snapdragon 8 Elite Gen 5", region: "North America/CN/JP" }, { value: "Exynos 2600", region: "ROW" }]);
});

test("match: real shop titles of a Galaxy S (2027-01-01)", () => {
  check([
    ["Samsung Galaxy S26+,12GB, 256GB, Violet", "galaxy-s26-plus"],
    ["Samsung Galaxy S26+, 12GB, 512GB, Black", "galaxy-s26-plus"],
    ["Samsung Galaxy S26+ /512GB/ Cobalt Violet", "galaxy-s26-plus"],
    ["Samsung Galaxy S26, 12GB, 512GB, Blue", "galaxy-s26"],
    ["Samsung Galaxy S26 12GB, 256GB, Black", "galaxy-s26"],
    ["Samsung Galaxy S26 /256GB/ Sky Blue", "galaxy-s26"],
    ["Samsung Galaxy S26 /used/", "galaxy-s26"],
    ["Samsung Galaxy S26 Ultra /256GB/ Cobalt Violet", "galaxy-s26-ultra"],
    ["Samsung Galaxy S25+ 256GB", "galaxy-s25-plus"],
    ["Samsung Galaxy S25 ultra 256Gb  ", "galaxy-s25-ultra"],
    ["Samsung Galaxy S25 12+128GB, Navy ( Гар Утас )", "galaxy-s25"],
    ["Samsung Galaxy S24 Ultra", "galaxy-s24-ultra"],
    ["Samsung Galaxy S23 Plus", "galaxy-s23-plus"],
    ["Samsung Galaxy S23", "galaxy-s23"],
  ]);
  nulls([
    "Samsung Galaxy Wide7 128gb",
    "Samsung Galaxy Watch 8, 40mm, Silver",
    "Samsung Galaxy Tab S9 FE SM-X510 8GB 256GB SSD Silver",
    "Samsung Galaxy Tab S10+ SM-X820 12GB 256GB SSD Platinium Silver",
    "Samsung Galaxy Buds2 Pro",
    "Samsung Galaxy Buds 4 Pro, White",
    "Samsung Galaxy Book 3 360 i5-1340P 8GB 512GB SSD FHD",
    "Samsung Galaxy A36 5G 128GB Awesome Lime",
    "Samsung Galaxy A15 128GB",
  ]);
});

test("match: the ways sellers write a name", () => {
  check([
    ["iPhone15ProMax", "iphone-15-pro-max"],
    ["Apple iPhone 15 Pro Max 256GB Natural Titanium", "iphone-15-pro-max"],
    ["iPhone-13 mini (64GB)", null],
    ["iPhone-13 mini (128GB)", "iphone-13-mini"],
    ["iphone13 128gb", "iphone-13"],
    ["iPhone 13Pro256GB", "iphone-13-pro"],
    ["айфон 13 про макс", "iphone-13-pro-max"],
    ["Шинэ Айфон 15 плас 128гб хар", "iphone-15-plus"],
    ["iPhone 15+ 128GB", "iphone-15-plus"],
    ["iPhone 16e 128GB White", "iphone-16e"],
    ["iPhone 16 E 128GB", "iphone-16e"],
    ["iPhone Air 256GB Sky Blue", "iphone-air"],
    ["iPhone 17 Air", "iphone-air"],
    ["iPhone Duo 1TB Night Sky", "iphone-duo"],
    ["iPhone SE 2022", "iphone-se-2022"],
    ["iPhone SE3 64GB", "iphone-se-2022"],
    ["iPhone SE (3rd generation) 64GB", "iphone-se-2022"],
    ["самсунг галакси S24 ультра 256гб", "galaxy-s24-ultra"],
    ["Samsung Galaxy S 25", "galaxy-s25"],
    ["Samsung S25Ultra", "galaxy-s25-ultra"],
    ["S25 Ultra 512GB", "galaxy-s25-ultra"],
    ["Samsung \u042125", "galaxy-s25"],
    ["Galaxy S25 Plus", "galaxy-s25-plus"],
    ["Samsung Galaxy S24FE 5G", "galaxy-s24-fe"],
    ["Galaxy S25 Edge 12/256GB Titanium Jetblack", "galaxy-s25-edge"],
  ]);
});

test("match: words that only describe the phone", () => {
  check([
    ["iPhone 13 128GB used Midnight", "iphone-13"],
    ["iPhone 14 Pro 128GB Deep Purple (хуучин)", "iphone-14-pro"],
    ["iPhone 12 (PRODUCT)RED 64GB", "iphone-12"],
    ["iPhone 13 128GB 1 жил баталгаа", "iphone-13"],
    ["iPhone 16 Dual SIM", "iphone-16"],
    ["iPhone 16 E-SIM 128GB", "iphone-16"],
    ["iPhone 16 eSIM", "iphone-16"],
    ["iPhone 13 A15 Bionic", "iphone-13"],
    ["iPhone 15 Pro A17 Pro 128GB", "iphone-15-pro"],
    ['iPhone 15 Pro 6.1" 128GB', "iphone-15-pro"],
    ["Samsung Galaxy S24 Exynos 2400 8/256GB", "galaxy-s24"],
  ]);
  nulls(["iPhone 13 A16 Bionic", "iPhone 15 A16 Pro", "iPhone 15 Pro 6.7 inch", "Galaxy S25 Exynos 2400", "Galaxy S25 FE Exynos 2400e"]);
});

test("match: memory the model was never sold with gives null", () => {
  nulls([
    "iPhone 13 64GB", "iPhone 13 1TB", "iPhone 15 Pro Max 128GB", "iPhone 13 16GB", "iPhone 13 8/128GB", "iPhone 12 512",
    "Samsung Galaxy S26 128GB", "Samsung Galaxy S25 8GB 256GB", "Galaxy S25+ 128GB", "Galaxy S26 128 650 000₮",
  ]);
  check([
    ["iPhone 12 128GB", "iphone-12"],
    ["iPhone 12/128GB", "iphone-12"],
    ["iPhone 13,128GB", "iphone-13"],
    ["iPhone 13 4GB RAM 128GB", "iphone-13"],
    ["Galaxy S25 256GB+12GB", "galaxy-s25"],
  ]);
});

test("match: a memory size or a price is never the model", () => {
  nulls([
    "iPhone 12GB 256GB", "iPhone 12 GB", "iPhone 16 RAM 256GB", "iPhone 128GB", "iPhone 64",
    "iPhone 13.5 сая", "iPhone 13,500,000₮", "iPhone 12 650 000₮", "iPhone 12 650 000", "iPhone 12 сая", "iPhone 12-15 сая", "iPhone 13₮",
    "iPhone SE 3 сая", "iPhone SE 3.5 сая", "iPhone SE 3-3.5 сая", "iPhone SE 3 650 000₮", "iPhone 15%", "iPhone 13 89%", "iPhone 13 зай 89%",
    "iPhone 12 сарын баталгаа", "iPhone 12 ширхэг", "iPhone 12 1m", "iPhone 12 650 000₮ 128GB", "iPhone 13 2 сар хэрэглэсэн", "iPhone 13 2021 онд авсан",
  ]);
  check([
    ["iPhone 13 1 250 000₮", "iphone-13"],
    ["iPhone 13 128 650 000₮", "iphone-13"],
    ["iPhone 13 128GB 1,250,000₮", "iphone-13"],
    ["iPhone 12 650k", "iphone-12"],
    ["iPhone 12 - 650,000₮", "iphone-12"],
    ["iPhone 13 1.2 сая", "iphone-13"],
    ["Samsung S21-850 000", "galaxy-s21"],
  ]);
});

test("match: two products in one title give null", () => {
  nulls([
    "iPhone 13, 14 Pro", "iPhone 13/14", "iPhone 13 Pro / Pro Max", "iPhone 13 iPhone 14", "iPhone 13-14 Pro", "iPhone 12 mini, 13 650 000₮",
    "iPhone 15 Pro, Max", "iPhone 13, A15 128GB", "iPhone 13, Samsung S21", "iPhone 13, iPad Air 5", "iPhone 13 + AirPods",
    "S25/S25+", "Samsung S24/25", "Samsung Galaxy S25 + Buds", "Galaxy S25 Ultra, S24", "Samsung S25, A15",
  ]);
});

test("match: a plus that may join something is not a Plus model", () => {
  nulls(["Galaxy S25+256GB", "Galaxy S25 + 256GB", "iPhone 15+128GB", "iPhone 13+", "iPhone 12+ 128GB", "Galaxy S25 Ultra+"]);
});

test("match: parts, accessories, copies and other wordings give null", () => {
  for (const name of ["iPhone 13", "iPhone 12", "Samsung Galaxy S24 Ultra"]) {
    assert.notEqual(id(name), null);
    for (const word of [
      "дэлгэц", "battery", "case", "гэр", "зай", "LCD", "OLED", "эх хавтан", "housing", "back glass", "камер", "flex", "цэнэглэгч", "кейс", "хальс",
      "copy", "копи", "clone", "replica", "dummy", "засвар", "солих", "түрээс", "silicone", "magsafe", "-д зориулсан", "ба түүнээс дээш", "original LCD",
    ]) assert.equal(id(`${name} ${word}`), null, `${name} ${word}`);
  }
  nulls(["like S25 Ultra", "Xiaomi like iPhone 13", "Compatible with iPhone 13", "for iPhone 13", "Samsung Galaxy S25 Ultra style"]);
});

test("match: a model that is not in the list gives null", () => {
  nulls([
    "iPhone", "iPhone SE", "iPhone SE 128GB", "iPhone SE 2020", "iPhone SE 2", "iPhone XS", "iPhone X 64GB", "iPhone 11", "iPhone 8 Plus", "iPhone 13 Plus", "iPhone 13e",
    "iPhone 17 Plus", "iPhone 18", "iPhone 14 Max", "iPhone Air 2", "iPhone Fold", "iPhone 13 Ultra", "iPhone 13pm",
    "Samsung Galaxy S8", "Samsung Galaxy S20", "Samsung Galaxy S20 FE", "Galaxy S22 FE", "Galaxy S26 Edge", "Galaxy S27", "Galaxy S25 Lite", "Galaxy S2 5G",
    "Galaxy Tab S9", "Galaxy Tab S25", "Galaxy Watch Ultra", "Galaxy Z Fold 7", "Galaxy Note 20", "Samsung SM-S938B", "Samsung Galaxy S25 SM-S938B",
    "A15", "S25", "S24 Black", "realme C25", "Xiaomi S25 Ultra", "Samsung S24 24 inch monitor", "", " ",
  ]);
});

test("match: a hostile title answers fast", () => {
  const units = ["a", " ", "1", "12 ", "1,", "8/", "-", "+", "iphone ", "iphone 13 ", "s25 ", "samsung galaxy ", "apple ", "pro max ", "128 ", "1 250 000 ", "black ", "sim ", "\uFDFA", "с2", "1 жил "];
  for (const unit of units) {
    for (const start of ["", "iPhone 13 ", "Samsung Galaxy S25 "]) {
      const title = `${start}${unit.repeat(400)}`.slice(0, 400);
      const before = performance.now();
      for (let round = 0; round < 10; round++) matchModel(title);
      assert.ok(performance.now() - before < 50, `slow on ${JSON.stringify(start + unit)}`);
    }
  }
});
