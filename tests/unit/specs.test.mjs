// A wrong spec is worse than a missing one, so most of these tests name what must be left out.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { chipName, memorySize, readSpecs, screenSize } from "../../lib/specs.ts";

/** Only the values: { ram: "8 GB", ... } */
const values = (specs) => Object.fromEntries(Object.entries(specs).map(([key, spec]) => [key, spec.value]));
const title = (text) => values(readSpecs({ title: text }));
const shop = (fields, name = "Something") => values(readSpecs({ title: name, fields }));
const text = (description, name = "Something") => values(readSpecs({ title: name, description }));

test("one written form: screen", () => {
  for (const same of ['10.9"', "10.9”Liqiud Retina", "10.9 inch", "10.9-inch", "10.9 инч", "10.9инч", "10,9 inches", "10.90 inch", "10.9''", "10.9´´", "27.7 cm (10.9\")", "10.9"]) {
    assert.equal(screenSize(same), '10.9"', same);
  }
  assert.equal(screenSize("6.7 inches, 110.2 cm2 (~86.5% screen-to-body ratio)"), '6.7"');
  assert.equal(screenSize('15.6" (1920 x 1080) Display'), '15.6"');
  for (const none of ["40mm", "LED", "Liquid Retina display", "2360 x 1640 px", "27.7 cm", "247.6 x 178.5 x 6.1 мм", '7.6 inch, 6.2 inch', "", "40"]) assert.equal(screenSize(none), null, none);
});

test("one written form: RAM and storage", () => {
  for (const same of ["8GB", "8 GB", "8ГБ", "8 гб", "8Gb", "8GB DDR4", "8 GB DDR4-3200"]) assert.equal(memorySize(same), "8 GB", same);
  for (const same of ["1TB", "1 TB", "1ТБ", "1024GB", "1000 GB", "1TB SSD"]) assert.equal(memorySize(same), "1 TB", same);
  assert.equal(memorySize("2048GB"), "2 TB");
  assert.equal(memorySize("512GB M.2 NVMe™ SSD"), "512 GB");
  assert.equal(memorySize("M2 512gb"), "512 GB");
  assert.equal(memorySize("24GB (1x16GB + 1x8GB)"), "24 GB");
  for (const none of ["128GB 8GB RAM", "8", "12MB", "10Gb/s", "1TB хүртэл", "up to 1TB", "100GB", ""]) assert.equal(memorySize(none), null, none);
});

test("one written form: chip", () => {
  const same = {
    M3: ["Apple M3 chip", "M3", "M3 Chip with next-generation Neural Engine 8-core CPU"],
    "M4 Pro": ["Apple M4 Pro"],
    A16: ["A16 Bionic", "Apple A16", "A16"],
    "A17 Pro": ["Apple A17 Pro"],
    "Core i5-13420H": ["Intel Core i5-13420H", "Intel® Core™ i5-13420H (8 цөм)", "i5-13420H", "I5 13420h"],
    "Core i7-1255U": ["12th Gen Intel® Core i7-1255U (10-core) Processor"],
    "Core i5-1135G7": ["Intel core i5-1135G7"],
    "Core Ultra 5 322": ["Intel Core Ultra 5-322", "Core Ultra 5 322"],
    "Core Ultra 7 256V": ["Intel Core Ultra 7-256V"],
    "Core 5 205H": ["Intel Core 5-205H"],
    "Ryzen 5 40": ["AMD Ryzen 5 40"],
    "Ryzen 7 8840HS": ["AMD Ryzen 7-8840HS", "Ryzen 7 8840HS"],
    "Ryzen 5 PRO 7530U": ["AMD Ryzen 5 PRO 7530U"],
    "Ryzen AI 9 HX 370": ["AMD Ryzen AI 9 HX 370"],
    "Snapdragon 8 Elite Gen 5": ["Qualcomm SM8850-1-AD Snapdragon 8 Elite Gen 5 (3 nm)"],
    "Snapdragon 8 Elite": ["Snapdragon 8 Elite for Galaxy"],
    "Snapdragon 8 Gen 3": ["Qualcomm SM8650-AC Snapdragon 8 Gen 3 (4 nm)"],
    "Snapdragon 8+ Gen 1": ["Snapdragon 8+ Gen 1"],
    "Snapdragon 680": ["Qualcomm SM6225 Snapdragon 680 4G (6 nm)"],
    "Snapdragon X Plus": ["Snapdragon X Plus"],
    "Exynos 2600": ["Exynos 2600 (2 nm)", "Exynos 2600 (2 nm) - ROW"],
    "Dimensity 6100+": ["MediaTek Dimensity 6100+"],
    "Helio G99": ["Mediatek Helio G99"],
    "Core i5": ["Intel Core i5 11-р үе", "Core i5"],
  };
  for (const [name, texts] of Object.entries(same)) for (const one of texts) assert.equal(chipName(one), name, one);
  for (const none of ["8-core", "Octa-core (4x2.4 GHz Cortex-A78 & 4x1.8 GHz Cortex-A55)", "9-core 4.4 GHz (3 performance cores, 6 efficiency cores) - 256", "Snapdragon", "M4/M3", "Core i5/i7", ""]) {
    assert.equal(chipName(none), null, none);
  }
});

