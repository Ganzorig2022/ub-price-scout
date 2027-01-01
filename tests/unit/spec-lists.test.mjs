// The saved list wins over what a shop writes, so a wrong match shows a wrong spec: these tests name the titles that must give null.
import assert from "node:assert/strict";
import test from "node:test";
import { matchModel } from "../../lib/spec-lists/index.ts";
import { ipadList } from "../../lib/spec-lists/ipad.ts";

const id = (title) => matchModel(title)?.id ?? null;
/** Every title of the table must give the id next to it. */
const check = (table) => {
  for (const [title, expected] of table) assert.equal(id(title), expected, title);
};
const nulls = (titles) => check(titles.map((title) => [title, null]));
const models = ipadList.models;

test("list: 36 generations, 11 basic, 8 Air, 9 Pro, 8 mini", () => {
  assert.equal(new Set(models.map((model) => model.generation)).size, 36);
  const count = (family) => new Set(models.filter((model) => model.family === family).map((model) => model.generation)).size;
  assert.deepEqual(["base", "air", "pro", "mini"].map(count), [11, 8, 9, 8]);
});

test("list: the ten generations sold in two sizes have two entries each, the others one", () => {
  const sizes = new Map();
  for (const model of models) sizes.set(model.generation, [...(sizes.get(model.generation) ?? []), model.screen]);
  assert.deepEqual(Object.fromEntries([...sizes].filter(([, list]) => list.length > 1)), {
    "ipad-air-m4": ['10.9"', '12.9"'],
    "ipad-air-m3": ['10.9"', '12.9"'],
    "ipad-air-m2": ['10.9"', '12.9"'],
    "ipad-pro-m5": ['11.1"', '13"'],
    "ipad-pro-m4": ['11.1"', '13"'],
    "ipad-pro-m2": ['11"', '12.9"'],
    "ipad-pro-m1": ['11"', '12.9"'],
    "ipad-pro-2020": ['11"', '12.9"'],
    "ipad-pro-2018": ['11"', '12.9"'],
    "ipad-pro-2017": ['10.5"', '12.9"'],
  });
  assert.equal(models.length, 46);
});

test("list: every id and every name is unique", () => {
  assert.equal(new Set(models.map((model) => model.id)).size, models.length);
  assert.equal(new Set(models.map((model) => model.name)).size, models.length);
});

