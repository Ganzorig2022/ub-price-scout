// Parser tests over real responses captured from each store on 2026-09-11.
// If a store changes its page or API, the matching fixture test goes red — re-capture and fix the adapter.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const fixture = (name) => readFile(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

test("Cody Elasticsearch hits → candidates (iTStore, PC Mall, TurboTech, Next, Gadget, CityMall)", async () => {
  const { candidatesFromHits, CODY_STORES } = await import("../lib/sources/cody.ts");
  const data = JSON.parse(await fixture("cody-itstore-iphone15.json"));
  const candidates = candidatesFromHits(data.hits.hits, (slug) => `https://itstore.mn/products/${slug}`);
  assert.ok(candidates.length >= 3, "expected at least three iPhone 15 hits");
  const blue = candidates.find((c) => /Blue/.test(c.title));
  assert.equal(blue.price, 4153900);
  assert.equal(blue.stock, "out_of_stock");
  assert.equal(blue.url, "https://itstore.mn/products/apple-iphone-15-128gb-blue");
  assert.equal(CODY_STORES.length, 6);
  assert.deepEqual(CODY_STORES.map((s) => s.method), Array(6).fill("api"));
});

test("Cody: unpublished and non-MNT hits are dropped, in-stock detected", async () => {
  const { candidatesFromHits } = await import("../lib/sources/cody.ts");
  const hits = [
    { _source: { name: "A", price: 100000, published: false, slug: "a" } },
    { _source: { name: "B", price: 100000, currency: "USD", slug: "b" } },
    { _source: { name: "C", price: 100000, selling_price: 90000, can_supply: true, total_on_hand: 2, slug: "c" } },
  ];
  const out = candidatesFromHits(hits, (s) => s);
  assert.deepEqual(out.map((c) => [c.title, c.price, c.stock]), [["C", 90000, "in_stock"]]);
});

test("Zochil __NEXT_DATA__ → candidates (SEGU, BedRock)", async () => {
  const { candidatesFromNextData, ZOCHIL_STORES } = await import("../lib/sources/zochil.ts");
  const candidates = candidatesFromNextData(await fixture("zochil-segu-redmi.html"), "https://segu.mn");
  assert.equal(candidates[0].title, "Redmi 15C 8GB+256GB Midnight Black");
  assert.equal(candidates[0].price, 587900);
  assert.equal(candidates[0].stock, "in_stock");
  assert.equal(candidates[0].url, "https://segu.mn/products/812715");
  assert.match(ZOCHIL_STORES[0].searchUrl("Redmi Pad"), /segu\.mn\/search\?name=Redmi%20Pad/);
  assert.throws(() => candidatesFromNextData("<html></html>", "https://segu.mn"), { name: "SourceError", state: "unreadable" });
});

test("WooCommerce Store API → candidates (x86, uTech)", async () => {
  const { candidatesFromWoo } = await import("../lib/sources/woocommerce.ts");
  const candidates = candidatesFromWoo(JSON.parse(await fixture("woo-x86-rtx4060.json")), "https://x86.mn");
  const ti = candidates.find((c) => /4060 Ti/.test(c.title));
  assert.equal(ti.price, 1350000);
  assert.equal(ti.stock, "out_of_stock");
  assert.equal(ti.url, "https://x86.mn/product/pny-xlrb-rtx-4060-ti-8gb/");
  assert.equal(candidates[0].stock, "in_stock");
  // A permalink pointing off-site is pinned back to the store, never rendered as a trusted link elsewhere.
  const spoofed = candidatesFromWoo([{ name: "RTX 4060", permalink: "https://evil.example/phish", is_in_stock: true, prices: { price: "1000000", currency_code: "MNT", currency_minor_unit: 0 } }], "https://x86.mn");
  assert.equal(spoofed[0].url, "https://x86.mn/");
});

test("Best Computers autocomplete JSON → candidates", async () => {
  const { candidatesFromBest } = await import("../lib/sources/bestcomputers.ts");
  const candidates = candidatesFromBest(JSON.parse(await fixture("best-iphone15.json")));
  assert.ok(candidates.length >= 3);
  for (const item of candidates) {
    assert.match(item.url, /^https:\/\/bestcomputers\.mn\/products\/\d+$/);
    assert.doesNotMatch(item.title, /<|>/);
  }
  // "9,900 ₮" screen protectors parse to null (below the 10,000₮ floor); a phone parses to its price.
  const phone = candidates.find((c) => /^Apple iPhone 15/.test(c.title));
  assert.ok(phone, "an iPhone 15 row exists in the fixture");
  assert.ok(phone.price >= 1_000_000, `price parsed from price_text: ${phone.price}`);
});

test("iPick server-rendered cards → candidates", async () => {
  const { candidatesFromIpick } = await import("../lib/sources/ipick.ts");
  const candidates = candidatesFromIpick(await fixture("ipick-iphone.html"));
  assert.equal(candidates.length, 3);
  assert.deepEqual(candidates.map((c) => c.price), [72800, 72800, 72800]);
  assert.ok(candidates.every((c) => c.url.startsWith("https://ipick.mn/products/") && c.title.length > 3));
  // The captured cards are screen protectors: the registry must drop them for a phone query.
  const { toListings } = await import("../lib/sources/index.ts");
  assert.deepEqual(toListings(candidates, "iPick", "Apple iPhone 15 128GB", "https://ipick.mn/"), []);
});

test("pc-mall.mn streamed products → candidates", async () => {
  const { candidatesFromPcMallMn } = await import("../lib/sources/pcmallmn.ts");
  const candidates = candidatesFromPcMallMn(await fixture("pcmallmn-rtx.html"));
  assert.ok(candidates.length >= 2);
  assert.match(candidates[0].title, /RTX/);
  assert.equal(candidates[0].price, 5999900);
  assert.match(candidates[0].url, /^https:\/\/pc-mall\.mn\/products\/\d+$/);
});