test("a chip text with two regions keeps both, two chips without regions give nothing", () => {
  const both = "Snapdragon 8 Elite Gen 5 (US/CN) / Exynos 2600 (ROW)";
  assert.equal(chipName("Qualcomm SM8850-AC Snapdragon 8 Elite Gen 5 (3 nm) - US/CN \r\nExynos 2600 (2 nm) - ROW"), both);
  assert.equal(chipName("Qualcomm SM8850-AC Snapdragon 8 Elite Gen 5 (3 nm) - US/CN Exynos 2600 (2 nm) - ROW"), both);
  assert.equal(chipName(both), both, "its own form reads back the same");
  assert.equal(chipName("Snapdragon 8 Gen 3, Exynos 2400"), null);
});

test("title: every spec that is written for sure", () => {
  assert.deepEqual(title("Lenovo IdeaPad Slim 3 15IRH10, Intel Core i5-13420H, 15.3 inch WUXGA, 8GB DDR5-4800, 512GB SSD, Intel UHD Graphics, 3-Cell 50Wh, 65W, 1CourierCarryin, No OS - Luna Grey"), { screen: '15.3"', ram: "8 GB", storage: "512 GB", chip: "Core i5-13420H" });
  assert.deepEqual(title("Lenovo IdeaPad Slim 3 16IPH11, Intel Core Ultra 5-322, 16 inch WUXGA, 24GB (1x16GB + 1x8GB) DDR5, 512GB SSD"), { screen: '16"', ram: "24 GB", storage: "512 GB", chip: "Core Ultra 5 322" });
  assert.deepEqual(title("Lenovo IdeaPad Slim 3 15AMN8, AMD Ryzen 5 40, AMD Radeon 610M, 15.6 inch, 8GB DDR5, 256GB SSD, 3 Cell 47Wh"), { screen: '15.6"', ram: "8 GB", storage: "256 GB", chip: "Ryzen 5 40" });
  assert.deepEqual(title("Apple iPad Air 11 inch, M4 Chip, Wi-Fi, 128GB, Blue"), { screen: '11"', storage: "128 GB", chip: "M4" });
  assert.deepEqual(title("iPad A16 Gen11"), { chip: "A16" });
  assert.deepEqual(title('Macbook Air 13.6" M2(2022)'), { screen: '13.6"', chip: "M2" });
  assert.deepEqual(title("iPad Air 13(M2) 2024 128GB KH/A"), { screen: '13"', storage: "128 GB", chip: "M2" });
  assert.deepEqual(title("Apple iPad Air 10.9 256GB Wifi Sky Blue MYFY2ZA/A"), { screen: '10.9"', storage: "256 GB" });
  assert.deepEqual(title("Lenovo Ideapad 5 14Q8X9 2in1 Snapdragon X Plus 16GB 1TB SSD "), { ram: "16 GB", storage: "1 TB", chip: "Snapdragon X Plus" });
  assert.deepEqual(title("Samsung Galaxy Tab A7 Lite SM-T225NZACOKD 4GB 64GB Gray"), { ram: "4 GB", storage: "64 GB" });
  assert.deepEqual(title("Lenovo ThinkPad RAM 16GB SSD 512GB"), { ram: "16 GB", storage: "512 GB" });
  assert.deepEqual(title("Lenovo ThinkPad 16GB RAM 512GB SSD"), { ram: "16 GB", storage: "512 GB" });
  assert.deepEqual(title("Apple iPhone 15 Pro Max 256GB"), { storage: "256 GB" });
  assert.deepEqual(title('"iPhone 15" утас 128GB'), { storage: "128 GB" });
  assert.deepEqual(title("iPhone 16/128GB"), { storage: "128 GB" });
  assert.deepEqual(readSpecs({ title: "iPad Air 128GB" }), { storage: { value: "128 GB", from: "title" } });
});