test("list: every value has the one written form", () => {
  for (const model of models) {
    for (const size of [model.screen, model.marketed]) assert.match(size, /^\d{1,2}(?:\.\d)?"$/, model.id);
    for (const chip of model.chips) assert.match(chip.value, /^(?:M\d|A\d{1,2}[XZ]?(?: Pro)?)$/, model.id);
    for (const size of [model.ram.min, model.ram.max, model.storage.min, model.storage.max]) assert.match(size, /^\d{1,3} (?:MB|GB|TB)$/, model.id);
  }
});

test("list: the real diagonal and Apple's name size", () => {
  const sizes = (title) => [matchModel(title).screen, matchModel(title).marketed];
  assert.deepEqual(sizes("iPad Air 11 M3"), ['10.9"', '11"']);
  assert.deepEqual(sizes("iPad Air 13 M2"), ['12.9"', '13"']);
  assert.deepEqual(sizes("iPad A16"), ['10.9"', '11"']);
  assert.deepEqual(sizes("iPad Pro 11 M4"), ['11.1"', '11"']);
  assert.deepEqual(sizes("iPad Air 5"), ['10.9"', '10.9"']);
  assert.deepEqual(sizes("iPad Pro 12.9 M2"), ['12.9"', '12.9"']);
});

test("list: where RAM is a range, the storage decides it and the source page is named", () => {
  for (const model of models) {
    assert.equal(Boolean(model.ramByStorage), model.ram.min !== model.ram.max, model.id);
    if (!model.ramByStorage) continue;
    assert.match(model.ramByStorage.source.url, /^https:\/\//);
    assert.match(model.ramByStorage.source.checkedAt, /^\d{4}-\d\d-\d\d$/);
    const rules = model.ramByStorage.rules;
    assert.deepEqual([rules[0].ram, rules.at(-1).ram], [model.ram.min, model.ram.max], model.id);
    const storages = rules.flatMap((rule) => rule.storage);
    assert.deepEqual([storages[0], storages.at(-1)], [model.storage.min, model.storage.max], model.id);
    assert.equal(new Set(storages).size, storages.length, model.id);
  }
});

test("match: every name in the list finds its own entry", () => {
  for (const model of models) assert.equal(id(model.name), model.id, model.name);
});

test("match: generation as shops write it", () => {
  check([
    ["iPad Air 5", "ipad-air-5"],
    ["iPad Air 5 64GB", "ipad-air-5"],
    ["iPad Air5 64gb", "ipad-air-5"],
    ["iPadAir 5 /256GB/", "ipad-air-5"],
    ["iPad (10th gen)", "ipad-10"],
    ["Apple iPad 10th Generation 64GB Blue", "ipad-10"],
    ["10th gen iPad 64GB", "ipad-10"],
    ["iPad10 256gb", "ipad-10"],
    ["iPad 9 64GB", "ipad-9"],
    ["iPad gen 9 64GB", "ipad-9"],
    ["iPad 2 16GB", "ipad-2"],
    ["iPad 11th gen", "ipad-a16"],
    ["iPad A16 Gen11", "ipad-a16"],
    ["iPad Air 2 128GB", "ipad-air-2"],
    ["iPad mini 4", "ipad-mini-4"],
    ["iPad mini 6 /64GB/ Purple", "ipad-mini-6"],
    ["iPad mini 7 A17 Pro", "ipad-mini-a17-pro"],
    ["iPad mini (A17 Pro) 128GB", "ipad-mini-a17-pro"],
    ["iPad mini A20 Pro 256GB", "ipad-mini-a20-pro"],
  ]);
});

test("match: chip, size and year", () => {
  check([
    ["iPad Air 11 M3", "ipad-air-11-m3"],
    ["iPad Air M2 11 inch", "ipad-air-11-m2"],
    ["iPad Air 13(M2) 2024 128GB KH/A", "ipad-air-13-m2"],
    ["Apple iPad Air 13 inch, M4 Chip, Wi-Fi + Cellular, 128GB, Space Grey", "ipad-air-13-m4"],
    ["iPad Air 10.9 M2", "ipad-air-11-m2"],
    ["Apple iPad Air M1-Chip 64GB Pink", "ipad-air-5"],
    ["iPad A16", "ipad-a16"],
    ["iPad A16 128GB 11 inch", "ipad-a16"],
    ["iPad 10.2 2021", "ipad-9"],
    ["iPad 10,2 2019 32GB", "ipad-7"],
    ["iPad Pro 11 M4", "ipad-pro-11-m4"],
    ["iPad Pro 11‑inch (M4) 8/256GB", "ipad-pro-11-m4"],
    ["Apple iPad Pro 13 M4 (2024) 256GB", "ipad-pro-13-m4"],
    ["iPad M4 Pro 11 256GB", "ipad-pro-11-m4"],
    ["iPad Pro 12.9” 2020 A12Z", "ipad-pro-12-9-2020"],
    ["iPad Pro 11 2018 64GB", "ipad-pro-11-2018"],
    ["iPad Pro 12.9 6th gen", "ipad-pro-12-9-m2"],
    ["iPad Pro 11'' (4th generation) 128GB", "ipad-pro-11-m2"],
    ["iPad Pro 10.5", "ipad-pro-10-5-2017"],
    ["iPad Pro 9.7 32GB", "ipad-pro-9-7"],
    ["iPad Pro 12.9 mini-LED M1", "ipad-pro-12-9-m1"],
  ]);
});

test("match: Mongolian words around the name", () => {
  check([
    ["Шинэ iPad Air 5 64гб", "ipad-air-5"],
    ["Шинэ iPad Air 5 зарна 64гб", null],
    ["Айпад эйр 5 64гб", "ipad-air-5"],
    ["iPad 9 дэх үе 64GB", "ipad-9"],
    ["iPad 10-р үе, 64GB, цэнхэр", "ipad-10"],
    ["iPad Air 11 инч М3 чиптэй 128 ГБ", "ipad-air-11-m3"],
    ["iPad 4 цагаан 16GB", "ipad-4"],
    ["iPad mini 5 690,000₮", "ipad-mini-5"],
    ["iPad mini 5 зай 95% 690,000₮", null],
  ]);
});

test("match: two possible entries give null", () => {
  nulls([
    "iPad",
    "iPad 64GB",
    "iPad Air",
    "iPad Air 10.9 256GB",
    "Apple iPad Air 10.9 256GB Wifi Sky Blue MYFY2ZA/A",
    "APPLE IPAD AIR 10.9'' 256GB WIFI CELLULAR ROSE GOLD MYH52ZA/A",
    "iPad Air M2",
    "iPad Air M4 (8th Generation)",
    "Apple iPad Pro (M5)",
    "iPad Pro 11",
    'iPad Pro 12.9"',
    "iPad mini 8.3",
    "iPad 10.2",
    "iPad 2012",
    // Apple counts the Pro per size, others count the whole line: no size, no answer.
    "iPad Pro 4th gen",
    "iPad Pro 6th gen",
    "iPad Pro 5",
  ]);
});

test("match: memory alone never picks one of two models", () => {
  nulls(["iPad 10.9 64GB", "iPad Air 10.9 8GB 256GB", "iPad mini 8.3 8/128GB"]);
});

test("match: a title with two models gives null", () => {
  nulls([
    "iPad Air 11 M4/M3",
    "iPad Air 11 M2, M3",
    "iPad Air 11/13 M3",
    "iPad Air 4/5",
    "iPad Air 4, 5",
    "iPad Air 4 болон 5",
    "iPad Air 4th/5th gen",
    "iPad 9 / iPad 10",
    "iPad 9, 10",
    "iPad Air 5 / iPad mini 6",
    "iPad Pro 11 2020/2021",
    "iPad Air 5 + iPhone 13",
    "iPad Air 5, MacBook Air M1",
    "iPad ба iPad Air 5",
    "iPad, iPad Air 11 M3",
  ]);
});

test("match: a title that contradicts itself gives null", () => {
  nulls([
    "iPad Air 5 M2",
    "iPad Air 5 10.5",
    "iPad Air 4 2022",
    "iPad 10 A16",
    "iPad M4 11",
    "iPad Pro 12.9 M4",
    "iPad mini 6 10.9 inch",
    "iPad 10.1 inch 10th gen",
    "iPad A16 64GB",
    "iPad Air 5 2TB",
    "iPad Pro 11 M4 12GB RAM",
    "iPad Air 11 M3 16GB RAM 256GB",
  ]);
});

test("match: a storage size, price, screen size, count or age is never a generation", () => {
  nulls([
    "iPad 16",
    "iPad 32",
    "iPad 10.9",
    "iPad Air 11",
    "iPad Air 1,450,000₮",
    "iPad Air 1 450 000",
    "iPad Air 1.45 сая",
    "iPad Air 2 сая",
    "iPad 9 сая",
    "iPad Air 2ш",
    "iPad 2 ширхэг",
    "iPad 6 сар хэрэглэсэн",
    "iPad 1 жил болсон",
    "iPad 5G",
    "iPad 4 G",
    "iPad Air Wi-Fi 6",
    "iPad Bluetooth 5",
    "iPad mini 8GB",
    "iPad 2nd hand",
    "iPad 2-3 сая",
    "iPad Air 2 - 3 сая",
    "iPad 7+ жил",
    "iPad 3-6 нас",
    "iPad 6 насны хүүхдэд",
    "iPad 10 хувь хямдрал",
    "iPad Air 3 өнгө",
    "iPad 2 colors",
    // A "+" or "/" before a storage size: 4, 6 and 8 can be the RAM.
    "iPad Air 4/64GB",
    "iPad mini 6/64GB",
    "iPad 8 + 128GB",
  ]);
  check([
    ["iPad Air 5 64GB 1,290,000₮", "ipad-air-5"],
    ["iPad Air 5 2 сар хэрэглэсэн", null],
    ["iPad 9 Wi-Fi 6 64GB", "ipad-9"],
    ["iPad Pro 11 M4 5G 256GB", "ipad-pro-11-m4"],
    ["iPad Air 5 iPadOS 18", "ipad-air-5"],
    ["iPad Pro 11/256GB M4", "ipad-pro-11-m4"],
    ["iPad 9/64GB", "ipad-9"],
  ]);
});

test("match: accessories and parts give null", () => {
  nulls([
    "iPad Air 5 case",
    "iPad Air 11 M3 гэр",
    "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3/M2/5th gen/4th gen), US English, Black",
    "Magic Keyboard iPad Pro 11 M4",
    "Apple Pencil 2 iPad Air 5",
    "COTECi iPad, Tablet ны цүнх",
    "iPad Air 5 цүнх",
    "Smart Folio iPad Air 11 M3",
    "Capacitive pen for iPad 10th gen",
    "iPad Air 5-ийн дэлгэц",
    "iPad 9 дэлгэц солих",
    "iPad 9 LCD",
    "iPad 10th gen motherboard",
    "iPad Air 11 M3 dummy model",
    "Silicone iPad Air 11 M3",
    "Rugged iPad 10th gen shockproof",
    "Compatible with iPad Air 5",
    "iPad 9 түрээс",
    "iPad Air 2 battery",
    "iPad 10-д зориулсан хальс",
    "Багцын хэмнэлт | Apple iPad Air 11 inch M4 + Magic Keyboard + Pencil Pro",
  ]);
});

test("match: products that are not iPads give null", () => {
  nulls(["", " ", "iPhone Air", 'Macbook Air 13.6" M2(2022)', "Xiaomi Pad 6", "MiPad 4", "Samsung Galaxy Tab A9", "Mac mini M4", "iPadOS 18", "Acefast K2 Air Speaker", "DJI O4 Air Unit Pro", "iPad Pro Max 11 M4"]);
});

test("match: a very long text answers fast", () => {
  for (const unit of ["a", " ", "1", "iPad Air 5 ", "ipad ", "11 inch ", "1 ", "1,", "8/", "-"]) {
    const title = `iPad Air 5 ${unit.repeat(100_000)}`.slice(0, 100_000);
    const start = performance.now();
    assert.equal(matchModel(title), null);
    assert.ok(performance.now() - start < 50, `slow on ${JSON.stringify(unit)}`);
  }
});

test("list: every model has the storage sizes it was sold with", () => {
  const expected = {
    "128 GB,256 GB,512 GB": ["ipad-a16", "ipad-mini-a20-pro", "ipad-mini-a17-pro"],
    "64 GB,256 GB": ["ipad-10", "ipad-9", "ipad-air-5", "ipad-air-4", "ipad-air-3", "ipad-mini-6", "ipad-mini-5"],
    "32 GB,128 GB": ["ipad-8", "ipad-7", "ipad-6", "ipad-5"],
    "16 GB,32 GB,64 GB,128 GB": ["ipad-4", "ipad-air-2", "ipad-air-1", "ipad-mini-4", "ipad-mini-2"],
    "16 GB,64 GB,128 GB": ["ipad-mini-3"],
    "16 GB,32 GB,64 GB": ["ipad-3", "ipad-2", "ipad-1", "ipad-mini-1"],
    "128 GB,256 GB,512 GB,1 TB": ["ipad-air-11-m4", "ipad-air-13-m4", "ipad-air-11-m3", "ipad-air-13-m3", "ipad-air-11-m2", "ipad-air-13-m2", "ipad-pro-11-2020", "ipad-pro-12-9-2020"],
    "256 GB,512 GB,1 TB,2 TB": ["ipad-pro-11-m5", "ipad-pro-13-m5", "ipad-pro-11-m4", "ipad-pro-13-m4"],
    "128 GB,256 GB,512 GB,1 TB,2 TB": ["ipad-pro-11-m2", "ipad-pro-12-9-m2", "ipad-pro-11-m1", "ipad-pro-12-9-m1"],
    "64 GB,256 GB,512 GB,1 TB": ["ipad-pro-11-2018", "ipad-pro-12-9-2018"],
    "64 GB,256 GB,512 GB": ["ipad-pro-10-5-2017", "ipad-pro-12-9-2017"],
    "32 GB,128 GB,256 GB": ["ipad-pro-9-7", "ipad-pro-12-9-2015"],
  };
  const byId = Object.fromEntries(Object.entries(expected).flatMap(([sizes, ids]) => ids.map((key) => [key, sizes.split(",")])));
  assert.equal(Object.keys(byId).length, models.length);
  for (const model of models) {
    assert.deepEqual(model.storageSizes, byId[model.id], model.id);
    assert.deepEqual([model.storage.min, model.storage.max], [model.storageSizes[0], model.storageSizes.at(-1)], model.id);
  }
});

test("match: a storage size the model was never sold with gives null", () => {
  nulls(["Apple iPad 2020 64GB Wi-Fi", "iPad 2018 64GB", "iPad 2017 64GB", "iPad 2019 64gb цагаан", "iPad 2021 128GB", "iPad 2022 128GB"]);
  check([
    ["Apple iPad 2020 32GB Wi-Fi", "ipad-8"],
    ["iPad 2018 32GB", "ipad-6"],
    ["iPad 2017 128GB", "ipad-5"],
    ["iPad 2019 32gb цагаан", "ipad-7"],
    ["iPad 2021 256GB", "ipad-9"],
    ["iPad 2022 64GB", "ipad-10"],
  ]);
});

/** Each row: a title with a word the list does not know, and the same title without it. */
const withAndWithout = (table) => {
  for (const [title, known, expected] of table) check([[title, null], [known, expected]]);
};

test("match: the year of purchase is not the year of the model", () => {
  withAndWithout([
    ["iPad 2022 онд авсан", "iPad 2022", "ipad-10"],
    ["2021 онд авсан iPad 64GB", "2021 iPad 64GB", "ipad-9"],
    ["iPad Air 2022 онд авсан 64GB", "iPad Air 2022 64GB", "ipad-air-5"],
    ["iPad mini 64GB 2021 онд авсан", "iPad mini 64GB 2021", "ipad-mini-6"],
    ["iPad Pro 11 2022 онд авсан 128GB", "iPad Pro 11 2022 128GB", "ipad-pro-11-m2"],
  ]);
});

test("match: an unknown family word does not make a basic iPad", () => {
  // Cyrillic Р, о, А and М that look Latin, and typos.
  withAndWithout([
    ["iPad \u0420ro 11 256GB", "iPad 11 256GB", "ipad-a16"],
    ["iPad Pr\u043e 11 256GB", "iPad 11 256GB", "ipad-a16"],
    ["iPad \u0410ir 11 256GB", "iPad 11 256GB", "ipad-a16"],
    ["Айпад аер 11 256GB", "Айпад 11 256GB", "ipad-a16"],
    ["iPad Por 11 256GB", "iPad 11 256GB", "ipad-a16"],
    ["iPad \u041cini 2021", "iPad 2021", "ipad-9"],
    ["iPad \u0410ir 2022", "iPad 2022", "ipad-10"],
  ]);
});

test("match: a count, age, price or RAM size is not a generation", () => {
  withAndWithout([
    ["iPad mini 4 RAM 64GB", "iPad mini 4 64GB", "ipad-mini-4"],
    ["iPad 4 RAM 64GB", "iPad 4 64GB", "ipad-4"],
    ["iPad 8 RAM 128GB", "iPad 8 128GB", "ipad-8"],
    ["iPad 5 настай хүүхдэд", "iPad 5", "ipad-5"],
    ["iPad 6 сараар хувааж төлнө", "iPad 6", "ipad-6"],
    ["iPad 5 сард авсан", "iPad 5", "ipad-5"],
    ["iPad 7 хоногийн баталгаа", "iPad 7", "ipad-7"],
    ["iPad 10 хувиар хямдарлаа", "iPad 10", "ipad-10"],
    ["iPad mini 5 зуун мянга", "iPad mini 5", "ipad-mini-5"],
    ["iPad 6 зуун мянга", "iPad 6", "ipad-6"],
    ["iPad 2-р гарын", "iPad 2", "ipad-2"],
    ["iPad 9 5sar", "iPad 9", "ipad-9"],
  ]);
  check([
    ["iPad mini 4 2GB RAM 64GB", "ipad-mini-4"],
    // The number right before "RAM" is read as memory, also when the size comes after: null, which is safe.
    ["iPad mini 4 RAM 2GB", null],
    ["iPad Air 11 M3 8 RAM 256GB", "ipad-air-11-m3"],
    ["iPad 9 650,000 төгрөг", "ipad-9"],
    ["iPad 9 500 мянга", "ipad-9"],
    ["iPad 9 MK2K3ZA/A A2602", "ipad-9"],
  ]);
});

test("match: parts and accessories in other wordings give null", () => {
  const titles = {
    "iPad 9": ["дэлгэц", "тач", "home button", "charging port", "flex", "housing", "эх хавтан", "battery 100% original", "зай 100% шинэ", "чехол", "кавер", "уут", "адаптер", "cases", "covers", "chargers", "cables", "stands", "protectors"],
    "iPad 10": ["тавиур", "гар товчлуур"],
    "iPad Air 5": ["дэлгэц", "хамгаалагч", "bluetooth гар"],
  };
  for (const [known, words] of Object.entries(titles)) {
    nulls(words.map((word) => `${known} ${word}`));
    assert.notEqual(id(known), null, known);
  }
});

test("match: a price next to a screen size never leaves a false generation", () => {
  for (const title of [
    "iPad 10.2 650 000₮",
    "iPad 10.2 650 000₮ 64GB",
    "Шинэ iPad 10.2 890 000 төг",
    "iPad 9.7 350 000₮",
    "iPad 9.7 128 350 000₮",
    "iPad 10.2 - 650,000₮",
    "iPad 10.2 - 650k",
    "iPad mini 8.3 950 000₮",
    "iPad mini 7.9 350 000₮",
  ]) assert.equal(matchModel(title), null, title);
  for (const [title, id] of [
    ["iPad Air 5 1 290 000₮", "ipad-air-5"],
    ["iPad 9 - 650,000₮", "ipad-9"],
    ["iPad 9 - 650000₮", "ipad-9"],
  ]) assert.equal(matchModel(title)?.id, id, title);
});

test("match: a percent, a plus or a price range is not a generation", () => {
  for (const title of [
    "iPad 10%",
    "iPad -10% 64GB",
    "iPad Air -5%",
    "iPad mini -5% 64GB",
    "iPad 5+",
    "iPad Air 5-6 сая",
    "iPad 9 - 650,000₮ 10 gen 950,000₮",
    "iPad Air 4 - 900k, Air 5 1.2сая",
  ]) assert.equal(matchModel(title), null, title);
});

test("match: screen and touch parts give null in English too", () => {
  for (const title of ["iPad 9 display", "iPad 9 touch black original", "iPad 9 Touch ID", "Display iPad Air 4", "iPad Air 4 OLED"]) {
    assert.equal(matchModel(title), null, title);
  }
});

test('match: "11 inch" with no Pro, Air or other proof is not surely the basic iPad', () => {
  for (const title of ["iPad 11 inch 256GB", "iPad 11 инч 128GB"]) assert.equal(matchModel(title), null, title);
  for (const title of ["iPad 11 inch A16 128GB", "iPad 11th gen 11 inch 128GB", "iPad 11 inch 2025"]) assert.equal(matchModel(title)?.id, "ipad-a16", title);
});
