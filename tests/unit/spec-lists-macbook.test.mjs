// A wrong match shows a wrong spec, so most of these tests name the titles that must give null.
import assert from "node:assert/strict";
import test from "node:test";
import { galaxySList } from "../../lib/spec-lists/galaxy-s.ts";
import { matchModel } from "../../lib/spec-lists/index.ts";
import { ipadList } from "../../lib/spec-lists/ipad.ts";
import { iphoneList } from "../../lib/spec-lists/iphone.ts";
import { macbookList } from "../../lib/spec-lists/macbook.ts";

const id = (title) => matchModel(title)?.id ?? null;
/** Every title of the table must give the id next to it. */
const check = (table) => {
  for (const [title, expected] of table) assert.equal(id(title), expected, title);
};
const nulls = (titles) => check(titles.map((title) => [title, null]));
const { models } = macbookList;

test("list: the saved ids, which never change", () => {
  assert.deepEqual(models.map((model) => model.id), [
    "macbook-air-13-m1", "macbook-air-13-m2", "macbook-air-15-m2", "macbook-air-13-m3", "macbook-air-15-m3",
    "macbook-air-13-m4", "macbook-air-15-m4", "macbook-air-13-m5", "macbook-air-15-m5",
    "macbook-neo-13-a18-pro",
    "macbook-pro-13-m1", "macbook-pro-13-m2",
    "macbook-pro-14-m1-pro", "macbook-pro-14-m1-max", "macbook-pro-16-m1-pro", "macbook-pro-16-m1-max",
    "macbook-pro-14-m2-pro", "macbook-pro-14-m2-max", "macbook-pro-16-m2-pro", "macbook-pro-16-m2-max",
    "macbook-pro-14-m3", "macbook-pro-14-m3-pro", "macbook-pro-14-m3-max", "macbook-pro-16-m3-pro", "macbook-pro-16-m3-max",
    "macbook-pro-14-m4", "macbook-pro-14-m4-pro", "macbook-pro-14-m4-max", "macbook-pro-16-m4-pro", "macbook-pro-16-m4-max",
    "macbook-pro-14-m5", "macbook-pro-14-m5-pro", "macbook-pro-14-m5-max", "macbook-pro-16-m5-pro", "macbook-pro-16-m5-max",
    "macbook-pro-14-m5-pro-proled", "macbook-pro-14-m5-max-proled", "macbook-pro-16-m5-pro-proled", "macbook-pro-16-m5-max-proled",
    "macbook-pro-14-m6",
  ]);
});

test("list: ids and names are unique over all lists, and only the own list claims a name", () => {
  const all = [ipadList, iphoneList, galaxySList, macbookList].flatMap((list) => list.models);
  for (const key of ["id", "name"]) assert.equal(new Set(all.map((model) => model[key])).size, all.length);
  for (const { id: own, name } of models) {
    // The 14" and 16" Pro with an M5 Pro or Max are sold with two displays, and the name of the older one does not say which.
    assert.equal(id(name), /^macbook-pro-1[46]-m5-(?:pro|max)$/.test(own) ? null : own, name);
    for (const other of [ipadList, iphoneList, galaxySList]) assert.equal(other.match(name), null, name);
  }
  for (const list of [ipadList, iphoneList, galaxySList]) for (const { name } of list.models) assert.equal(macbookList.match(name), null, name);
});