test("title: a model number is not a size of memory", () => {
  assert.deepEqual(title("Samsung Galaxy S25+ 256GB"), { storage: "256 GB" });
  assert.deepEqual(title("Samsung Galaxy S26 /256GB/ Sky Blue"), { storage: "256 GB" });
  assert.deepEqual(title("Samsung Galaxy S26+,12GB, 256GB, Violet"), { ram: "12 GB", storage: "256 GB" });
  assert.deepEqual(title("Apple iPhone 16+ 256GB"), { storage: "256 GB" });
  assert.deepEqual(title("Samsung S 24+ 256GB"), { storage: "256 GB" });
  assert.deepEqual(title("iPad mini 6/128GB"), { storage: "128 GB" });
  assert.deepEqual(title("iPad 10 /64GB/ 2022"), { storage: "64 GB" });
  assert.deepEqual(title("iPad Pro 11 4/256GB").ram, undefined);
  assert.deepEqual(title("iPad, Wi-Fi 6 / 256GB"), { storage: "256 GB" });
  assert.deepEqual(title("Lenovo IdeaPad Ryzen 3/8GB/256GB").ram, "8 GB");
});

test("title: memory pairs are RAM, then storage", () => {
  const pair = { ram: "12 GB", storage: "256 GB" };
  for (const one of ["Samsung Galaxy S25 12/256GB", "Samsung Galaxy S25 12+256GB", "Samsung Galaxy S25 12GB+256GB", "Samsung Galaxy S25 12GB/256", "Samsung Galaxy S25 12 / 256", "Samsung Galaxy S25 12/256ГБ", "Xiaomi Redmi Note 13 Pro 5G 12+256", "Xiaomi Redmi Note 13 Pro 12/256GB", "Samsung Galaxy Tab S9 Ultra 12/256"]) {
    assert.deepEqual(title(one), pair, one);
  }
  assert.deepEqual(title("Redmi 13 8+ 256GB"), { ram: "8 GB", storage: "256 GB" });
  assert.deepEqual(title("MacBook Pro 14 M3 16/1TB"), { screen: '14"', ram: "16 GB", storage: "1 TB", chip: "M3" });
  // "12" can be the model number (Redmi 12), so the RAM is left out.
  for (const one of ["Redmi 12/128", "Xiaomi Redmi 12/128GB 5G", "Xiaomi 12/128GB", "2023 Redmi Note 12+128GB"]) assert.deepEqual(title(one), { storage: "128 GB" }, one);
  for (const none of ["Hot Wheels 1/64", "Khaan bank 24/7", "Calendar 12/25", "Redmi 128/256"]) assert.deepEqual(title(none), {}, none);
});

test("title: a lone small size can be RAM or storage, so it is left out", () => {
  for (const none of ["Samsung Galaxy Tab 8GB", "iPad 32GB", "Lenovo laptop 16GB"]) assert.deepEqual(title(none), {}, none);
});

test("title: several variants give no value, and the shop's data does not fill it", () => {
  assert.deepEqual(title("iPad Air M4 128GB/256GB"), { chip: "M4" });
  assert.deepEqual(title("iPhone 15 128/256GB"), {});
  assert.deepEqual(title("iPhone 7 32GB 128GB"), {});
  for (const none of ["iPad 9.7 32/128GB", "iPad 16/64GB", "iPhone 32/128GB", "iPhone 6s 16/128GB"]) assert.equal(title(none).storage, undefined, none);
  assert.deepEqual(title("iPad Air M4/M3 128GB"), { storage: "128 GB" });
  assert.deepEqual(title("iPad Air 11 inch, 13 inch M4"), { chip: "M4" });
  assert.deepEqual(title("Galaxy S25 8/128/256GB"), { ram: "8 GB" });
  assert.deepEqual(title("Lenovo V15 8GB/16GB RAM 512GB SSD"), { storage: "512 GB" });
  assert.deepEqual(title("Lenovo V15 i5-1235U/1255U 8GB 512GB SSD"), { ram: "8 GB", storage: "512 GB" });
  assert.deepEqual(title("MacBook Pro 14 M4 Pro/Max 512GB"), { screen: '14"', storage: "512 GB" });
  assert.deepEqual(shop({ storage: "128GB", chipset: "M4" }, "iPad Air M4/M3 128GB/256GB"), {});
});

