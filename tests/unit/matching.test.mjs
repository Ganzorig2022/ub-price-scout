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
