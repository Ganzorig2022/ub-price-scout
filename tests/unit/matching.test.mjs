// A wrong "exact" moves the price range, so these tests name the titles that must not count.
import assert from "node:assert/strict";
import test from "node:test";
import { compareProductTitle, productTokens } from "../../lib/matching.ts";

const match = (query, title) => compareProductTitle(query, title)?.match ?? null;

test("plus: a + glued to a model is the Plus model, in the title and in the query", () => {
  assert.equal(match("Samsung Galaxy S25", "Samsung Galaxy S25+ 256GB"), "near");
  assert.equal(match("Samsung Galaxy S25", "Samsung Galaxy S25 256GB"), "exact");
  assert.equal(match("Samsung Galaxy S25+", "Samsung Galaxy S25 Plus 256GB"), "exact");
  assert.equal(match("Samsung Galaxy S25 Plus", "Samsung Galaxy S25+ 256GB"), "exact");
  assert.equal(match("Samsung Galaxy S25+", "Samsung Galaxy S25+ 256GB"), "exact");
  assert.equal(match("Samsung Galaxy S25+", "Samsung Galaxy S25 256GB"), "near");
  assert.equal(match("Samsung Galaxy S26", "Samsung Galaxy S26+ /256GB/ Blue Sky"), "near");
  assert.equal(match("Samsung Galaxy S25", "Samsung Galaxy S25+256GB"), "near");
  assert.equal(match("Samsung Galaxy Tab A9", "Samsung Galaxy Tab A9+ 5G 8GB 128GB"), "near");
  assert.equal(match("Samsung Galaxy Tab A9 Plus", "Samsung Galaxy TAB A9+ 5G"), "exact");
  assert.deepEqual(productTokens("Galaxy S25+ 12+256GB"), ["galaxy", "s25", "plus", "12", "256gb"]);
});

test("plus: a + glued to Pro, FE or Buds is a Plus model too", () => {
  assert.equal(match("Redmi Note 13 Pro", "Xiaomi Redmi Note 13 Pro+ 5G 8/256GB"), "near");
  assert.equal(match("Redmi Note 13 Pro Plus", "Xiaomi Redmi Note 13 Pro+ 5G 8/256GB"), "exact");
  assert.equal(match("Samsung Galaxy Tab S9 FE", "Samsung Galaxy Tab S9 FE+ 128GB"), "near");
  assert.equal(match("Samsung Galaxy Buds", "Samsung Galaxy Buds+ White"), "near");
});

test("plus: the + of a memory pair or of Wi-Fi + Cellular is not a Plus", () => {
  assert.equal(match("Samsung Galaxy S25", "Samsung Galaxy S25 12+128GB, Navy ( Гар Утас )"), "exact");
  assert.equal(match("Redmi 15C", "Redmi 15C 8GB+256GB Midnight Black"), "exact");
  assert.equal(match("Redmi 15C 8GB 256GB", "Redmi 15C 8+256"), "exact");
  assert.equal(match("Redmi 15C", "Redmi 15C 8GB+ 256GB"), "exact");
  for (const radio of ["Wi-Fi + Cellular", "Wi-Fi+Cellular", "WiFi+ Cellular", "Wi-Fi + 5G", "5G+Wi-Fi"]) {
    assert.equal(match("iPad Air", `Apple iPad Air 11 inch, M4 Chip, ${radio}, 128GB`), "exact", radio);
  }
});