test("title: memory of a graphics card, a memory card or an option is not the product's memory", () => {
  assert.deepEqual(title("Lenovo LOQ 15IRH11E, Intel Core 5-205H, 15.3 inch WUXGA, 16GB DDR5-5200, 512GB SSD, NVIDIA GeForce RTX3050 4GB G6 128B"), { screen: '15.3"', ram: "16 GB", storage: "512 GB", chip: "Core 5 205H" });
  assert.deepEqual(title("Gigabyte GeForce RTX 4060 Ti 16GB GDDR6"), {});
  assert.deepEqual(title("Acer laptop MX350 2GB 512GB SSD"), { storage: "512 GB" });
  assert.deepEqual(title("ASUS TUF i7-13620H RTX 4050 6GB 16GB 512GB"), { ram: "16 GB", storage: "512 GB", chip: "Core i7-13620H" });
  assert.deepEqual(title("ASUS TUF RTX 4050 16GB RAM 512GB SSD"), { ram: "16 GB", storage: "512 GB" });
  assert.deepEqual(title("Samsung Galaxy A15 128GB microSD 1TB хүртэл"), { storage: "128 GB" });
  assert.deepEqual(title("Lenovo laptop 8GB (up to 32GB) 512GB SSD"), { ram: "8 GB", storage: "512 GB" });
  assert.deepEqual(title("AMD Radeon 610M, 8GB DDR5, 256GB SSD"), { ram: "8 GB", storage: "256 GB" });
});

test("title: names that look like a chip are not one", () => {
  assert.equal(title("Samsung Galaxy A16 5G 128GB").chip, undefined);
  assert.equal(title("Poco M4 Pro 8/256GB").chip, undefined);
  assert.equal(title("Lenovo Tab M9 4GB 64GB").chip, undefined);
  assert.equal(title("Kingston SSD M2 512GB").chip, undefined);
  assert.equal(title("Kingston SSD M.2 512GB").chip, undefined);
  assert.equal(title("Lenovo laptop i5 1080p 8GB 256GB SSD").chip, "Core i5");
  assert.equal(title("Lenovo laptop Ryzen 5 16GB 512GB SSD").chip, "Ryzen 5");
  assert.equal(title("Lenovo laptop Ryzen 5 15.6 inch 16GB 512GB SSD").chip, "Ryzen 5");
  assert.equal(title("Intel Core Ultra 7 512GB SSD 16GB RAM").chip, "Core Ultra 7");
  // "MacBook M4 Pro" can be a MacBook Pro with the M4.
  assert.equal(title("MacBook M4 Pro 512GB").chip, undefined);
  assert.equal(title("MacBook Pro 14 M4 Pro 512GB").chip, "M4 Pro");
});

test("accessories and other products get no invented specs", () => {
  for (const none of [
    "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3/M2/5th gen/4th gen), US English, Black",
    "iPad Air 11 inch M4 screen protector",
    "iPad Air 11 inch шилэн наалт",
    "COTECi iPad 10.9 inch цүнх",
    "Lenovo Essential USB Mouse, Black",
    "Wireless mouse for MacBook Air M2",
    "65W USB-C charger for MacBook Pro 14 inch",
    "Laptop backpack 15.6 inch",
    "26 inch bicycle",
    "Samsung Galaxy Watch 8, 40mm, Silver",
  ]) {
    assert.deepEqual(title(none), {}, none);
    assert.deepEqual(shop({ "Таарах загвар": "iPad Air 11-inch for M4, M3, M2", size: '6.2"', Power: "65W" }, none), {}, none);
  }
  assert.deepEqual(readSpecs({ title: 'Macbook Air 13.6" M2(2022)', url: "https://gadget.mn/product/ctf-macbook-screen-protector-privacy" }), {});
  // A real listing at 255,920₮: only the shop's brand field tells that it is not the laptop.
  assert.deepEqual(shop({ brand: "CASETIFY" }, 'Macbook Air 13.6" M2(2022)'), {});
});