test("list: every value has the one written form", () => {
  const sizes = ["128 GB", "256 GB", "512 GB", "1 TB", "2 TB", "4 TB", "8 TB", "16 TB"];
  for (const model of models) {
    assert.match(model.screen, /^1[3-6](?:\.[2-6])?"$/, model.id);
    assert.equal(model.marketed, `${Math.floor(parseFloat(model.screen))}"`, model.id);
    assert.equal(model.chips.length, 1, model.id);
    assert.match(model.chips[0].value, /^(?:M[1-6](?: Pro| Max)?|A18 Pro)$/, model.id);
    for (const size of [model.ram.min, model.ram.max]) assert.match(size, /^\d{1,3} GB$/, model.id);
    assert.ok(parseInt(model.ram.min) <= parseInt(model.ram.max), model.id);
    const first = sizes.indexOf(model.storageSizes[0]);
    assert.ok(first >= 0);
    assert.deepEqual(model.storageSizes, sizes.slice(first, first + model.storageSizes.length), model.id);
    assert.deepEqual(model.storage, { min: model.storageSizes[0], max: model.storageSizes.at(-1) }, model.id);
  }
});

test("list: some entries against Apple's pages", () => {
  const facts = (title) => {
    const { id: key, screen, marketed, chips, ram, storage } = matchModel(title);
    return [key, screen, marketed, chips[0].value, ram.min, ram.max, storage.min, storage.max];
  };
  assert.deepEqual(facts("MacBook Air M1"), ["macbook-air-13-m1", '13.3"', '13"', "M1", "8 GB", "16 GB", "128 GB", "2 TB"]);
  assert.deepEqual(facts("MacBook Air 15 M5"), ["macbook-air-15-m5", '15.3"', '15"', "M5", "16 GB", "32 GB", "512 GB", "4 TB"]);
  assert.deepEqual(facts("MacBook Pro 14 M3 Max"), ["macbook-pro-14-m3-max", '14.2"', '14"', "M3 Max", "36 GB", "128 GB", "1 TB", "8 TB"]);
  assert.deepEqual(facts("MacBook Pro 16 M5 Max PROLED"), ["macbook-pro-16-m5-max-proled", '16.3"', '16"', "M5 Max", "36 GB", "128 GB", "2 TB", "16 TB"]);
  assert.deepEqual(facts("MacBook Neo"), ["macbook-neo-13-a18-pro", '13"', '13"', "A18 Pro", "8 GB", "8 GB", "256 GB", "512 GB"]);
});

test("match: real shop titles (2027-01-01)", () => {
  check([
    ["Apple – Macbook Air 15 inch, M4 (2025)", "macbook-air-15-m4"],
    ["Apple MacBook Air 13.3 M1-chip 256GB Space Gray", "macbook-air-13-m1"],
    ["Apple MacBook Air 13.3 M1-Chip 8GB 256GB Space Gray MGN63ZA/A", "macbook-air-13-m1"],
    ["Apple MacBook Air 13.3-inch M1 chip, 512GB, Gold MGNE3ZP/A", "macbook-air-13-m1"],
    ['Apple MacBook Air 13.6" M2-chip, 8GB RAM, 256GB SSD (Early 2022) Midnight MLY33 ( Зөөврийн Компьютер )', "macbook-air-13-m2"],
    ['Apple MacBook Air 13.6" M2-CPU, 8GB RAM, 256GB SSD ', "macbook-air-13-m2"],
    ['Apple MacBook Air 13.6" M4-chip, 10-core CPU, 8-core GPU, 16GB RAM, 256GB SSD Starlight /MW0Y3/', "macbook-air-13-m4"],
    ['Apple MacBook Air 13.6" M5-chip 16GB RAM 512GB SSD Silver MDH74 ( Зөөврийн Компьютер )', "macbook-air-13-m5"],
    ["Apple MacBook Air 13.6inch M4-Chip 10C 16GB 256GB 8C GPU", "macbook-air-13-m4"],
    ["Apple MacBook Air, 13 inch, M5 chip, 10C CPU, 8C GPU, 16GB, 512GB SSD - Starlight", "macbook-air-13-m5"],
    ["Apple MacBook Air, 15 inch, M5 chip, 10C CPU, 10C GPU, 16GB, 1TB SSD - Sky Blue", "macbook-air-15-m5"],
    ['Macbook Air 13.6" M2(2022)', "macbook-air-13-m2"],
    ['Macbook Air M2 2022 8GB 256GB SSD 13" Midnight LLA Used', "macbook-air-13-m2"],
    ["MacBook Air M3 512gb 15''", "macbook-air-15-m3"],
    ['Macbook Air M4 chip 16GB 256GB SSD 15" Liquid Retina Starlight', "macbook-air-15-m4"],
    ['Macbook Air M5 chip 16GB 512GB SSD 13" Retina Midnight New', "macbook-air-13-m5"],
    ["MacBook Air M5 16GB/512GB LL/A", null],
    ["Macbook Air", null],
    ["MacBook Pro", null],
  ]);
});

test("match: the ways sellers write a name", () => {
  check([
    ["MacBookPro 14 M1Pro 16/512GB", "macbook-pro-14-m1-pro"],
    ["Mac Book Pro 16 M1 Max 32GB 1TB", "macbook-pro-16-m1-max"],
    ["MacBook Pro14 M3Max", "macbook-pro-14-m3-max"],
    ["MacBook Pro M4 Max 16-inch 48GB 1TB Space Black", "macbook-pro-16-m4-max"],
    ["MacBook Pro M3 Pro 14 18GB 512GB", "macbook-pro-14-m3-pro"],
    ["MacBook Pro 14 M3 8GB 512GB", "macbook-pro-14-m3"],
    ["MacBook Pro 13,3 инч M2 8/256", "macbook-pro-13-m2"],
    ["Макбүүк эйр 13 М2 8гб 256гб хар", "macbook-air-13-m2"],
    ["макбук про 14 м3 про 18гб", "macbook-pro-14-m3-pro"],
    ["MacBook Pro 14 M4 RAM 16GB SSD 1TB", "macbook-pro-14-m4"],
    ["MacBook Pro 14 M4 Pro 24GB unified memory 512GB storage", "macbook-pro-14-m4-pro"],
    ["MacBook Pro 14 M4 16G/1T", "macbook-pro-14-m4"],
    ["MacBook Pro M6 24GB 1TB", "macbook-pro-14-m6"],
    ["MacBook Neo 13 A18 Pro 8GB 256GB Citrus", "macbook-neo-13-a18-pro"],
    ["MacBook Air 13 - 8GB/256GB M1 A2337", "macbook-air-13-m1"],
    ["MacBook Air M1 1 жил баталгаа", "macbook-air-13-m1"],
  ]);
});

test("match: no chip, or no size where two exist, gives null", () => {
  nulls([
    "MacBook Air M2", "MacBook Air M3 8GB 256GB", "MacBook Air 13", "MacBook Air 2020", "MacBook Air 13.3 2020 8GB 256GB", "MacBook Pro 14", "MacBook Pro M3 Pro",
    "MacBook Pro 16 2019", "MacBook M2", "MacBook", "MacBook M1 Pro 14", "MacBook Pro 14 2023",
    // Sellers shorten "M1 Pro" to "M1": without a size this can be the 13" or a 14" or 16" one.
    "MacBook Pro M1", "MacBook Pro M1 16GB 512GB", "MacBook Pro M4 24GB 512GB",
  ]);
});

test("match: one chip, two displays (M5 Pro and M5 Max)", () => {
  nulls(["MacBook Pro 14 M5 Pro", "MacBook Pro 14 M5 Pro 24GB 1TB Space Black", 'MacBook Pro 16" M5 Max 36GB 2TB', "MacBook Pro 14 M5 Pro Retina", "MacBook Pro 14 M5 Pro XDR"]);
  check([
    ["MacBook Pro 14 M5 Pro PROLED XDR", "macbook-pro-14-m5-pro-proled"],
    ["MacBook Pro 16 M5 Max OLED 36GB 2TB", "macbook-pro-16-m5-max-proled"],
    ["MacBook Pro 14 M5 Pro Liquid Retina XDR", "macbook-pro-14-m5-pro"],
    ["MacBook Pro 16.2 M5 Pro", "macbook-pro-16-m5-pro"],
    ["MacBook Pro 16.3 M5 Pro", "macbook-pro-16-m5-pro-proled"],
    ["MacBook Pro 14 M5 Max 16TB", "macbook-pro-14-m5-max-proled"],
    ["MacBook Pro 14 M5 OLED", null],
    ["MacBook Air 13 M5 OLED", null],
  ]);
});

test("match: what does not fit the model gives null", () => {
  nulls([
    // chip and size
    "MacBook Air 15 M1", "MacBook Air 13.3 M2", "MacBook Air 13.6 M1", "MacBook Air 14 M3", "MacBook Pro 16 M3", "MacBook Pro 14 M1", "MacBook Pro 13 M1 Pro", "MacBook Pro 13 M3",
    "MacBook Air M4 Pro 13", "MacBook Pro 16 M2 Ultra", "MacBook Pro 14 M6 Pro", "MacBook Air 13 M6", "MacBook Air 13 M7", "MacBook Neo M5", "MacBook Neo 15", "MacBook Air 15.6 M4",
    // year
    "MacBook Air M1 2022", "MacBook Air 13 M2 2020", "MacBook Air 13 M4 2024", "MacBook Pro 14 M3 Pro 2021", "MacBook Neo 2027",
    // memory
    "MacBook Air M1 24GB", "MacBook Air 13 M4 8GB 256GB", "MacBook Air 13 M5 256GB", "MacBook Pro 14 M3 Pro 16GB", "MacBook Pro 14 M3 Pro 8TB", "MacBook Air M1 4TB",
    "MacBook Air M1 128GB RAM", "MacBook Air M1 16GB SSD", "MacBook Air M1 12/256GB", "MacBook Pro 14 M3 Max 16GB", "MacBook Air M1 20GB", "MacBook Air M1 5G",
    // cores: this is an M4 Pro, named wrongly
    "MacBook Pro 14 M4 12-core CPU 16-core GPU 24GB 512GB", "MacBook Air 15 M4 8-core GPU", "MacBook Air M1 10C", "MacBook Pro 14 M3 Max 12C CPU",
  ]);
});

test("match: an Intel MacBook or another product gives null", () => {
  nulls([
    "MacBook Pro 13 2020 i5", "MacBook 12 m3", "MacBook 12 m3 256GB", "MacBook Air i3 2020", "MacBook Pro 16 i7 16GB 512GB", "MacBook Air 13 M1 Intel", "MacBook Air 12 m3", "MacBook Pro Core m3",
    "iPad Air 13 M2 256GB Apple MacBook", "Mac mini M4 16GB 256GB", "Apple M4", "iMac 24 M4", "Mac Studio M4 Max", "MateBook Air M1", "MacBook Ultra 14 M5 Pro",
  ]);
  assert.equal(macbookList.match("Apple iPad Air 13 M4 256GB"), null);
});

test("match: a price, a core count or a RAM size is never the screen size", () => {
  nulls([
    "MacBook Air M2 13-15 сая", "MacBook Air M3 15 сая", "MacBook Pro M3 Pro 14 500 000₮", "MacBook Pro M3 Pro 14 500 000", "MacBook Pro M3 Pro 14,500,000₮", "MacBook Pro M3 Pro 14.2 - 15 сая",
    "MacBook Pro M1 Pro 16 512GB", "MacBook Pro 16 512GB M1 Pro", "MacBook Pro 16, 1TB M1 Pro", "MacBook Air M2 13 ширхэг",
    "MacBook Pro 16 SSD 512GB M1 Pro", "MacBook Air M2 13/15 сая", "MacBook Pro M4 Pro 14/20 core 24GB", "MacBook Pro M4 Pro 14-20 core", "MacBook Pro M4 Pro (14/20) 24GB", "MacBook Air M2 15%", "MacBook Air M2 15 хоног",
  ]);
  check([
    ["MacBook Air M1 2 480 000₮", "macbook-air-13-m1"],
    ["MacBook Air 13 M4 4 480 000₮", "macbook-air-13-m4"],
    ["MacBook Air 13 M4 4,480,000₮", "macbook-air-13-m4"],
    ["MacBook Pro 14 M4 Pro 12 500 000₮", "macbook-pro-14-m4-pro"],
    ["MacBook Pro 14 M4 Pro 8.5 сая", "macbook-pro-14-m4-pro"],
  ]);
});

test("match: two products, or a second model, give null", () => {
  nulls([
    "MacBook Air 13 M2, M3", "MacBook Air 13 M2/M3", "MacBook Air 13/15 M3", "MacBook Pro 14 M3 / Pro", "MacBook Pro 14 M3 Pro / Max", "MacBook Pro 14 M3 Pro Max", "MacBook Air / Pro M1",
    "MacBook Air M1, MacBook Pro 13 M1", "MacBook Air M1 + AirPods", "MacBook Air M1 + iPad", "MacBook Air 13 M2 iPhone 13", "MacBook Air M1 2 ширхэг", "MacBook Pro 14, 16 M3 Pro",
  ]);
});

test("match: parts, accessories, battery and other wordings give null", () => {
  for (const name of ["MacBook Air M1", "MacBook Pro 14 M3 Pro"]) {
    assert.notEqual(id(name), null);
    for (const word of [
      "дэлгэц", "display", "Retina display", "LCD", "battery", "батарей", "зай", "case", "гэр", "keyboard", "гар", "charger", "адаптер", "logic board", "эх хавтан", "SSD", "RAM", "trackpad",
      "89%", "battery 100%", "cycle 50", "50 cycles", "цикл 120", "copy", "засвар", "солих", "түрээс", "-д зориулсан", "ба түүнээс дээш", "like", "+", "mini5", "3 сар хэрэглэсэн",
    ]) assert.equal(id(`${name} ${word}`), null, `${name} ${word}`);
  }
  nulls(["for MacBook Air M1", "Compatible with MacBook Air M1", "SSD MacBook Air M1", "Dell like MacBook Air M1"]);
});

test("match: a hostile title answers fast", () => {
  const units = ["a", " ", "1", "13 ", "1,", "8/", "-", "+", "macbook ", "macbook pro 14 ", "m1 ", "m5 pro ", "apple ", "128 ", "16gb ", "ram ", "1 250 000 ", "black ", "10c ", "mgn63", "\uFDFA", "мак", "1 жил "];
  for (const unit of units) {
    for (const start of ["", "MacBook Air M1 ", "MacBook Pro 14 M5 Pro "]) {
      const title = `${start}${unit.repeat(400)}`.slice(0, 400);
      const before = performance.now();
      for (let round = 0; round < 10; round++) matchModel(title);
      assert.ok(performance.now() - before < 50, `slow on ${JSON.stringify(start + unit)}`);
    }
  }
});