test("plus: a bare number with a glued + is a Plus only right after a brand or a family name", () => {
  assert.equal(match("iPhone 16", "Apple iPhone 16+ 256GB"), "near");
  assert.equal(match("iPhone 16 256GB", "Apple iPhone 16+ 256GB"), "near");
  assert.equal(match("iPhone 16 Plus", "Apple iPhone 16+ 256GB"), "exact");
  assert.equal(match("iPhone 16+ 256GB", "Apple iPhone 16 Plus 256GB"), "exact");
  assert.equal(match("iPhone 16+ 256GB", "Apple iPhone 16 256GB"), "near");
  assert.equal(match("iPhone 15", "Apple iPhone 15+"), "near");
  // After a model number the number is the RAM.
  assert.equal(match("Redmi 13 8GB 256GB", "Xiaomi Redmi 13 8+ 256GB"), "exact");
  assert.equal(match("Redmi 13", "Xiaomi Redmi 13 8+ 256GB"), "exact");
  assert.equal(match("Redmi 8 Plus", "Xiaomi Redmi 13 8+ 256GB"), "near");
  assert.equal(match("Redmi Pad SE 8GB 256GB", "Xiaomi Redmi Pad SE 8+ 256GB"), "exact");
  // No space: a memory pair, as before.
  assert.deepEqual(productTokens("Lenovo 16+256GB"), ["lenovo", "16", "256gb"]);
});

test("plus: a + that joins parts, or belongs to a chip or a standard, is not a Plus", () => {
  assert.equal(match("iPad Pro M4", "Apple iPad Pro M4+Magic Keyboard"), "exact");
  assert.equal(match("Xiaomi 12T Pro", "Xiaomi 12T Pro Snapdragon 8+ Gen 1 8/256GB"), "exact");
  assert.equal(match("Mac mini M4", "Apple Mac mini M4+16GB+256GB"), "exact");
  assert.equal(match("Dell G15 i7", "Dell G15 i7+16GB DDR5+512GB SSD"), "exact");
  assert.equal(match("Huawei MatePad 11", "Huawei MatePad 11 Wi-Fi 6+ 128GB"), "exact");
  assert.equal(match("Corsair RM750", "Corsair RM750 80+ Gold"), "exact");
});

test("plus: a long text stays fast", () => {
  const started = performance.now();
  productTokens("s".repeat(50000) + "25+");
  productTokens("iphone " + "1".repeat(50000) + "+");
  productTokens("s25+ ".repeat(20000));
  productTokens("iphone" + " ".repeat(50000) + "16+ ");
  productTokens("16+ ".repeat(20000));
  assert.ok(performance.now() - started < 500, "took too long");
});

test("macbook: a count of cores or the shop's word for a laptop at the end does not make it another product", () => {
  for (const title of [
    'Apple MacBook Air 13.6" M4-chip, 10-core CPU, 8-core GPU, 16GB RAM, 256GB SSD Starlight /MW0Y3/',
    'Apple MacBook Air 13.6" M5-chip 16GB RAM 512GB SSD Silver MDH74 ( Зөөврийн Компьютер )',
    'Apple MacBook Air 13.6" M2-chip, 8GB RAM, 256GB SSD (Early 2022) Midnight MLY33 ( Зөөврийн Компьютер )',
    'Apple MacBook Air 13.6" M5-chip, 10-core CPU, 8-core GPU, 16GB RAM, 512GB SSD, Midnight MDHE4 ( Зөөврийн Компьютер )',
    "New MacBook Air M1 8 core CPU 8GB 256GB",
    "MacBook Air M2 8GB 256GB Notebook",
  ]) assert.equal(match("MacBook Air", title), "exact", title);
  assert.equal(match("MacBook Air M4", 'Apple MacBook Air 13.6" M4-chip, 10-core CPU, 8-core GPU, 16GB RAM, 256GB SSD Starlight /MW0Y3/'), "exact");
  assert.equal(match("MacBook Air M4", 'Apple MacBook Air 13.6" M5-chip, 10-core CPU, 8-core GPU, 16GB RAM, 512GB SSD, Midnight MDHE4 ( Зөөврийн Компьютер )'), "near");
  assert.equal(match("MacBook Air", "Apple MacBook Pro 14 M4-chip, 10-core CPU, 10-core GPU ( Зөөврийн Компьютер )"), "near");
});