test("shop fields: the keys each shop uses", () => {
  for (const key of ["display", "screen_size", "Дэлгэц / Display", "Дэлгэцний хэмжээ / Screen Size", "Display\t"]) assert.deepEqual(shop({ [key]: "\t14 Inch FHD" }), { screen: '14"' }, key);
  for (const key of ["ram", "RAM ", "Санах ойшил"]) assert.deepEqual(shop({ [key]: "12GB DDR4 3200MHz RAM" }), { ram: "12 GB" }, key);
  for (const key of ["storage", "internal_storage", "memory_internal", "HARD", "SSD", "SSD M.2", "hardssd", "storege", "Багтаамж / Storage"]) assert.deepEqual(shop({ [key]: "M2 512gb" }), { storage: "512 GB" }, key);
  for (const key of ["chipset", "processor_model", "processor", "CPU Model", "Процессор / CPU", "Цөм / CPU", "cpu"]) assert.deepEqual(shop({ [key]: "Intel Core i3-1115G4" }), { chip: "Core i3-1115G4" }, key);
  assert.deepEqual(readSpecs({ title: "Something", fields: { ram: "8GB" } }), { ram: { value: "8 GB", from: "shop" } });
});

test("shop fields: traps", () => {
  assert.deepEqual(shop({ memory_internal: "128GB 8GB RAM" }), { ram: "8 GB", storage: "128 GB" });
  assert.deepEqual(shop({ internal_storage: "16GB 2GB RAM" }), { ram: "2 GB", storage: "16 GB" });
  assert.deepEqual(shop({ cpu: "8-core", size: '11"', display_resolution: "2360 x 1640 px", gpu: "RTX 5050 8GB" }), {});
  assert.deepEqual(shop({ processor: "AMD Ryzen 7", processor_model: "AMD Ryzen 7-8840HS", cpu: "8-core" }), { chip: "Ryzen 7 8840HS" });
  assert.deepEqual(shop({ storage: "128GB", internal_storage: "256GB" }), {}, "the shop disagrees with itself");
  assert.deepEqual(shop({ ram: "128GB", storage: "128GB" }), { storage: "128 GB" }, "RAM is never as big as the storage");
});

test("the title wins over the shop's data", () => {
  const specs = readSpecs({ title: 'Lenovo ideaPad 5 15IAL7 i7-12Th  15.6"', fields: { display: "15.7", cpu: "12th Gen Intel® Core i7-1255U (10-core) Processor", hardssd: "M2 512gb", ram: "12 GB" } });
  assert.deepEqual(specs, {
    screen: { value: '15.6"', from: "title" },
    ram: { value: "12 GB", from: "shop" },
    storage: { value: "512 GB", from: "shop" },
    // The title only says "i7"; the shop's full name agrees with it.
    chip: { value: "Core i7-1255U", from: "shop" },
  });
  assert.deepEqual(readSpecs({ title: "Samsung Galaxy Book i5 8GB 256GB SSD", fields: { processor: "Intel Core i7-1165G7" } }).chip, { value: "Core i5", from: "title" });
});

test("description: only labelled text counts", () => {
  assert.deepEqual(text("RAM: 8GB DDR4 (upgradeable)\nStorage: 256GB NVMe SSD\nDisplay: 15.6\" Full HD (1920x1080)\nCPU: Intel Core i3-1315U (13th Gen, 6-core)"), { screen: '15.6"', ram: "8 GB", storage: "256 GB", chip: "Core i3-1315U" });
  assert.deepEqual(text("<p><strong>RAM:</strong> 8GB</p><ul><li>Storage&nbsp;- 256GB</li></ul><table><tr><td>Display</td><td>14 inch</td></tr></table>"), { screen: '14"', ram: "8 GB", storage: "256 GB" });
  assert.deepEqual(text("All-screen design with a 10.9-inch Liquid Retina display. A14 Bionic chip. 16GB of DDR4 RAM\n512GB PCIe NVMe SSD storage"), {});
  assert.deepEqual(text("Санах ой: 8GB DDR4-3200MHz (суурилуулсан), нийт 16GB хүртэл өргөтгөх боломжтой\nХадгалах төхөөрөмж: 512GB M.2 2242 SSD; нэмэлт 2.5\" HDD (1TB хүртэл) болон M.2 SSD (1TB хүртэл) дэмждэг"), { ram: "8 GB", storage: "512 GB" });
  assert.deepEqual(text("RAM: 1TB хүртэл\nStorage: up to 1TB"), {});
  assert.deepEqual(text("External display: 27 inch\nBattery capacity: 5000mAh\n(~91.6% screen-to-body ratio) 11 inch"), {});
  assert.deepEqual(text("RAM: 8GB\nRAM: 16GB\nStorage: 512GB"), { storage: "512 GB" });
});