test("registry: matching filters junk, keeps exact before near, dedupes", async () => {
  const { toListings, SOURCES, SOURCE_NAMES } = await import("../lib/sources/index.ts");
  const raw = [
    { title: "Apple iPhone 15, 128GB, Blue", price: 4153900, url: "https://x/1", stock: "out_of_stock" },
    { title: "Apple iPhone 16 Pro Max 256GB", price: 4979900, url: "https://x/2", stock: "in_stock" },
    { title: "Apple iPhone 15, 128GB, Blue", price: 4153900, url: "https://x/1", stock: "out_of_stock" },
    { title: "UGREEN Screen Protector for iPhone 15 Pro Max", price: 9900, url: "https://x/3", stock: "unknown" },
    { title: "Samsung Galaxy S24", price: 3000000, url: "https://x/4", stock: "unknown" },
  ];
  const listings = toListings(raw, "Test", "Apple iPhone 15 128GB", "https://x/search");
  assert.deepEqual(listings.map((l) => [l.match, l.url]), [["exact", "https://x/1"], ["near", "https://x/2"]]);
  assert.ok(SOURCES.length >= 14, `registry has ${SOURCES.length} sources`);
  assert.equal(new Set(SOURCE_NAMES).size, SOURCE_NAMES.length, "seller names are unique");
  for (const source of SOURCES) assert.match(source.searchUrl("x"), /^https:\/\//);
});

test("matching: a variant the query did not ask for is never exact", async () => {
  const { compareProductTitle } = await import("../lib/matching.ts");
  assert.equal(compareProductTitle("Apple iPhone 15 128GB", "Apple iPhone 15 Pro 128GB, Blue Titanium")?.match, "near");
  assert.equal(compareProductTitle("Apple iPhone 15 128GB", "Apple iPhone 15 128GB, Green")?.match, "exact");
  assert.equal(compareProductTitle("Samsung Galaxy S24 256GB", "Samsung Galaxy S24 FE 256GB")?.match, "near");
  assert.equal(compareProductTitle("MacBook Air M2 13", "Apple MacBook Air 13.6inch M2-Chip 8C 16GB 256GB")?.match, "exact");
  assert.equal(compareProductTitle("RTX 4060", "ASUS Dual GeForce RTX 4060 Ti 8GB")?.match, "near");
  // A laptop or desktop that contains the part is a different product category.
  assert.equal(compareProductTitle("RTX 4060", "Dell G15 5530 i9-13900HX 16GB 1TB SSD Nvidia RTX 4060 8GB")?.match, "near");
  assert.equal(compareProductTitle("RTX 4060", "Ryzen 5 7500F Budget Gaming PC RTX 4060")?.match, "near");
  assert.equal(compareProductTitle("RTX 4060", "Asus Dual NVIDIA Geforce RTX 4060 OC Edition 8GB GDDR6")?.match, "exact");
  assert.equal(compareProductTitle("Dell G15 i9 RTX 4060", "Dell G15 5530 i9-13900HX 16GB 1TB SSD Nvidia RTX 4060 8GB")?.match, "exact");
});

test("matching: a memory pair written as 12/256GB equals 12GB 256GB", async () => {
  const { compareProductTitle, productTokens } = await import("../lib/matching.ts");
  const ad = "Samsung Galaxy S24 Ultra 12/256GB";
  // Real store titles from the live scan of 2026-11-14.
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S24 Ultra 12Gb+256Gb")?.match, "exact");
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S24 Ultra 12GB 512GB")?.match, "near");
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S24 Ultra")?.match, "near");
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S26 Ultra 12GB, 256GB, Violet")?.match, "near");
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S24 8GB/256GB")?.match, "near");
  // No unit at all: only a known storage size makes it a memory pair.
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 2 Pro 8/256", "Xiaomi Redmi Pad 2 Pro 8GB 256GB")?.match, "exact");
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 2 Pro 8GB 256GB", "Xiaomi Redmi Pad 2 Pro 8/256")?.match, "exact");
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 2 Pro 8+256", "Xiaomi Redmi Pad 2 Pro 8GB 128GB")?.match, "near");
  assert.deepEqual(productTokens("Redmi 8/256"), ["redmi", "8", "256"]);
  assert.deepEqual(productTokens("Redmi 8GB/256"), ["redmi", "8gb", "256"]);
  assert.deepEqual(productTokens("Lenovo 16 / 1 TB"), ["lenovo", "16", "1tb"]);
});

test("matching: a pair without units still equals the same numbers typed with a space", async () => {
  const { compareProductTitle } = await import("../lib/matching.ts");
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 2 Pro 8 256", "Xiaomi Redmi Pad 2 Pro 8/256")?.match, "exact");
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 2 Pro 8/256", "Xiaomi Redmi Pad 2 Pro 8 256")?.match, "exact");
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 256", "Xiaomi Redmi Pad 8/256")?.match, "exact");
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 2 Pro 8/256", "Xiaomi Redmi Pad 2 Pro 8/256")?.match, "exact");
  // The same call twice gives the same answer (the pair pattern keeps no state between calls).
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 2 Pro 8/256", "Xiaomi Redmi Pad 2 Pro 8GB 256GB")?.match, "exact");
  assert.equal(compareProductTitle("Xiaomi Redmi Pad 2 Pro 8/256", "Xiaomi Redmi Pad 2 Pro 8GB 256GB")?.match, "exact");
});

test("matching: units with spaces or in Cyrillic are the same memory pair", async () => {
  const { compareProductTitle, productTokens } = await import("../lib/matching.ts");
  const ad = "Samsung Galaxy S24 Ultra 12/256GB";
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S24 Ultra 12 GB/256 GB")?.match, "exact");
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S24 Ultra 12 GB + 256 GB")?.match, "exact");
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S24 Ultra 12/256гб")?.match, "exact");
  assert.equal(compareProductTitle(ad, "Samsung Galaxy S24 Ultra 12ГБ 256ГБ")?.match, "exact");
  assert.deepEqual(productTokens("Redmi 8/256гб"), ["redmi", "8", "256gb"]);
  assert.deepEqual(productTokens("Lenovo 16/1ТБ"), ["lenovo", "16", "1tb"]);
});

test("matching: a pair never makes a different product exact", async () => {
  const { compareProductTitle } = await import("../lib/matching.ts");
  // "Redmi 12/128" names no other model number, so 12 can be the model. A title with its own model number is not it.
  assert.equal(compareProductTitle("Redmi 12/128", "Xiaomi Redmi 13 12GB 128GB")?.match, "near");
  assert.equal(compareProductTitle("Redmi 12/128", "Xiaomi Redmi 13 12/128")?.match, "near");
  assert.equal(compareProductTitle("Redmi 12/128", "Xiaomi Redmi 12 4GB 128GB")?.match, "exact");
  assert.equal(compareProductTitle("Redmi 12/128", "Xiaomi Redmi 12GB 128GB")?.match, "exact");
  // One "12" in the title cannot be both the model number and the RAM.
  assert.equal(compareProductTitle("Redmi Note 12 12GB 256GB", "Xiaomi Redmi Note 12/256")?.match, "near");
  assert.equal(compareProductTitle("Redmi Note 12 12GB 256GB", "Xiaomi Redmi Note 12 12/256")?.match, "exact");
  // A title that lists several variants has no single price for one of them.
  assert.equal(compareProductTitle("Samsung Galaxy S24 8/512", "Samsung Galaxy S24 8/128, 8/256, 12/512")?.match, "near");
  assert.equal(compareProductTitle("Samsung Galaxy S24 12/256", "Samsung Galaxy S24 12/256GB (12GB+256GB)")?.match, "exact");
  // A query that says the number twice (model 8, RAM 8) is not met by a title that has it only as RAM.
  assert.notEqual(compareProductTitle("Google Pixel 8 8/128", "Google Pixel 7 8GB 128GB")?.match, "exact");
  assert.notEqual(compareProductTitle("Redmi 12 12/256", "Xiaomi Redmi 13 12GB 256GB")?.match, "exact");
  assert.notEqual(compareProductTitle("Redmi 12 12/256", "Xiaomi Redmi 12C 12GB 256GB")?.match, "exact");
  assert.equal(compareProductTitle("Google Pixel 8 8/128", "Google Pixel 8 8GB 128GB")?.match, "exact");
  assert.equal(compareProductTitle("Redmi 12 12/256", "Xiaomi Redmi 12 12/256")?.match, "exact");
  // ...and not by a title that has the model number but names no RAM at all.
  assert.equal(compareProductTitle("Google Pixel 8 8/128", "Google Pixel 8 128GB")?.match, "near");
  assert.equal(compareProductTitle("Redmi 8 8/128", "Xiaomi Redmi 8 128GB")?.match, "near");
  // A screen size or a year in the title is not another model number.
  assert.equal(compareProductTitle("Redmi 12/128", "Xiaomi Redmi 12/128 6.79 inch")?.match, "exact");
  assert.equal(compareProductTitle("Redmi 12/128", "Xiaomi Redmi 12/128 2023")?.match, "exact");
});

test("matching: a long run of spaces does not slow the pair pattern down", async () => {
  const { productTokens } = await import("../lib/matching.ts");
  const started = performance.now();
  assert.deepEqual(productTokens(`8${" ".repeat(50000)}x 8${" ".repeat(50000)}гx`), ["8", "8", "гx"]);
  assert.equal(productTokens(`${"1".repeat(50000)} x`).length, 1);
  assert.ok(performance.now() - started < 500, "took too long");
});

test("matching: things that look like a pair but are not memory", async () => {
  const { compareProductTitle, productTokens } = await import("../lib/matching.ts");
  assert.deepEqual(productTokens("Hot Wheels 1/64"), ["hot", "wheels", "1", "64"]);
  assert.equal(compareProductTitle("Hot Wheels 64GB", "Hot Wheels 1/64")?.match, "near");
  assert.deepEqual(productTokens("iPad 5G/256GB"), ["ipad", "5g", "256gb"]);
  assert.deepEqual(productTokens("SSD 1/2TB"), ["ssd", "1", "2tb"]);
  assert.deepEqual(productTokens("Router Wi-Fi 6/128"), ["router", "wifi", "6", "128"]);
  assert.equal(productTokens(`Samsung ${"12/256GB ".repeat(20)}`).length, 41);
});

test("matching: the first number of a pair can still be the model number", async () => {
  const { compareProductTitle, productTokens } = await import("../lib/matching.ts");
  assert.equal(compareProductTitle("iPhone 12/128GB", "Apple iPhone 12 128GB, Black")?.match, "exact");
  assert.equal(compareProductTitle("iPhone 12/128GB", "Apple iPhone 13 128GB, Black")?.match, "near");
  assert.equal(compareProductTitle("Apple iPhone 12 128GB", "iPhone 12/128GB")?.match, "exact");
  // A bare number typed without a pair never matches a memory size.
  assert.equal(compareProductTitle("Redmi Note 8", "Xiaomi Redmi Note 9 8GB 128GB")?.match, "near");
  // Not memory: a date, a three digit first number, a size that is not storage.
  assert.deepEqual(productTokens("sale 12/25"), ["sale", "12", "25"]);
  assert.deepEqual(productTokens("128/256GB"), ["128", "256gb"]);
  assert.deepEqual(productTokens("MacBook 13.6/256"), ["macbook", "13", "6", "256"]);
});

test("registry: accessories titled after a device are dropped unless asked for", async () => {
  const { looksLikeAccessory, toListings } = await import("../lib/sources/index.ts");
  assert.equal(looksLikeAccessory("MacBook Air M2 13", 'Macbook Air 13.6" M2(2022)', "https://gadget.mn/product/ctf-macbook-screen-protector-privacy"), true);
  assert.equal(looksLikeAccessory("MacBook Air M2 13", "Apple MacBook Air 13.6inch M2", "https://pcmall.cody.mn/mn/product/apple-macbook-air"), false);
  assert.equal(looksLikeAccessory("iPhone 15 case", "iPhone 15 Silicone Case", "https://x/case"), false);
  assert.equal(looksLikeAccessory("MacBook Air M2", "Macbook m2 pro air 2022 tseneglegch", "https://unegui.mn/x"), true);
  const listings = toListings([{ title: 'Macbook Air 13.6" M2(2022)', price: 188930, url: "https://gadget.mn/product/ctf-macbook-screen-protector-privacy", stock: "in_stock" }], "Gadget", "MacBook Air M2 13", "https://gadget.mn/");
  assert.deepEqual(listings, []);
});

test("registry: a Casetify case with only the device's name in its title is not that device", async () => {
  const { looksLikeAccessory, toListings } = await import("../lib/sources/index.ts");
  const shop = (slug) => `https://gadget.mn/product/${slug}`;
  // Real Gadget.mn listings, 2027-01-02. In the first one only the link has the brand, in the shop's short form.
  const laptopCase = { title: 'Macbook Air 13.6" M2(2022)', price: 255920, url: shop("ctf-macbook-air-13.6-2022-m2"), stock: "in_stock" };
  const laptop = { title: "Apple MacBook Air 13.6inch M2-Chip 8C 16GB 256GB", price: 4599900, url: "https://pcmall.cody.mn/mn/product/apple-macbook-air", stock: "in_stock" };
  assert.deepEqual(toListings([laptopCase, laptop], "Gadget.mn", "MacBook Air M2", shop("")).map(({ price }) => price), [4599900]);
  assert.equal(looksLikeAccessory("iPhone 16 Pro Max", "Casetify iPhone 16 Pro Max Ripple "), true);
  // Here only the shop's brand field says it.
  const gem = { title: "iPhone 15 Pro / 15 Pro Max Camera Lens Gem - Silver", price: 34950, url: shop("iphone-15-pro-15-pro-max-camera-lens-gem-silver"), stock: "in_stock", raw: { fields: { brand: "CASETIFY" } } };
  assert.deepEqual(toListings([gem], "Gadget.mn", "iPhone 15 Pro", shop("")), []);
  assert.equal(toListings([{ ...gem, raw: { fields: { brand: "Apple" } } }], "Gadget.mn", "iPhone 15 Pro", shop("")).length, 1);
  assert.equal(toListings([gem], "Gadget.mn", "iPhone 15 Pro camera lens casetify", shop("")).length, 1);
  // Asked for by name: kept.
  assert.equal(looksLikeAccessory("casetify macbook air", laptopCase.title, laptopCase.url), false);
});

test("registry: a product of an accessory maker is not the device in its title", async () => {
  const { accessoryVerdict, accessoryVerdictFor } = await import("../lib/accessories.ts");
  const { toListings } = await import("../lib/sources/index.ts");
  const shown = (query, title, brand) =>
    toListings([{ title, price: 50000, url: "https://turbotech.mn/mn/product/x", stock: "in_stock", raw: { fields: brand ? { brand } : {} } }], "TurboTech", query, "").length;
  // Real listings of TurboTech and Gadget.mn, 2027-01-02.
  for (const [query, title, brand] of [
    ["MacBook", "Wiwu Macbook Mate One Stop Solution Black", "WIWU"],
    ["iPad 10.2", "UAG Metropolis SE iPad 10.2'' Black", "Uag"],
    ["iPad 10.9", 'UAG Metropolise SE Refined Protection iPad 10.9" 10th', "Uag"],
    ["iPad 9", 'UAG Metropolise SE Refined Protection iPad 12.9" Gen 4th, 5th', "Uag"],
    ["Surface Pro 9", "Byeasy Surface Pro 9 Docking Station"],
    ["Surface Pro 7", "Byeasy Surface Pro 7 Docking Station"],
    // Only the shop's brand field names the maker.
    ["iPad", "GM107 Smooth series magnetic rechargeable capacitive pen for iPAD", "hoco"],
  ]) assert.equal(shown(query, title, brand), 0, title);
  // The real device stays, also when a word only looks like a maker.
  assert.equal(shown("iPad 10.2", 'Apple iPad 10.2" 9th Gen 64GB Wi-Fi Space Gray', "Apple"), 1);
  assert.equal(shown("MacBook", "Apple MacBook Air 13 M3 16GB 256GB", "Apple"), 1);
  // The maker's own products stay: no device in the title, none in the search, or the maker asked for by name.
  assert.equal(accessoryVerdictFor("earbuds", "Wiwu Earbuds 302", "", "WIWU"), "no");
  assert.equal(accessoryVerdictFor("headphones", "Hoco W35 headphones for iPhone", "", "hoco"), "no");
  assert.equal(accessoryVerdictFor("uag ipad", "UAG Metropolis SE iPad 10.2'' Black", "", "Uag"), "no");
  // Asked for by what it is: kept. These titles are made up.
  for (const [query, title] of [
    ["MacBook keyboard", "Wiwu MacBook Keyboard"],
    ["iPad mouse", "Wiwu Wireless Mouse for iPad"],
    ["iPhone power bank", "Hoco Power Bank 10000mAh for iPhone"],
    ["iPhone speaker", "Hoco BT Speaker for iPhone"],
    ["iPhone headset", "Hoco Headset for iPhone"],
  ]) assert.equal(accessoryVerdictFor(query, title), "no", query);
  // Memory in the title: the device itself, sold with the maker's product.
  assert.equal(accessoryVerdictFor("MacBook Air M3", "MacBook Air 13 M3 256GB Wiwu цүнхтэй"), "no");
  assert.equal(accessoryVerdictFor("iPhone 15", "iPhone 15 128GB + Hoco чихэвч бэлэг"), "no");
  assert.equal(accessoryVerdictFor("iPad pen", "GM107 Smooth series magnetic rechargeable capacitive pen for iPAD", "", "hoco"), "no");
  assert.equal(accessoryVerdictFor("iPhone чихэвч", "Hoco W35 headphones for iPhone", "", "hoco"), "no");
  assert.equal(accessoryVerdictFor("Surface Pro 9 docking station", "Byeasy Surface Pro 9 Docking Station"), "no");
  assert.equal(accessoryVerdictFor("iPad keyboard", "Coteci Wireless Keyboard for iPad", "", "Coteci"), "no");
  // Without a search (the compare table) the title decides.
  assert.equal(accessoryVerdict("UAG Metropolis SE iPad 10.2'' Black"), "yes");
});

test("accessories: consoles: a controller, a game or a headset is not the console", async () => {
  const { accessoryVerdictFor } = await import("../lib/accessories.ts");
  const verdict = (query, title) => accessoryVerdictFor(query, title);
  // Real titles of Best Computers, PC Mall, TurboTech and CorePC, 2027-01-02.
  for (const [query, title] of [
    ["PlayStation 5", "Sony DualSense Wireless Controller for PlayStation 5, White"],
    ["PlayStation 5", "Sony Playstation 5 DualSense Wireless Controller - White"],
    ["PlayStation 4", "Sony PlayStation 5 DualSense Edge Wireless Controller"],
    ["Nintendo Switch 2", "Nintendo Switch Pro Controller"],
    ["PS5", "PS5 Game Minecraft "],
    ["Xbox", "Xbox Game NBA 2K24"],
    ["PS5", "HyperX Cloud III – Wired Gaming Headset, PC, PS5, Xbox Series X|S, Angled 53mm Drivers"],
    ["Xbox Series X", "ATK N9 Gaming Headset for Xbox Series X|S, PS5, PC &#38; Detachable Noise-Canceling Mic"],
    // Made up: the title names the console it is for.
    ["PlayStation 5", "Wireless Controller for PlayStation 5 Console"],
    ["PlayStation 4", "PlayStation 4 Controller"],
    ["PS5", "PS5 Slim DualSense Controller White"],
    ["PS5", "PS5 Ratchet & Clank Rift Apart Game"],
    // The 4 is part of a name here, not "4 controllers".
    ["PlayStation 4", "Sony PlayStation 4 DualShock 4 Controller"],
    ["PlayStation 4", "PlayStation 5 / PlayStation 4 controller"],
    ["PS4", "PS5/PS4 удирдлага"],
  ]) assert.equal(verdict(query, title), "yes", title);
  // A game with no word for it may also be a special console edition: shown, never exact.
  for (const title of ["PS5 Gran Turismo 7", "PS5 NBA 2K25", "PS5 Fifa 25", "PS4 It Takes Two"]) assert.equal(verdict("PS5", title), "unsure", title);
});

test("accessories: consoles: the console stays, also when it is sold with controllers", async () => {
  const { accessoryVerdictFor } = await import("../lib/accessories.ts");
  for (const title of [
    "Sony PlayStation 5 Pro Console, White",
    "Sony PS5 PlayStation 5 Pro",
    "Sony PS5 PlayStation 5 Slim Disc edition Double Controllers Bundle",
    "Sony PS5 Playstation 5 Slim Blu Ray Disc Spider-Man 2 Edition Console",
    "Playstation 5 Slim Japan Disc Edition Open Box",
    "Sony PS5 Playstation 5 Blu-Ray Disc Edition Console (CFI-1218A)",
    "Microsoft XBOX X 1TB SSD Console",
    "Xbox Series X 1TB SSD",
    "PlayStation 5 slim",
    "Nintendo Switch 2 Console Black",
    "NIntendo Switch (OLED) White Joy-Con",
    // Made up.
    "PlayStation 5",
    "Sony PlayStation 5 Digital Edition with 2 controllers",
    "PS5 Slim + DualSense",
    "PlayStation 5 2 удирдлагатай",
    "PlayStation 5 + 2 удирдлага",
    "PlayStation 5 Pro + удирдлага",
    "PlayStation 5 2ш удирдлага",
    "PlayStation 5 with FIFA 25 game",
    "Xbox 360",
    "PlayStation 5 тоглоомын консол",
    "PlayStation 5 Game Console",
  ]) assert.equal(accessoryVerdictFor("PlayStation 5", title), "no", title);
});

test("accessories: consoles: a title that can be read both ways is shown, never exact", async () => {
  const { accessoryVerdictFor } = await import("../lib/accessories.ts");
  // Made up by the reviewer. The first group are consoles, so they must not be hidden; the second are goods, so they must not be exact.
  for (const title of [
    "PlayStation 5 Slim + EA FC 25 game",
    "Sony PS5 Slim Disc + 2 games",
    "PlayStation 5 Slim Digital, Controller 2",
    "PlayStation 5 Slim, Extra DualSense",
    "PS5 Game Borderlands 3 Bundle",
    "PS5 DualSense Controller Astro Bot Limited Edition Bundle",
    "PS5 DualSense 1TB",
    "WD Black P10 Game Drive 5TB, Xbox",
    "PS5 Disc Drive",
    "Samsung 990 PRO NVMe M.2 SSD 2TB, PS5",
    "Disc Drive for PS5 Slim",
    "PS5 Digital Edition Cooling Fan",
  ]) assert.equal(accessoryVerdictFor("PlayStation 5", title), "unsure", title);
  for (const title of [
    "PlayStation 5 Slim 2 ширхэг controller-той",
    "PlayStation 5 шинэ, баталгаатай",
    "PS5 Pro ашигласан",
  ]) assert.equal(accessoryVerdictFor("PlayStation 5", title), "no", title);
});

test("accessories: consoles: a laptop sold with Xbox Game Pass keeps its specs", async () => {
  const { accessoryVerdict } = await import("../lib/accessories.ts");
  // Made up.
  assert.equal(accessoryVerdict("ASUS ROG Strix G16 RTX4060 16GB 512GB, Xbox Game Pass"), "no");
});

test("accessories: consoles: a search for the controller or the game still gets it", async () => {
  const { accessoryVerdictFor } = await import("../lib/accessories.ts");
  for (const [query, title] of [
    ["DualSense", "Sony DualSense Wireless Controller for PlayStation 5, White"],
    ["PS5 controller", "Sony Playstation 5 DualSense Wireless Controller - White"],
    ["PS5 game", "PS5 Game Minecraft "],
    ["PS5 Gran Turismo 7", "PS5 Gran Turismo 7"],
    ["gaming headset", "HyperX Cloud III – Wired Gaming Headset, PC, PS5, Xbox Series X|S"],
  ]) assert.equal(accessoryVerdictFor(query, title), "no", query);
});

test("registry: a pre-order deposit is not the price of the device", async () => {
  const { toListings } = await import("../lib/sources/index.ts");
  // Real PC Mall listings, 2027-01-02: the first one is half of the price.
  const raw = [
    { title: "PlayStation 5 Digital Edition УРЬДЧИЛСАН ЗАХИАЛГА 50%", price: 949950, url: "https://x/1", stock: "in_stock" },
    { title: "Sony PS5 PlayStation 5 Digital Edition", price: 1999000, url: "https://x/2", stock: "in_stock" },
  ];
  const listings = toListings(raw, "PC Mall", "PlayStation 5", "https://x/");
  assert.deepEqual(listings.map((l) => [l.match, l.price, l.note]), [["exact", 1999000, undefined], ["near", 949950, "Урьдчилгаа төлбөр, бүтэн үнэ биш"]]);
});

test("accessories: a housing, a charging station and a propeller are not the device", async () => {
  const { looksLikeAccessory } = await import("../lib/accessories.ts");
  // Real listings of TurboTech, PC Mall and Next Electronics, 2027-01-02.
  for (const [query, title] of [
    ["PlayStation 5", "Playstation 5 Transparent Clear Housing Shell"],
    ["PlayStation 5", "Sony Playstation 5 Dualsense Controller Charging Station"],
    ["DJI Mini 5 Pro", "DJI Mini 5 Pro Propeller"],
  ]) assert.equal(looksLikeAccessory(query, title), true, title);
  assert.equal(looksLikeAccessory("DJI Mini 5 Pro propeller", "DJI Mini 5 Pro Propeller"), false);
  assert.equal(looksLikeAccessory("PlayStation 5", "Sony PlayStation 5 Slim 1TB"), false);
});

test("accessories: keyboard: an accessory when it is the thing sold", async () => {
  const { isAccessory } = await import("../lib/accessories.ts");
  for (const title of [
    "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3/M2/5th gen/4th gen), US English, Black",
    "Smart Keyboard Folio for iPad Pro 11",
    "Bluetooth keyboard for iPad",
    "Magic Keyboard (US) for iPad Pro 256GB",
    "iPad Air 11 Magic Keyboard",
    "iPad Air 4th and 5th gen Magic Keyboard",
    "iPad Air-д зориулсан Magic Keyboard",
    "Samsung Galaxy Tab S9 Keyboard",
    "Keyboard Lenovo IdeaPad 320",
    "MacBook Air Keyboard for A2337",
  ]) assert.equal(isAccessory(title), true, title);
});

test("accessories: keyboard: a device sold with a keyboard stays", async () => {
  const { isAccessory } = await import("../lib/accessories.ts");
  for (const title of [
    "iPad Pro M2 with Magic Keyboard",
    "iPad Pro M2 + Apple Magic Keyboard",
    "iPad Pro M2+Magic Keyboard",
    "iPad Pro 11 Magic Keyboard-тай",
    "iPad Pro 11 M4 256GB Magic Keyboard",
    "iPad Pro 11 12/256 Magic Keyboard",
    "Magic Keyboard + iPad Air 11 M2 128GB",
    "Lenovo IdeaPad Slim 3 15.6 inch, Backlit Keyboard",
    "Lenovo V15 G4 i5-13420H Backlit Keyboard, No OS",
    "Asus TUF F15 RGB Backlit Keyboard Gaming Laptop",
    "Lenovo LOQ 15 16GB 512GB RGB Keyboard for Gaming",
    "Apple MacBook Air M2 US Keyboard",
    "Logitech MX Keys Wireless Keyboard",
  ]) assert.equal(isAccessory(title), false, title);
});

test("accessories: bag: цүнх is an accessory, a device sold with one is not", async () => {
  const { isAccessory } = await import("../lib/accessories.ts");
  assert.equal(isAccessory("COTECi iPad, Tablet ны цүнх"), true);
  assert.equal(isAccessory("Цүнх MacBook Air 13"), true);
  assert.equal(isAccessory("Lenovo IdeaPad 3 цүнхтэй"), false);
  assert.equal(isAccessory("Lenovo IdeaPad 3 + цүнх"), false);
  assert.equal(isAccessory("Lenovo IdeaPad 3 цүнх дагалдана"), false);
});

test("accessories: the address counts when the title says nothing about it", async () => {
  const { isAccessory } = await import("../lib/accessories.ts");
  assert.equal(isAccessory("iPad Air 11-inch (M4/M3)", "https://x.mn/products/apple-magic-keyboard-ipad-air-11"), true);
  assert.equal(isAccessory("iPad Pro M2 with Magic Keyboard", "https://x.mn/products/magic-keyboard-ipad-pro-m2"), false);
  assert.equal(isAccessory("iPad Pro 11 M4 256GB", "https://x.mn/products/ipad-pro-11-magic-keyboard"), false);
});

test("accessories: a query that asks for the accessory itself still gets it", async () => {
  const { looksLikeAccessory } = await import("../lib/accessories.ts");
  const keyboard = "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3)";
  assert.equal(looksLikeAccessory("iPad Air", keyboard, ""), true);
  assert.equal(looksLikeAccessory("Magic Keyboard iPad Air", keyboard, ""), false);
  assert.equal(looksLikeAccessory("iPad Air keyboard", keyboard, ""), false);
  assert.equal(looksLikeAccessory("Apple Magic Keyboard", keyboard, ""), false);
  assert.equal(looksLikeAccessory("iPad цүнх", "COTECi iPad, Tablet ны цүнх", ""), false);
  // Asking for the device with a keyboard is not asking for the keyboard alone.
  assert.equal(looksLikeAccessory("iPad Pro with Magic Keyboard", "Magic Keyboard for iPad Pro", ""), true);
  assert.equal(looksLikeAccessory("iPad Pro with Magic Keyboard", "iPad Pro M2 with Magic Keyboard", ""), false);
});

test("accessories: registry: the iPad Air range has no keyboard in it", async () => {
  const { toListings } = await import("../lib/sources/index.ts");
  const raw = [
    { title: "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3/M2/5th gen/4th gen), US English, Black", price: 1399000, url: "https://x/1", stock: "in_stock" },
    { title: "Apple iPad Air 11 inch, M4 Chip, Wi-Fi + Cellular, 128GB, Blue", price: 4099000, url: "https://x/2", stock: "in_stock" },
  ];
  assert.deepEqual(toListings(raw, "Test", "iPad Air", "https://x/").map((l) => [l.match, l.price]), [["exact", 4099000]]);
});

test("registry: shortened search variants are still scored against the full query", async () => {
  const { scanSource } = await import("../lib/sources/index.ts");
  const seen = [];
  const source = {
    seller: "Fake", method: "api", searchUrl: (q) => `https://fake.example/?q=${encodeURIComponent(q)}`,
    async search(q) { seen.push(q); return q === "Samsung Galaxy S24" ? [{ title: "Samsung Galaxy S24 8GB+128GB", price: 2899900, url: "https://fake.example/p/1", stock: "in_stock" }] : []; },
  };
  const result = await scanSource(source, "Samsung Galaxy S24 256GB");
  assert.ok(seen.length >= 2, `tried variants: ${seen.join(" | ")}`);
  assert.equal(result.state, "found");
  assert.equal(result.listings[0].match, "near", "128GB is not exact for a 256GB query even though the shorter variant found it");
  assert.match(result.searchUrl, /S24%20256GB/, "ledger link keeps the full query");
});

test("report: a price far below the exact-match median is demoted, not made the cheapest offer", async () => {
  const { splitListings, summarize } = await import("../lib/report.ts");
  const row = (seller, price, extra = {}) => ({ seller, title: "Apple MacBook Air 13 M2", price, url: `https://${seller}/p`, match: "exact", stock: "in_stock", confidence: 96, checkedAt: "2026-09-11T00:00:00Z", ...extra });
  const all = [row("gadget", 255920), row("segu", 3429900), row("pcmall", 4599900), row("best", 4799900), row("itstore", 4153900, { stock: "out_of_stock" })];
  const { exact, near } = splitListings(all);
  assert.deepEqual(exact.map((l) => l.price), [3429900, 4599900, 4799900]);
  assert.deepEqual(near.map((l) => [l.price, l.match]), [[255920, "near"], [4153900, "exact"]]);
  const report = summarize("MacBook Air M2 13", 4500000, null, [{ seller: "x", searchUrl: "https://x/", state: "found", listings: all }]);
  assert.equal(report.low, 3429900);
  assert.equal(report.median, 4599900);
  assert.equal(report.verdict, "fair", "4.5M against a 4.6M median is fair; with the 255k outlier kept, the median would have shifted");
  // Two samples only: no median-based demotion, the floor needs three.
  assert.equal(splitListings([row("a", 255920), row("b", 4599900)]).exact.length, 2);
  // A real 1.4M₮ graphics card next to 4.6M–7.8M₮ gaming laptops is not an accessory: above the absolute cap it stays.
  assert.equal(splitListings([row("a", 1400000), row("b", 4599900), row("c", 6099900), row("d", 7759900)]).exact.length, 4);
});

test("adapters: a successful response in an unexpected shape is unreadable, not an empty result", async () => {
  const { candidatesFromIpick } = await import("../lib/sources/ipick.ts");
  const { candidatesFromPcMallMn } = await import("../lib/sources/pcmallmn.ts");
  assert.deepEqual(candidatesFromIpick("<html><body><p>redesigned</p></body></html>"), []);
  assert.deepEqual(candidatesFromPcMallMn("<html><body>redesigned</body></html>"), []);
  // The adapters turn that empty parse into SourceError("unreadable"); the registry surfaces it.
  const { scanSource } = await import("../lib/sources/index.ts");
  const { SourceError } = await import("../lib/sources/types.ts");
  const broken = { seller: "Redesigned", method: "html", searchUrl: () => "https://x/", search: async () => { throw new SourceError("unreadable", "no cards"); } };
  assert.equal((await scanSource(broken, "iphone 15")).state, "unreadable");
});

test("registry: an unreadable variant is never hidden behind an earlier empty variant", async () => {
  const { scanSource } = await import("../lib/sources/index.ts");
  const { SourceError } = await import("../lib/sources/types.ts");
  let calls = 0;
  const source = { seller: "Flaky", method: "html", searchUrl: (q) => `https://x/?q=${q}`, search: async () => { calls += 1; if (calls === 1) return []; throw new SourceError("unreadable", "shape changed"); } };
  const result = await scanSource(source, "Samsung Galaxy S24 256GB");
  assert.equal(calls, 2);
  assert.equal(result.state, "unreadable");
});

test("html fallback: a non-MNT JSON-LD offer is ignored, not taken as a tögrög price", async () => {
  const { candidatesFromHtml } = await import("../lib/sources/html.ts");
  const page = (currency) => `<html><script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: "Apple iPhone 15 128GB", offers: { price: "1299000", priceCurrency: currency, availability: "InStock" } })}</script></html>`;
  assert.deepEqual(candidatesFromHtml(page("USD"), "https://arina.mn"), []);
  assert.equal(candidatesFromHtml(page("MNT"), "https://arina.mn")[0].price, 1299000);
});

test("registry: a store that keeps us waiting past its budget is reported as timed_out", async () => {
  const { scanSource } = await import("../lib/sources/index.ts");
  const slow = { seller: "Slow", method: "api", searchUrl: () => "https://slow.example/", search: () => new Promise((resolve) => setTimeout(() => resolve([]), 500)) };
  const result = await scanSource(slow, "iphone 15", 50);
  assert.equal(result.state, "timed_out");
  assert.deepEqual(result.listings, []);
});

test("registry: a source that throws is reported as blocked, never as found", async () => {
  const { scanSource } = await import("../lib/sources/index.ts");
  const result = await scanSource({ seller: "Broken", method: "api", searchUrl: () => "https://broken.example/", search: async () => { throw new TypeError("fetch failed"); } }, "iphone 15");
  assert.equal(result.state, "blocked");
  assert.deepEqual(result.listings, []);
});

/** What the search page shows for one title: "exact", "near" or "dropped". */
async function shown(query, title) {
  const { toListings } = await import("../lib/sources/index.ts");
  return toListings([{ title, price: 1000000, url: "https://x/1", stock: "in_stock" }], "Test", query, "https://x/")[0]?.match ?? "dropped";
}

async function expectShown(rows) {
  for (const [query, title, expected] of rows) assert.equal(await shown(query, title), expected, title);
}

test("accessories: registry: a device sold with a keyboard stays, in any word order", async () => {
  await expectShown([
    ["Microsoft Surface Laptop 5", "Microsoft Surface Laptop 5 13.5 inch i5 Backlit Keyboard", "exact"],
    ["Microsoft Surface Laptop Go", "Microsoft Surface Laptop Go, English Keyboard, 8GB 128GB", "exact"],
    ["iPad Air 11 M3", "iPad Air 11 M3 Magic Keyboard 128GB", "exact"],
    ["Huawei MatePad 11.5", "Huawei MatePad 11.5 S Smart Keyboard, 8GB, 256GB", "exact"],
    ["iPad Pro 11 M2", "Magic Keyboard-тай iPad Pro 11 M2", "exact"],
    ["iPad Pro 11 M4", "Magic Keyboard бэлэгтэй iPad Pro 11 M4", "exact"],
    ["Samsung Galaxy Tab S9", "Keyboard-той Samsung Galaxy Tab S9", "exact"],
    ["iPad Pro 11 M2", "iPad Pro 11 M2 Magic Keyboard дагалдана", "exact"],
  ]);
});

test("accessories: registry: a title that may be the keyboard alone is near, never exact", async () => {
  const { accessoryVerdict, isAccessory } = await import("../lib/accessories.ts");
  await expectShown([["iPad Pro M2", "iPad Pro M2 Magic Keyboard", "near"]]);
  assert.equal(accessoryVerdict("iPad Pro M2 Magic Keyboard"), "unsure");
  assert.equal(isAccessory("iPad Pro M2 Magic Keyboard"), true);
  const { toListings } = await import("../lib/sources/index.ts");
  const confidence = (title) => toListings([{ title, price: 1000000, url: "https://x/1", stock: "in_stock" }], "Test", "iPad Pro M2", "https://x/")[0].confidence;
  assert.equal(confidence("iPad Pro M2 Magic Keyboard"), confidence("iPad Pro M2") - 10);
});

test("accessories: registry: a keyboard search still drops covers, cases and cables", async () => {
  await expectShown([
    ["Apple Magic Keyboard", "Apple Magic Keyboard silicone cover", "dropped"],
    ["Logitech MX Keys Keyboard", "Logitech MX Keys Keyboard Carrying Case", "dropped"],
    ["Keychron K2 keyboard", "Keychron K2 keyboard Cable", "dropped"],
  ]);
});

test("accessories: registry: a laptop sold with a gift bag stays", async () => {
  await expectShown([
    ["Lenovo IdeaPad 3", "Lenovo IdeaPad 3 15.6 цүнх дагалдана", "exact"],
    ["Lenovo IdeaPad 3", "Lenovo IdeaPad 3 15.6 8GB 256GB + үнэгүй цүнх", "near"],
    ["Lenovo IdeaPad 3", "Lenovo IdeaPad 3 15.6 + үнэгүй цүнх", "near"],
    ["Lenovo IdeaPad 3", "Lenovo IdeaPad 3 15.6 + mouse, цүнх", "near"],
    ["Lenovo IdeaPad 3", "Lenovo IdeaPad 3 15.6 Бэлэг: цүнх", "near"],
    ["Lenovo IdeaPad 3", "Lenovo IdeaPad 3 15.6 (цүнх, хулгана бэлгэнд)", "near"],
    // Any product, not only the names the keyboard rule knows.
    ["Dell Inspiron 15", "Dell Inspiron 15 цүнхтэй", "exact"],
    ["HP Pavilion 15", "HP Pavilion 15 + цүнх", "exact"],
    ["Canon EOS R50", "Canon EOS R50 цүнхтэй", "exact"],
    ["Canon EOS R50", "Canon EOS R50 цүнх дагалдана", "exact"],
    ["Asus TUF F15", "Asus TUF F15, цүнх бэлэг", "near"],
  ]);
});

test("accessories: registry: a bag or a keyboard for a Plus tablet is never exact", async () => {
  await expectShown([
    ["Samsung Galaxy Tab S9+", "Samsung Galaxy Tab S9+ Keyboard", "near"],
    ["Samsung Galaxy Tab S9 Plus", "Samsung Galaxy Tab S9 Plus Keyboard", "near"],
    ["Samsung Galaxy Tab S9+", "Samsung Galaxy Tab S9+ цүнх", "near"],
    ["Samsung Galaxy Tab S9+", "Samsung Galaxy Tab S9+ 5G 256GB ны цүнх", "near"],
    ["Xiaomi Redmi Pad SE", "Xiaomi Redmi Pad SE 8+256GB цүнх", "near"],
    ["iPad Air 11", "iPad Air 11 Wi-Fi + Cellular цүнх", "near"],
    ["iPad Air 11", "iPad Air 11 Wi-Fi + Cellular Keyboard", "near"],
    ["iPad", "iPad and Tablet Bluetooth Keyboard", "near"],
    ["iPad", "iPad & Tablet Keyboard", "near"],
    ["Samsung Galaxy Tab S9+", "Samsung Galaxy Tab S9+ 256GB", "exact"],
    ["Samsung Galaxy Tab S9+", "Samsung Galaxy Tab S9+ with Keyboard", "exact"],
  ]);
});

test("accessories: registry: a set that names the keyboard first is near without a memory size", async () => {
  await expectShown([
    ["iPad Air", "Magic Keyboard + iPad Air 11 M2", "near"],
    ["iPad Air", "Magic Keyboard iPad Air 11 M2 хамт", "near"],
    ["iPad Air", "Magic Keyboard + iPad Air 11 M2 128GB", "exact"],
    ["iPad Air", "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3)", "dropped"],
  ]);
});

test("accessories: the rules stay fast on a long title", async () => {
  const { accessoryVerdictFor } = await import("../lib/accessories.ts");
  const started = performance.now();
  for (const part of ["цүнх ", "+ ", " +   цүнх", "with a ", "ipad keyboard ", "цүнх   "]) accessoryVerdictFor("iPad", part.repeat(20000), "");
  assert.ok(performance.now() - started < 2000);
});

test("plus: registry: the + of a display standard, a chip or a bundle is not a Plus", async () => {
  await expectShown([
    ["Samsung QLED 55", "Samsung QLED 55 4K HDR10+ Smart TV", "exact"],
    ["Xiaomi TV A Pro 55", "Xiaomi TV A Pro 55 HDR10+", "exact"],
    ["Samsung Galaxy Tab S9", "Samsung Galaxy Tab S9 11 AMOLED HDR10+ 8GB 128GB", "exact"],
    ["Lenovo Yoga", "Lenovo Yoga LPDDR5X+1TB", "exact"],
    ["Lenovo Yoga", "Lenovo Yoga LPDDR5+512GB", "exact"],
    ["Beelink Mini S12", "Beelink Mini S12 N100+16GB+500GB", "exact"],
    ["Sony PS5", "Sony PS5+ 2 DualSense", "exact"],
  ]);
});