test("macbook: an Intel MacBook, a part, a desktop or another laptop is still not exact", () => {
  for (const title of [
    "MacBook Air i5 2017",
    "Apple MacBook Air 13 2017 Core i5 8GB 128GB ( Зөөврийн Компьютер )",
    "Apple MacBook Air 13 Core 2 Duo",
    "Apple MacBook Air 2017 8GB 128GB M2 SSD ( Зөөврийн Компьютер )",
    "Apple MacBook Air 2015 2-core 8GB",
    "MacBook Air M1 laptop battery",
    "MacBook Air M1 зөөврийн компьютерийн батарей",
    "MacBook Air M4 10-core CPU desktop",
    "Chuwi 8-core notebook MacBook Air M1 style",
    "MacBook Air M1 style Lenovo 8-core ( Зөөврийн Компьютер )",
  ]) assert.equal(match("MacBook Air", title), "near", title);
  assert.equal(match("MacBook", "Apple MacBook 12 Core m3 8GB 256GB"), "near");
  assert.equal(match("MacBook", "Apple MacBook 12 m3 8GB 256GB ( Зөөврийн Компьютер )"), "near");
  assert.equal(match("MacBook Pro", "Apple MacBook Pro 16 2019 8-core 16GB 1TB"), "near");
  for (const title of ["Dell Inspiron 15 зөөврийн компьютер", "Lenovo desktop 10-core CPU"]) assert.equal(match("MacBook Air", title), null, title);
});

test("macbook: a title with any unknown word is not surely a whole MacBook", () => {
  for (const title of [
    "MacBook Air M1 8-core logic board",
    "Apple MacBook Air M1 8-core эх хавтан",
    "MacBook Air M1 8-core дэлгэц",
    "MacBook Air M1 8-core зай",
    "MacBook Air M1 8-core гар",
    "MacBook Air M1 8-core батарей",
    "MacBook Air M1 8-core battery",
    "MacBook Air M1 8-core display",
    "MacBook Air M1 8-core keyboard",
    "MacBook Air M1 battery for laptop",
    "MacBook Air M1 гар laptop",
    "MacBook Air M1 зай зөөврийн компьютер",
    "MacBook Air M1 дэлгэц ( Зөөврийн Компьютер )",
    "MacBook Air M1 Chuwi 8-core laptop",
    "MacBook Air M1 MSI 8-core laptop",
    "MacBook Air M1 style Teclast 12-core notebook",
    "MacBook Air design Infinix M4 laptop",
    "MacBook Air M3 ThinkPad 8-core",
    "MacBook Air M1 clone laptop",
    "MacBook Air M4 хуулбар laptop",
    "MacBook Air M1 style notebook",
    "MacBook Air A1466 8GB 128GB M2 SSD ( Зөөврийн Компьютер )",
    "Apple MacBook Air 13 8GB M2 SSD notebook",
    "MacBook Air 13 Core 2 Duo M2 SSD",
  ]) assert.equal(match("MacBook Air", title), "near", title);
});

test("macbook: a search for a part of a MacBook does not get a whole laptop as exact", () => {
  for (const [query, title] of [
    ["MacBook Air SSD", "Apple MacBook Air 13.6 M4 16GB 256GB SSD ( Зөөврийн Компьютер )"],
    ["MacBook Air дэлгэц", "Apple MacBook Air M2 13.6 Retina дэлгэц, 8-core CPU"],
    ["MacBook Air M1 GPU", "Apple MacBook Air M1 8-core GPU notebook"],
  ]) assert.equal(match(query, title), "near", title);
});

test("a computer that contains the part is not the part, also when only a laptop word or a core count tells it", () => {
  for (const title of [
    "Dell G15 RTX 4060 16GB 512GB ( Зөөврийн Компьютер )",
    "Dell G15 RTX 4060 Зөөврийн компьютер",
    "Dell G15 8-core RTX 4060",
    "Gaming PC 8-core CPU RTX 4060",
    "MSI Katana RTX 4060 notebook",
  ]) assert.equal(match("RTX 4060", title), "near", title);
  assert.equal(match("Apple M4", "Apple MacBook Air M4-chip, 10-core CPU"), "near");
  assert.equal(match("Lenovo LOQ", "Lenovo LOQ 15 8-core ( Зөөврийн Компьютер )"), "near");
});