test("description: a 'Memory' label can mean RAM or storage", () => {
  assert.deepEqual(text("Memory - 256GB 12GB RAM"), { ram: "12 GB", storage: "256 GB" });
  assert.deepEqual(text("Memory -4Gb\nStorage -64GB"), { ram: "4 GB", storage: "64 GB" });
  assert.deepEqual(text("Memory - 128Gb"), { storage: "128 GB" });
  assert.deepEqual(text("Memory: 16GB"), {});
  assert.deepEqual(text("Memory: 16GB", "Lenovo V15 512GB SSD"), { ram: "16 GB", storage: "512 GB" });
});

test("missing, null, array or non-text shop data gives no spec and no error", async () => {
  const { candidatesFromHits } = await import("../../lib/sources/cody.ts");
  const read = (extra) => {
    const [candidate] = candidatesFromHits([{ _source: { name: "Something", price: 1000000, slug: "x", ...extra } }], (s) => s);
    return readSpecs({ title: candidate.title, ...candidate.raw });
  };
  for (const property of [undefined, null, [], ["8GB"], "8GB", 8, { ram: null, storage: 256, display: ["11 inch"], chipset: { name: "M4" } }]) assert.deepEqual(read({ property }), {});
  for (const description of [undefined, null, [], 8, { a: 1 }, ""]) assert.deepEqual(read({ description }), {});
  assert.deepEqual(values(read({ property: { ram: "8GB", storage: 256 } })), { ram: "8 GB" });
  assert.deepEqual(readSpecs({ title: "" }), {});
});

/** What each product of the fixture must give; `shop` names the keys that come from the shop's data. */
const REAL = {
  "Apple iPad Air 11 inch, M4 Chip, Wi-Fi, 128GB, Blue": ['11"', "12 GB", "128 GB", "M4"],
  "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3/M2/5th gen/4th gen), US English, Black": [],
  "Samsung Galaxy S26, 12GB, 512GB, Violet": ['6.3"', "12 GB", "512 GB", "Snapdragon 8 Elite Gen 5 (US/CN) / Exynos 2600 (ROW)"],
  "Samsung Galaxy Watch 8, 40mm, Silver": [undefined, undefined, "32 GB", "Exynos W1000"],
  "Lenovo IdeaPad Slim 3 15IRH10": ['15.3"', "8 GB", "512 GB", "Core i5-13420H"],
  "Lenovo IdeaPad Slim 3 16IPH11": ['16"', "24 GB", "512 GB", "Core Ultra 5 322"],
  "Lenovo Essential USB Mouse, Black": [],
  "Apple iPad Air M1-Chip 64GB Pink": ['10.9"', undefined, "64 GB", "M1"],
  "Apple iPad Air 13 inch M2-Chip Wi-Fi 128GB": ['13"', "8 GB", "128 GB", "M2"],
  "Apple iPad Air M1-Chip Wi-Fi 64GB Blue": ['10.9"', undefined, "64 GB", "M1"],
  'Apple iPad Air 10.9" Wi-Fi Cellular 64GB Green': ['10.9"', undefined, "64 GB", "A14"],
  "Lenovo V15 G4 i5-13420H": ['15.6"', "8 GB", "512 GB", "Core i5-13420H"],
  "Lenovo Thinkpad T14s": ['14"', "16 GB", "512 GB", "Core i5-1240P"],
  "Lenovo ThinkPad X1 Carbon G9": ['13.5"', "8 GB", "256 GB", "Core i5-1130G7"],
  "Samsung Galaxy S25+ 256GB": ['6.7"', "12 GB", "256 GB", undefined],
  "Samsung Galaxy A05s 128GB": ['6.7"', "4 GB", "128 GB", "Snapdragon 680"],
  "Samsung Galaxy A55 128GB": ['6.6"', "8 GB", "128 GB", "Exynos 1480"],
  "iPad Air 5th Generation 64GB Wifi Silver Used": ['10.9"', "4 GB", "64 GB", "M1"],
  "iPad Air 5th Generation 64GB Wifi Starlight LL/A New": ['10.9"', "8 GB", "64 GB", "M1"],
  "Samsung Galaxy Book Alpha 2 i5-1165G7": ['14"', "16 GB", "512 GB", "Core i5-1165G7"],
  "Samsung Galaxy S26 /256GB/ Cobalt Violet": ['6.3"', "12 GB", "256 GB", "Exynos 2600"],
  "Lenovo LOQ 15IRH11E": ['15.3"', "16 GB", "512 GB", "Core 5 205H"],
  "iPad Air 13(M2) 2024 128GB KH/A": ['13"', "8 GB", "128 GB", "M2"],
  "Lenovo IdeaPad 3 i3": ['15.6"', "4 GB", "128 GB", "Core i3-1115G4"],
  "Lenovo ideaPad 5 15IAL7": ['15.6"', "12 GB", "512 GB", "Core i7-1255U"],
  "SSD Lenovo 240GB": [undefined, undefined, "240 GB", undefined],
  "Samsung Galaxy Watch 6": ['1.5"', "2 GB", "16 GB", "Exynos W930"],
  "Samsung Galaxy S24 Ultra": ['6.8"', "12 GB", "256 GB", "Snapdragon 8 Gen 3"],
};

test("real answers of 2027-01-01, one product per shop shape", async () => {
  const { candidatesFromHits } = await import("../../lib/sources/cody.ts");
  const stores = JSON.parse(await readFile(new URL("../fixtures/specs-cody.json", import.meta.url), "utf8"));
  const candidates = Object.values(stores).flatMap((hits) => candidatesFromHits(hits, (slug) => slug));
  assert.equal(candidates.length, Object.keys(REAL).length);
  for (const [name, [screen, ram, storage, chip]] of Object.entries(REAL)) {
    const found = candidates.filter((candidate) => candidate.title.trim().startsWith(name));
    assert.equal(found.length, 1, name);
    const specs = values(readSpecs({ title: found[0].title, ...found[0].raw }));
    assert.deepEqual([specs.screen, specs.ram, specs.storage, specs.chip], [screen, ram, storage, chip], name);
  }
});

test("a listing carries the specs and never the raw text", async () => {
  const { toListings } = await import("../../lib/sources/index.ts");
  const base = { price: 3299000, stock: "in_stock" };
  const [withRaw, titleOnly] = toListings([
    { ...base, title: "Apple iPad Air 11 inch, M4 Chip, 128GB", url: "https://x/1", raw: { fields: { ram: "12GB" }, description: "SECRET-RAW" } },
    { ...base, title: "Apple iPad Air 5th Generation", url: "https://x/2" },
  ], "Test", "iPad Air", "https://x/");
  assert.deepEqual(withRaw.specs, { screen: { value: '11"', from: "title" }, ram: { value: "12 GB", from: "shop" }, storage: { value: "128 GB", from: "title" }, chip: { value: "M4", from: "title" } });
  assert.equal("raw" in withRaw, false);
  assert.equal(JSON.stringify(withRaw).includes("SECRET-RAW"), false);
  assert.equal("specs" in titleOnly, false, "nothing read: no empty object in the report");
});

test("Cody asks for the two extra fields in the same request", async (t) => {
  const { CODY_STORES } = await import("../../lib/sources/cody.ts");
  const bodies = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return Response.json({ hits: { hits: [{ _source: { name: "iPad Air", price: 1000000, slug: "a", property: { ram: "8GB" }, description: "RAM: 8GB" } }] } });
  });
  const [candidate] = await CODY_STORES[0].search("iPad Air");
  assert.equal(bodies.length, 1);
  assert.ok(bodies[0]._source.includes("property") && bodies[0]._source.includes("description"));
  assert.deepEqual(candidate.raw, { fields: { ram: "8GB" }, description: "RAM: 8GB" });
});

test("long outside text is read in a bounded time", () => {
  const size = 100_000;
  const fill = (part) => part.repeat(Math.ceil(size / part.length)).slice(0, size);
  for (const part of ["<", "<a ", "(", "8", "8 ", "8/", "8GB ", "8GB/", "RAM: ", "RAM: 8GB\n", "Display", "Display - ", " ", "\n", "- ", "ryzen ", "snapdragon 8 ", "core ultra ", "i5-", "m4/", "&nbsp;", '1"', "1.", "ram", "(1x8GB + ", "rtx 4060 ", "Санах ой "]) {
    const long = fill(part);
    const started = performance.now();
    readSpecs({ title: long, fields: { ram: long, display: long, storage: long, chipset: long }, description: long });
    const took = performance.now() - started;
    assert.ok(took < 100, `${JSON.stringify(part)} took ${Math.round(took)} ms`);
  }
});
