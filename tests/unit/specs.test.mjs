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
  assert.deepEqual(title("Lenovo IdeaPad Ryzen 3/8GB/256GB").ram, undefined);
});

test("title: memory pairs are RAM, then storage", () => {
  const pair = { ram: "12 GB", storage: "256 GB" };
  for (const one of ["Samsung Galaxy S25 12/256GB", "Samsung Galaxy S25 12+256GB", "Samsung Galaxy S25 12GB+256GB", "Samsung Galaxy S25 12GB/256", "Samsung Galaxy S25 12 / 256", "Samsung Galaxy S25 12/256ГБ", "Xiaomi Redmi Note 13 Pro 5G 12+256", "Xiaomi Redmi Note 13 Pro 12/256GB", "Samsung Galaxy Tab S9 Ultra 12/256"]) {
    assert.deepEqual(title(one), pair, one);
  }
  assert.deepEqual(title("Redmi 13 8+ 256GB"), { storage: "256 GB" }, "a plus before a space is part of the name, as in iPhone 16+ 256GB");
  assert.deepEqual(title("MacBook Pro 14 M3 16/1TB"), { screen: '14"', storage: "1 TB", chip: "M3" }, "16 can be a 16-inch MacBook");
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
  assert.deepEqual(title("Galaxy S25 8/128/256GB"), {}, "three sizes are variants");
  assert.deepEqual(title("Lenovo V15 8GB/16GB RAM 512GB SSD"), {});
  assert.deepEqual(title("Lenovo V15 i5-1235U/1255U 8GB 512GB SSD"), { ram: "8 GB", storage: "512 GB" });
  assert.deepEqual(title("MacBook Pro 14 M4 Pro/Max 512GB"), { screen: '14"', storage: "512 GB" });
  assert.deepEqual(shop({ storage: "128GB", chipset: "M4" }, "iPad Air M4/M3 128GB/256GB"), {});
});

test("title: memory of a graphics card, a memory card or an option is not the product's memory", () => {
  assert.deepEqual(title("Lenovo LOQ 15IRH11E, Intel Core 5-205H, 15.3 inch WUXGA, 16GB DDR5-5200, 512GB SSD, NVIDIA GeForce RTX3050 4GB G6 128B"), { screen: '15.3"', chip: "Core 5 205H" });
  assert.deepEqual(title("Gigabyte GeForce RTX 4060 Ti 16GB GDDR6"), {});
  assert.deepEqual(title("Acer laptop MX350 2GB 512GB SSD"), {});
  assert.deepEqual(title("ASUS TUF i7-13620H RTX 4050 6GB 16GB 512GB"), { chip: "Core i7-13620H" });
  assert.deepEqual(title("ASUS TUF RTX 4050 16GB RAM 512GB SSD"), {});
  assert.deepEqual(title("Samsung Galaxy A15 128GB microSD 1TB хүртэл"), {});
  assert.deepEqual(title("Lenovo laptop 8GB (up to 32GB) 512GB SSD"), {});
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
  assert.deepEqual(shop({ ram: "128GB", storage: "128GB" }), {}, "a phone never has 128GB of RAM: the shop can have swapped its fields");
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
  assert.deepEqual(text("RAM: 8GB DDR4 (upgradeable)\nStorage: 256GB NVMe SSD\nDisplay: 15.6\" Full HD (1920x1080)\nCPU: Intel Core i3-1315U (13th Gen, 6-core)"), { screen: '15.6"', storage: "256 GB", chip: "Core i3-1315U" });
  assert.deepEqual(text("<p><strong>RAM:</strong> 8GB</p><ul><li>Storage&nbsp;- 256GB</li></ul><table><tr><td>Display</td><td>14 inch</td></tr></table>"), { screen: '14"', ram: "8 GB", storage: "256 GB" });
  assert.deepEqual(text("All-screen design with a 10.9-inch Liquid Retina display. A14 Bionic chip. 16GB of DDR4 RAM\n512GB PCIe NVMe SSD storage"), {});
  assert.deepEqual(text("Санах ой: 8GB DDR4-3200MHz (суурилуулсан), нийт 16GB хүртэл өргөтгөх боломжтой\nХадгалах төхөөрөмж: 512GB M.2 2242 SSD; нэмэлт 2.5\" HDD (1TB хүртэл) болон M.2 SSD (1TB хүртэл) дэмждэг"), {});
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
  for (const part of ["<", "<a ", "(", "8", "8 ", "8/", "8GB ", "8GB/", "RAM: ", "RAM: 8GB\n", "Display", "Display - ", " ", "\n", "- ", "ryzen ", "snapdragon 8 ", "core ultra ", "i5-", "m4/", "&nbsp;", '1"', "1.", "ram", "(1x8GB + ", "rtx 4060 ", "Санах ой ", "----1----1----1----1----1--% 8GB ", "-1+-1-+1% 8GB ", "-1"]) {
    const long = fill(part);
    const started = performance.now();
    readSpecs({ title: long, fields: { ram: long, display: long, storage: long, chipset: long }, description: long });
    const took = performance.now() - started;
    assert.ok(took < 100, `${JSON.stringify(part)} took ${Math.round(took)} ms`);
  }
});

/** Only the memory: [ram, storage]. */
const memory = (specs) => [specs.ram, specs.storage];
const NO_MEMORY = [undefined, undefined];

test("memory: the label decides what a size is", () => {
  for (const one of ["64GB (1TB microSD)", "64GB (1TB expandable)", "64GB, 1TB-аар өргөтгөх боломжтой"]) assert.deepEqual(shop({ storage: one }), {}, one);
  for (const one of ["8GB (max 64GB)", "4GB (Max 32GB)"]) assert.deepEqual(shop({ ram: one }), {}, one);
  assert.deepEqual(memory(title("Samsung Galaxy Tab A7 Lite 32GB, 1TB microSD")), [undefined, undefined]);
  assert.deepEqual(memory(title("iPad Pro 11 2018 64GB/256GB/512GB/1TB")), [undefined, undefined]);
  assert.deepEqual(memory(text("Capacity: 64GB, 256GB, 512GB, 1TB", "iPad Pro 11 2018 256GB Wi-Fi")), [undefined, "256 GB"]);
  assert.equal(title("Samsung Galaxy A06 + 128GB microSD").storage, undefined);
  assert.deepEqual(shop({ storage: "64GB, 128GB" }), {}, "two loose sizes under one label");
  assert.deepEqual(shop({ ram: "8GB, 256GB" }), {});
  assert.deepEqual(shop({ storage: "8GB/256GB" }), {}, "no RAM word under a storage label");
  assert.deepEqual(shop({ storage: "12+256GB" }), {});
  assert.deepEqual(title("Lenovo laptop 8GB RAM 256GB SSD"), { ram: "8 GB", storage: "256 GB" });
  assert.deepEqual(title("Lenovo laptop 16GB 512GB"), { ram: "16 GB", storage: "512 GB" });
});

test("memory: two RAM modules are never one value", () => {
  assert.deepEqual(memory(title("Lenovo ThinkPad E14, Intel Core i5-1235U, 14 inch, 8GB Soldered DDR4-3200 + 8GB SO-DIMM DDR4-3200, 512GB SSD")), NO_MEMORY);
  assert.deepEqual(memory(title("Lenovo IdeaPad 3, 4GB Soldered + 4GB SO-DIMM DDR4, 256GB SSD")), NO_MEMORY);
  for (const one of ["8GB + 8GB", "8GB*2", "2*8GB DDR4", "8GB х 2", "8GB x 2", "2x8GB", "8GB × 2"]) assert.deepEqual(shop({ ram: one }), {}, one);
  assert.deepEqual(shop({ ram: "16GB (8GB*2)" }), { ram: "16 GB" });
  assert.deepEqual(title("Lenovo laptop 24GB (1x16GB + 1x8GB) DDR5"), {}, "one small size says nothing in a title");
  assert.deepEqual(title("Samsung Galaxy S25 8GB+256GB Navy 8GB+256GB"), {});
});

test("chip: an Intel Core m3 or m5 is not an Apple chip", () => {
  for (const one of ["MacBook 12 inch 2017 Core m3 8GB 256GB", "Macbook Retina 12 inch (2016) m3-6Y30 256GB", "Macbook 12 m3 8100Y 256GB"]) assert.equal(title(one).chip, undefined, one);
  for (const one of ["Intel Core m3-7Y30", "Intel Core m3-8100Y", "Intel Core M5-6Y57"]) assert.deepEqual(shop({ processor: one }), {}, one);
  assert.equal(title("MacBook Air 13 M3 16GB 512GB").chip, "M3");
});

test("chip: a core count before a number is not an Intel chip", () => {
  for (const one of ["Kids tablet Quad Core 7 inch 2GB 32GB", "Таблет Octa Core 7 inch 4GB 64GB"]) assert.equal(title(one).chip, undefined, one);
  for (const one of ["Octa-core 5 nm", "Octa core 7 nm", "Quad Core 3 GHz", "Octa Core 5 205H", "Core 7 150 GHz"]) assert.equal(chipName(one), null, one);
  assert.equal(chipName("Intel Core 5"), "Core 5");
  assert.equal(chipName("Intel Core 5 120U"), "Core 5 120U");
});

test("memory of a graphics card with any suffix is not RAM", () => {
  for (const one of ["MacBook Pro 16 2019 i9 1TB Radeon Pro 5500M 4GB", "ASUS TUF A16 Ryzen 7 RX 7600S 8GB 512GB SSD", "ASUS TUF RTX 4070 Ti Super 16GB 1TB SSD", "Acer Arc A370M 4GB 1TB SSD", "MSI laptop RTX 4050 Laptop GPU 6GB 1TB SSD"]) assert.equal(title(one).ram, undefined, one);
  assert.equal(title("ASUS TUF RTX 4050 RAM 16GB 512GB SSD").ram, undefined);
});

test("a quoted name is not an inch size", () => {
  for (const one of ['Утас ("iPhone 15") 128GB', 'Ухаалаг утас:"iPhone 15" 256GB']) assert.equal(title(one).screen, undefined, one);
});

test("a memory kit has no storage", () => {
  assert.deepEqual(title("Kingston Fury DDR5 64GB kit"), {});
  assert.deepEqual(title("Corsair Vengeance RAM DDR5 64GB (2x32GB) 6000MHz"), {});
  assert.deepEqual(memory(title("Lenovo laptop 8GB DDR4 256GB SSD")), ["8 GB", "256 GB"]);
  assert.deepEqual(memory(title("Lenovo laptop 8GB, DDR4 256GB SSD")), ["8 GB", "256 GB"]);
});

test("an unknown region is not cut from the chip", () => {
  assert.equal(chipName("Snapdragon 8 Gen 3 (4 nm) - USA/Canada/China\nExynos 2400 (4 nm) - International"), "Snapdragon 8 Gen 3 (USA/CANADA/CHINA) / Exynos 2400 (INTERNATIONAL)");
  for (const other of ["USA/Brazil", "USA / Brazil"]) assert.equal(chipName(`Snapdragon 8 Gen 3 (4 nm) - ${other}\nExynos 2400 (4 nm) - International`), null, other);
});

test("parts and stands get no specs", () => {
  for (const one of ["Battery MacBook Air 13 M1 2020", "MacBook Air 13 M1 батарей", "MacBook Pro 14 M3 суурь", "Laptop cooling pad 17 inch RGB", "Laptop cooler 17 inch", "iPad Air 11 M2 дэлгэц солих"]) assert.deepEqual(title(one), {}, one);
});

test("description: system requirements are another product's needs", () => {
  const needs = "Processor: Intel Core i5\nRAM: 4GB\nStorage: 128GB\nDisplay: 13 inch";
  for (const head of ["System requirements:", "Minimum requirements", "Системийн шаардлага:"]) assert.deepEqual(text(`${head}\n${needs}`, "Canon printer"), {}, head);
  assert.deepEqual(shop({ ram: "8GB" }, "Something"), values(readSpecs({ title: "Something", fields: { ram: "8GB" }, description: `System requirements\n${needs}` })));
});

test("rare texts give the full value or nothing", () => {
  assert.deepEqual(shop({ display: "14-16 inch" }), {});
  assert.equal(chipName("Snapdragon 8 Elite (Gen 5)"), "Snapdragon 8 Elite Gen 5");
  assert.equal(chipName("Quad-core ARM Cortex A9"), null);
});

test("memory: two drives or a multiplied size are never one value", () => {
  for (const one of [
    "Lenovo Legion 5 16GB 2x512GB SSD",
    "HP Omen 16 i7-13700HX 16GB 2x512GB SSD RTX 4060",
    "ASUS ROG i7-13650HX 32GB 2*512GB SSD",
    "MSI Katana i7 16GB 512GB*2 SSD",
    "HP Omen i9-14900HX 64GB 2x1TB SSD",
    "HP Omen 16 i7-13700HX 32GB 2 х 512GB SSD",
    "Lenovo Legion 5 i7-13700HX 16GB RAM 1TB+1TB SSD",
    "Lenovo Legion 5 i7-13700HX 16GB 1TB SSD x2",
    "Lenovo Legion 5 i7-13700HX 1TB SSD 16GB RAM 1TB HDD",
    "Lenovo V15 8GB Soldered DDR4-3200, 8GB SO-DIMM DDR4-3200, 512GB SSD",
    "Lenovo V15 i5-1235U 2x8GB 512GB SSD",
  ]) assert.deepEqual(memory(title(one)), NO_MEMORY, one);
  for (const one of ["2x1TB SSD", "1TB + 1TB SSD", "512GB + 512GB SSD", "1TB x 2", "2 × 512GB"]) assert.deepEqual(shop({ storage: one }), {}, one);
  for (const one of ["8GB (2 ширхэг)", "8GB 2ш", "2pcs 8GB", "8GB Soldered, 8GB SO-DIMM"]) assert.deepEqual(shop({ ram: one }), {}, one);
  assert.equal(text("Memory: 8GB Soldered DDR4-3200, 8GB SO-DIMM DDR4-3200\nStorage: 512GB SSD").ram, undefined);
  // The parts count up to the size beside them.
  assert.deepEqual(shop({ ram: "32GB DDR5 (2x16GB)" }), { ram: "32 GB" });
  assert.deepEqual(shop({ storage: "1TB SSD (2x512GB)" }), { storage: "1 TB" });
  assert.deepEqual(shop({ ram: "32GB (2x8GB)" }), {}, "the parts do not count up");
  assert.deepEqual(title("iPhone 15 128GB х 3 төлөлт"), { storage: "128 GB" }, "three payments");
});

test("memory: a memory card or cloud storage is not the product's memory", () => {
  for (const one of [
    "Samsung Galaxy Tab A9 64GB memory card 1TB",
    "Samsung Galaxy Tab A9 64GB, санах ойн карт 1TB",
    "Samsung Galaxy Tab A9 64GB (TF card 1TB)",
    "Samsung Galaxy Tab A9 64GB 1TB microSDXC",
    "Samsung Galaxy Tab A9 64GB + 1TB",
    "Lenovo Tab M10 32GB (512GB memory card)",
    "Samsung Galaxy Tab A9 8GB 128GB flash",
    "Samsung Galaxy Tab A9 + memory card 64GB",
    "Samsung Galaxy Tab A9 64GB cloud",
    "iPhone 15 200GB iCloud 2TB OneDrive",
  ]) assert.deepEqual(memory(title(one)), NO_MEMORY, one);
  for (const one of ["Санах ой: 64GB (1TB memory card)", "Санах ой: 64GB, санах ойн карт 1TB", "Memory: 64GB, microSDXC 1TB"]) assert.deepEqual(memory(text(one)), NO_MEMORY, one);
  for (const one of ["64GB (1TB memory card)", "64GB, zzz 1TB"]) assert.deepEqual(shop({ storage: one }), {}, one);
  assert.deepEqual(memory(title("Samsung Galaxy Tab A9 4GB RAM 64GB ROM 1TB microSD")), NO_MEMORY);
  // An unknown word beside the sizes does not matter.
  assert.deepEqual(memory(title("Samsung Galaxy Tab A9 8GB zzz 128GB")), ["8 GB", "128 GB"]);
  assert.deepEqual(memory(title("Samsung Galaxy S25 12GB 256GB Navy")), ["12 GB", "256 GB"]);
  assert.deepEqual(memory(title("Lenovo ThinkPad P16 i9-13980HX 64GB 1TB")), ["64 GB", "1 TB"]);
  assert.deepEqual(memory(title("iPhone 15 Pro-Max 256GB")), [undefined, "256 GB"]);
});

test("memory: DDR before a size that is too big for it says nothing", () => {
  for (const one of ["Laptop i5 DDR4 128GB", "Laptop Celeron DDR4 64GB", "Lenovo 8 DDR4 128GB"]) assert.equal(title(one).ram, undefined, one);
  assert.deepEqual(memory(title("Lenovo RAM: 8 DDR4 128GB")), ["8 GB", "128 GB"]);
  assert.deepEqual(memory(title("Lenovo 8GB RAM DDR4 128GB")), ["8 GB", "128 GB"]);
  assert.deepEqual(memory(title("Laptop i5 DDR4 8GB SSD 256GB")), ["8 GB", "256 GB"]);
});

test("memory: a small size after a graphics card is not sure", () => {
  for (const one of ["HP Omen RTX 4070: 8GB 1TB", "HP Omen RTX 4070 | 8GB | 1TB", "ASUS RTX 4070 график карт 8GB 1TB SSD", "ASUS видео карт 8GB 1TB SSD", "Nvidia 4050 6GB 512GB SSD", "Dell Nvidia T600 4GB, 512GB SSD", "Lenovo VGA 4GB 512GB SSD", "RTX 4050 Laptop Graphics Card with 6GB 512GB"]) assert.equal(title(one).ram, undefined, one);
  assert.equal(title("HP Omen RTX 4070: 16GB RAM 1TB").ram, undefined);
});

test("memory: impossible sizes in a shop field give no value", () => {
  for (const one of ["512GB", "1TB", "256GB"]) assert.deepEqual(shop({ ram: one }), {}, one);
  assert.deepEqual(shop({ ram: "256GB", storage: "8GB" }), {}, "swapped fields");
});

test("chip: an old or 12-inch MacBook has no Apple M chip", () => {
  for (const one of ["Apple MacBook 12 2017 m3 8GB/256GB", "Macbook 12 m3 1.2GHz 8GB 256GB", "MacBook 12 m5 512GB", "MacBook 2016 m3 256GB", "MacBook 12-inch m3"]) assert.equal(title(one).chip, undefined, one);
  assert.equal(shop({ processor: "m3 1.2GHz" }, "MacBook 12 2017").chip, undefined);
  assert.equal(title("MacBook Air 13 2020 M1 8GB 256GB").chip, "M1");
});

test("an incomplete region list is no region", () => {
  for (const one of ["USA, China", "USA & China", "USA and Korea", "USA China", "USA,KR"]) assert.equal(chipName(`Snapdragon 8 Gen 1 (4 nm) - ${one} / Exynos 2200 (4 nm) - Europe`), null, one);
  assert.equal(chipName("Snapdragon 8 Gen 1 (USA,KR) / Exynos 2200 (Europe)"), null);
});

test("a range of sizes is not one screen", () => {
  for (const one of ["14 - 16 inch", "7-8 inch", "14.2-16.2 inch", "14 – 16 инч"]) assert.deepEqual(shop({ display: one }), {}, one);
  assert.equal(title("MacBook 14.2-16.2 inch").screen, undefined);
  assert.equal(title("iPhone 15 - 6.1 inch").screen, '6.1"');
  assert.equal(title('HP laptop 15-15.6" i5').screen, '15.6"');
  assert.equal(title("Lenovo IdeaPad Slim 3 - 15.6 inch").screen, '15.6"');
});

test("a part for a device gets no specs, a used device with its battery state does", () => {
  for (const one of ["MacBook Air 13 M1 дэлгэц", "MacBook Air 13 M1 LCD", "MacBook Pro 14 M3 motherboard 16GB", "Notebook fan 15.6 inch"]) assert.deepEqual(title(one), {}, one);
  assert.equal(title("Lenovo laptop i5 15.6 инч дэлгэц").screen, '15.6"');
  assert.deepEqual(title("iPhone 13 128GB battery 89%"), { storage: "128 GB" });
  assert.deepEqual(title("iPhone 12 батарей 85% 128GB"), { storage: "128 GB" });
});

test("memory: wordings found by attacking the rule", () => {
  const cases = {
    "Lenovo ThinkPad E15 i7 up to 32GB RAM 512GB SSD": NO_MEMORY,
    "Laptop i7 RAM 8GB + 8GB SSD 512GB": NO_MEMORY,
    "Laptop i7 RAM 8GB + 16GB SSD 512GB": NO_MEMORY,
    "Laptop i7 16GB SSD 512GB": ["16 GB", "512 GB"],
    "Laptop i7 RAM16GB/SSD512GB": ["16 GB", "512 GB"],
    "Laptop i7 32GB DDR5 RAM 1TB Gen4 SSD": ["32 GB", "1 TB"],
    "MacBook Pro 14 M4 Max 128GB": NO_MEMORY,
    "MacBook Pro M1 16/512GB": [undefined, "512 GB"],
    "Samsung Galaxy Tab A9 microSD V30 128GB": NO_MEMORY,
    "Samsung Galaxy A55, USB 3.2 128GB": NO_MEMORY,
    "iPhone 15 + Samsung T7 1TB": NO_MEMORY,
    "Blackview Tab 8 16GB (8GB+8GB) 256GB": NO_MEMORY,
    "iPad Air 11 M3 Wi-Fi + Cellular 128GB": [undefined, "128 GB"],
  };
  for (const [one, expected] of Object.entries(cases)) assert.deepEqual(memory(title(one)), expected, one);
  assert.deepEqual(shop({ storage: "1TB SSD (сонголтоор)" }), {});
  assert.deepEqual(text("SSD: 512GB\nHDD: 1TB"), {}, "two drives");
  assert.deepEqual(shop({ display: "6.1 - 6.7 inch" }), {});
});

/** What the product really has: [text, RAM, storage] in GB, "" when the text does not say it for sure. Each text must give this or nothing. */
const RIGHT_OR_NOTHING = {
  title: [
    ["Samsung Galaxy Tab A7 Lite 32GB, 1TB microSD", "", 32], ["iPad Pro 11 2018 64GB/256GB/512GB/1TB", "", ""], ["Samsung Galaxy A06 + 128GB microSD", "", ""],
    ["Lenovo ThinkPad E14, Intel Core i5-1235U, 14 inch, 8GB Soldered DDR4-3200 + 8GB SO-DIMM DDR4-3200, 512GB SSD", 16, 512],
    ["Lenovo IdeaPad 3, 4GB Soldered + 4GB SO-DIMM DDR4, 256GB SSD", 8, 256], ["MacBook Pro 16 2019 i9 1TB Radeon Pro 5500M 4GB", "", 1024],
    ["ASUS TUF A16 Ryzen 7 RX 7600S 8GB 512GB SSD", "", 512], ["RTX 4070 Ti Super 16GB 1TB SSD", "", 1024], ["Arc A370M 4GB 1TB SSD", "", 1024], ["Kingston Fury DDR5 64GB kit", 64, ""],
    ["Corsair Vengeance RAM DDR5 64GB (2x32GB) 6000MHz", 64, ""], ["MacBook Air 16/512 M3", 16, 512], ["Lenovo Legion 5 16GB 2x512GB SSD", 16, 1024],
    ["HP Omen 16 i7-13700HX 16GB 2x512GB SSD RTX 4060", 16, 1024], ["ASUS ROG i7-13650HX 32GB 2*512GB SSD", 32, 1024], ["MSI Katana i7 16GB 512GB*2 SSD", 16, 1024],
    ["HP Omen i9-14900HX 64GB 2x1TB SSD", 64, 2048], ["HP Omen 16 i7-13700HX 32GB 2*512GB SSD", 32, 1024], ["Lenovo Legion 5 i7-13700HX 16GB RAM 1TB+1TB SSD", 16, 2048],
    ["Lenovo Legion 5 i7-13700HX 16GB 1TB SSD x2", 16, 2048], ["Samsung Galaxy S25 8GB+256GB Navy 8GB+256GB", 8, 256], ["Samsung Galaxy Tab A9 64GB memory card 1TB", "", 64],
    ["Samsung Galaxy Tab A9 64GB, санах ойн карт 1TB", "", 64], ["Samsung Galaxy Tab A9 64GB (TF card 1TB)", "", 64], ["Samsung Galaxy Tab A9 64GB 1TB microSDXC", "", 64],
    ["Lenovo Tab M10 32GB (512GB memory card)", "", 32], ["Laptop i5 DDR4 128GB", "", 128], ["Laptop Celeron DDR4 64GB", "", 64], ["Lenovo 8 DDR4 128GB", 8, 128],
    ["Lenovo RAM: 8 DDR4 128GB", 8, 128], ["HP Omen RTX 4070: 8GB 1TB", "", 1024], ["HP Omen RTX 4070 | 8GB | 1TB", "", 1024], ["ASUS RTX 4070 график карт 8GB 1TB SSD", "", 1024],
    ["Nvidia 4050 6GB 512GB SSD", "", 512], ["Dell Nvidia T600 4GB, 512GB SSD", "", 512], ["Lenovo VGA 4GB 512GB SSD", "", 512], ["RTX 4050 Laptop Graphics Card with 6GB 512GB", "", 512],
    ["Lenovo V15 8GB Soldered DDR4-3200, 8GB SO-DIMM DDR4-3200, 512GB SSD", 16, 512], ["MacBook Pro 14 M3 motherboard 16GB", "", ""], ["iPhone 13 128GB battery 89%", "", 128],
    ["iPhone 12 батарей 85% 128GB", "", 128], ["Lenovo 8GB RAM DDR4 128GB", 8, 128], ["Asus E410 4GB RAM DDR4 64GB", 4, 64], ["Ryzen 5 7535HS Radeon 660M 16GB 512GB SSD", 16, 512],
    ["Intel Arc 140V 32GB 1TB", 32, 1024], ["iPhone 15 Pro-Max 256GB", "", 256], ["iPhone 15 128GB х 3 төлөлт", "", 128], ["Galaxy Tab A9 4GB 128GB microSD support", 4, 128],
    ["Samsung Galaxy A06 64GB RAM 4GB Dual SIM", 4, 64], ["Samsung Galaxy A15 128GB RAM 4GB Dual SIM", 4, 128], ["Redmi 13C 128GB RAM 6GB Global", 6, 128],
    ["Samsung Galaxy Tab A9 128GB RAM 8GB Android 14", 8, 128], ["HP 14 Celeron 64GB RAM 4GB Windows 11", 4, 64], ["HP Victus RTX3050 6GB RAM 16GB Gaming", 16, ""],
    ["Lenovo ThinkPad i7-13700H 32GB SSD 512GB Windows 11", 32, 512], ["Samsung A15 128GB-RAM 4GB", 4, 128], ["HP i5 8GB RAM 512GB SSD + 1TB WD HDD", 8, ""],
    ["HP i5 8GB RAM 256GB SSD 1TB Seagate", 8, ""], ["HP i5 RAM 8GB + 16GB нэмсэн SSD 512GB", 24, 512], ["Samsung Galaxy A15 8 RAM 128GB", 8, 128], ["Samsung Galaxy A15 8ram 128gb", 8, 128],
    ["iPhone 13 4 RAM 128GB", 4, 128], ["Redmi 8 рам 128гб", 8, 128], ["Samsung A06 4 ram 64gb", 4, 64], ["HP i5 16 RAM 64GB", 16, 64],
    ["Lenovo Tab P12 2000x1200 16GB (8GB+8GB) 256GB", 8, 256], ["Xiaomi Pad 1280x800 16GB RAM (8GB+8GB) 256GB", 8, 256], ["HP Pavilion i5 GTX 1050 4GB DDR5 1TB", "", 1024],
    ["Asus MX150 2GB DDR5 512GB SSD", "", 512], ["MacBook Pro 16 M3Max 128GB", 128, ""], ["MacBook Pro 16 M3 Max 128GB", 128, ""],
    ["MacBook Pro 14 M2 Pro 12-core CPU 19-core GPU 16GB 1TB", 16, 1024], ["MacBook Pro 14 M3 Pro chip with 12-core CPU 18GB 1TB", 18, 1024],
    ["Apple iPad Air WF CL 256GB SKY BLUE-ITP MYH62ZP/A", "", 256], ["HP 15 i5 16GB 512GB SSD 2x USB-C", 16, 512], ["iPhone 15 Pro 256GB 5x zoom", "", 256],
    ["Lenovo laptop 16GB 1TB NVMe x4", 16, 1024], ["Redmi 13C 4/128GB RAM", 4, 128], ["iPhone 13 128GB зай 89%", "", 128], ["Самсунг Galaxy A15 санах ой 128ГБ рам 6ГБ", 6, 128],
    ["Samsung Galaxy A15 дотоод санах ой 128 гб, шуурхай санах ой 6 гб", 6, 128], ["Redmi Note 13 8+8GB/256GB", 8, 256], ["Poco X6 Pro 12GB+4GB 256GB", 12, 256],
    ["Tecno Spark 20 16GB(8+8) 256GB", 8, 256], ["Infinix Note 30 8+8 RAM 256GB", 8, 256], ["Honor X8b 8GB RAM + 8GB virtual, 512GB", 8, 512],
    ["Samsung Galaxy Tab A9 4/64 ГБ шинэ лацтай", 4, 64], ["iPad 10 64 / 256GB", "", ""], ["iPad mini 6 64гб, 256гб", "", ""], ["iPhone 13 128GB эсвэл 256GB", "", ""],
    ["iPhone 16+ 128GB", "", 128], ["iPhone 12/64GB", "", 64], ["iPhone 16/128GB", "", 128], ["iPhone 16 Plus 128GB 12 сар", "", 128], ["iPhone 15 128GB/12 сар", "", 128],
    ["iPhone 15 128GB 20GB дата багц", "", 128], ["iPhone 15 Pro Max 256GB, 512GB SanDisk flash", "", 256], ["iPhone 7 32GB 256GB", "", ""], ["iPad Pro 64GB 1TB", "", ""],
    ["iPad 2018 32GB 256GB", "", ""], ["Dell Inspiron 15 i5 8GB RAM 1TB HDD + 128GB SSD", 8, ""], ["Dell i7 16GB, 256GB SSD, 2TB HDD", 16, ""],
    ["Acer Nitro i5 16GB SSD 512GB HDD 1TB", "", ""], ["HP i5 64GB eMMC 1TB HDD", "", ""], ["HP 14 N4020 4GB 64GB eMMC", 4, 64], ["HP i7 16GB Optane 1TB", "", 1024],
    ["Asus ROG 2 SSD 512GB 16GB", 16, 1024], ["Asus ROG 32GB хос 1TB SSD", 32, 2048], ["Asus ROG 32GB RAID 0 1TB SSD", 32, 1024], ["MSI 16GB 2*512 SSD", 16, 1024],
    ["MSI 16GB (2x8) 512GB SSD", 16, 512], ["MSI 32GB (16GB + 16GB) DDR5 1TB SSD", 32, 1024], ["Lenovo Legion RTX 4060 8GB 16GB 512GB", 16, 512],
    ["Lenovo Legion RTX 5090 32GB 1TB", "", 1024], ["Lenovo Legion 512GB SSD 6GB RTX 4050", "", 512], ["Dell i7 4GB GDDR6 1TB", "", 1024], ["HP i5 2GB видео карттай 1TB", "", 1024],
    ["HP i5 8GB RAM 512GB SSD MX450", 8, 512], ["Lenovo i5 8GB, 32GB болгож болно, 512GB", 8, 512], ["Lenovo i5 8GB RAM (дээд тал нь 32GB) 512GB", 8, 512],
    ["Lenovo i5 16GB 512GB/1TB", 16, ""], ["Lenovo 512GB RAM, 8GB SSD", "", ""], ["Lenovo V15 i5 512 SSD 1TB HDD 8GB", 8, ""], ["Lenovo V15 16 RAM 512 SSD", 16, 512],
    ["Lenovo V15 Ryzen 3 DDR4 256GB SSD", "", 256], ["Lenovo Tab M10 Gen 3/64GB", "", 64], ["Samsung F956 Z Fold 6/256GB", "", 256], ["Samsung S25 Android 12/256GB", "", 256],
    ["Tab S8+128GB", "", 128], ["Tab S8+ 128GB 8GB", 8, 128], ["Mac Studio M2 Ultra 64GB 1TB", 64, 1024], ["MacBook Pro M4 Max 36GB 1TB Space Black", 36, 1024],
    ["MacBook Air M2 8GB 256GB Midnight глобал", 8, 256], ["Samsung 990 Pro SSD 1TB", "", 1024], ["iPhone 15 + AirPods + 1TB T7", "", ""], ["iPhone 15 128GB + AirPods", "", 128],
    ["iPhone 15 1.5TB", "", ""], ["Samsung 1,024GB S24", "", 1024], ["Galaxy S24 8G 256G", 8, 256], ["Samsung S24 8 гигабайт 256 гигабайт", 8, 256],
    ["Lenovo i5 8GB RAM 16 inch 512GB", 8, 512], ["Asus Vivobook i5 8GB 512GB Obsidian", 8, 512], ["Oppo Reno 11 12GB 256GB Wave Green global rom", 12, 256],
    ["Vivo Y27 6GB 128GB Burgundy Black", 6, 128], ["Galaxy Watch 6 2GB 16GB", 2, 16], ["Samsung Galaxy A15 6GB RAM 128 ROM", 6, 128], ["8/256GB Redmi Note 13", 8, 256],
    ["Lenovo i5 2 ширхэг 8GB RAM 512GB", 16, 512], ["Blackview 24GB (12+12GB) 512GB", 12, 512], ["iPhone 15 128-256GB", "", ""], ["iPhone 15 128, 256GB", "", ""],
    ["Samsung SSD 1-2TB", "", ""], ["Lenovo i5 8GB RAM 512 SSD 1TB", 8, ""], ["Galaxy A15 4/128, 8/256", "", ""], ["Laptop i5 8GB/SSD 128GB/HDD 1TB", 8, ""],
  ],
  /** [key, text, RAM, storage] */
  field: [
    ["storage", "64GB (1TB microSD)", "", 64], ["storage", "64GB (1TB expandable)", "", 64], ["storage", "64GB, 1TB-аар өргөтгөх боломжтой", "", 64], ["ram", "8GB (max 64GB)", 8, ""],
    ["ram", "4GB (Max 32GB)", 4, ""], ["ram", "8GB + 8GB", 16, ""], ["ram", "8GB*2", 16, ""], ["ram", "2*8GB DDR4", 16, ""], ["ram", "8GB х 2", 16, ""], ["ram", "2x8GB", 16, ""],
    ["ram", "24GB (1x16GB + 1x8GB)", 24, ""], ["storage", "2x1TB SSD", "", 2048], ["storage", "1TB + 1TB SSD", "", 2048], ["storage", "512GB + 512GB SSD", "", 1024],
    ["ram", "8GB (2 ширхэг)", 16, ""], ["ram", "8GB 2ш", 16, ""], ["ram", "2pcs 8GB", 16, ""], ["ram", "512GB", "", ""], ["ram", "1TB", "", ""], ["storage", "16GB/512GB", 16, 512],
    ["storage", "128GB/256GB сонголттой", "", ""], ["storage", "128GB/256GB хувилбартай", "", ""], ["storage", "128GB/256GB options", "", ""], ["storage", "128GB/256GB available", "", ""],
    ["storage", "128GB/256GB (сонгох)", "", ""], ["storage", "128GB; 256GB", "", ""], ["storage", "128GB; 256GB; 512GB", "", ""], ["storage", "512GB SSD + 1TB 7200rpm HDD", "", ""],
    ["storage", "256GB SSD + 1TB WD", "", ""], ["ram", "8GB/12GB сонголттой", "", ""], ["ram", "8GB; 12GB", "", ""], ["ram", "8GB soldered + 16GB module", 24, ""],
    ["ram", "16GB (1x16GB)", 16, ""], ["ram", "8GB dual channel", 8, ""], ["storage", "64GB (1TB memory card)", "", 64], ["ram", "8GB (up to 16GB)", 8, ""],
    ["ram", "8GB (16GB болгосон)", "", ""], ["ram", "8GB→16GB", "", ""], ["storage", "1TB хүртэл", "", ""], ["storage", "512GB SSD, 1TB HDD", "", ""], ["storage", "2 x 512GB", "", 1024],
    ["storage", "512GB (сонголтоор 1TB)", "", ""], ["storage", "8GB RAM", "", ""], ["ram", "256GB SSD", "", ""], ["ram", "RTX 4060 8GB", "", ""], ["ram", "16GB DDR5 + 8GB RTX 4060", 16, ""],
    ["storage", "128GB-аас эхэлнэ", "", ""], ["memory_internal", "128GB 4GB RAM, 256GB 8GB RAM", "", ""], ["memory_internal", "64GB/128GB", "", ""],
    ["internal_storage", "256GB 8GB RAM", 8, 256], ["storage", "128 / 256 GB", "", ""], ["ram", "6 / 8 GB", "", ""], ["ram", "8 ГБ", 8, ""], ["storage", "512 гб SSD", "", 512],
    ["ram", "8GB + 8GB өргөтгөл", 8, ""], ["ram", "16GB (8GB+8GB)", 8, ""], ["ram", "32GB", "", ""], ["ssd", "2x512", "", 1024], ["hard", "1TB HDD + 256GB SSD", "", ""],
    ["storage", "100GB", "", ""], ["ram", "8GB, 2 слот", 8, ""],
  ],
  description: [
    ["Capacity: 64GB, 256GB, 512GB, 1TB", "", ""], ["Санах ой: 64GB (1TB memory card)", "", 64], ["Санах ой: 64GB, санах ойн карт 1TB", "", 64], ["Memory: 64GB, microSDXC 1TB", "", 64],
    ["Memory: 128GB RAM 4GB Dual SIM", 4, 128], ["Storage: 128GB/256GB сонголттой", "", ""], ["RAM: 8GB (Soldered) + 16GB (slot)", 24, ""],
    ["RAM: 8GB Soldered DDR4-3200, 8GB SO-DIMM DDR4-3200", 16, ""], ["RAM: 8GB → 16GB", "", ""], ["RAM: 8GB + 8GB", 16, ""], ["Storage: 128GB\n256GB\n512GB", "", ""],
    ["Storage:\n- 128GB\n- 256GB", "", ""], ["SSD: 512GB\nHDD: 1TB", "", ""], ["Санах ой: 8GB, 16GB хүртэл\nБагтаамж: 512GB", 8, 512], ["RAM: 8GB\nRAM: 16GB", "", ""],
    ["Internal: 128GB 4GB RAM, 256GB 8GB RAM", "", ""], ["Memory: 8GB GDDR6\nStorage: 1TB", "", 1024], ["RAM - 8GB эсвэл 16GB", "", ""], ["Storage: microSD 1TB", "", ""],
  ],
};

test("memory: every unusual text of the reviews gives the right value or nothing", () => {
  const written = (gb) => (gb === "" ? "nothing" : gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`);
  const check = (specs, one, ram, storage) => {
    assert.ok([undefined, written(ram)].includes(specs.ram), `${one}: RAM ${specs.ram}`);
    assert.ok([undefined, written(storage)].includes(specs.storage), `${one}: storage ${specs.storage}`);
  };
  for (const [one, ...right] of RIGHT_OR_NOTHING.title) check(title(one), one, ...right);
  for (const [key, one, ...right] of RIGHT_OR_NOTHING.field) check(shop({ [key]: one }), one, ...right);
  for (const [one, ...right] of RIGHT_OR_NOTHING.description) check(text(one), one, ...right);
});

test("memory: the sure forms still give their values", () => {
  const cases = {
    "Samsung Galaxy A06 64GB RAM 4GB Dual SIM": ["4 GB", "64 GB"],
    "Samsung Galaxy A15 8 RAM 128GB": ["8 GB", "128 GB"],
    "Самсунг Galaxy A15 санах ой 128ГБ рам 6ГБ": ["6 GB", "128 GB"],
    "Lenovo V15 16 RAM 512 SSD": ["16 GB", "512 GB"],
    "Asus Vivobook i5 8GB 512GB Obsidian": ["8 GB", "512 GB"],
    "MSI 32GB (16GB + 16GB) DDR5 1TB SSD": ["32 GB", "1 TB"],
    "HP i5 8GB RAM 512GB SSD MX450": ["8 GB", "512 GB"],
    "Apple iPad Air WF CL 256GB SKY BLUE-ITP": [undefined, "256 GB"],
    "iPhone 16+ 128GB": [undefined, "128 GB"],
  };
  for (const [one, expected] of Object.entries(cases)) assert.deepEqual(memory(title(one)), expected, one);
});

test("memory: sizes that the title leaves open must be the shop's RAM and storage", () => {
  const fields = { ram: "16GB", storage: "512GB" };
  const both = ["16 GB", "512 GB"];
  assert.deepEqual(memory(shop(fields, "Lenovo LOQ 16GB DDR5, 512GB SSD, RTX 5050 8GB")), both, "the 8GB is the card's");
  assert.deepEqual(memory(shop(fields, "Lenovo laptop 16GB")), both);
  for (const one of ["Lenovo laptop 8GB", "Lenovo laptop 16GB 512GB/1TB", "Lenovo LOQ RTX 5050 8GB/16GB 1TB", "Lenovo laptop 16GB 2x512GB SSD", "Lenovo laptop 16GB 16GB 512GB"]) assert.deepEqual(memory(shop(fields, one)), NO_MEMORY, one);
});

test("memory: swapped shop fields give no value", () => {
  for (const one of [["128GB", "8GB"], ["64GB", "4GB"], ["64GB", "32GB"]]) assert.deepEqual(shop({ ram: one[0], storage: one[1] }, "Dell laptop"), {}, one.join());
});

test("memory: the GPU cores of an M chip are not a graphics card with its own memory", () => {
  const cases = {
    'Apple MacBook Air 13.6" M4-chip, 10-core CPU, 8-core GPU, 16GB RAM, 256GB SSD Starlight /MW0Y3/': ["16 GB", "256 GB"],
    "Apple MacBook Air, 13 inch, M5 chip, 10C CPU, 8C GPU, 16GB, 512GB SSD - Starlight": ["16 GB", "512 GB"],
    "Apple MacBook Air, 15 inch, M5 chip, 10C CPU, 10C GPU, 16GB, 1TB SSD - Sky Blue": ["16 GB", "1 TB"],
    "MacBook Air M1 8-core GPU 8GB 256GB": ["8 GB", "256 GB"],
    "MacBook Pro 14 M4 Max 14-core CPU 32 core GPU 36GB 1TB": ["36 GB", "1 TB"],
  };
  for (const [one, expected] of Object.entries(cases)) assert.deepEqual(memory(title(one)), expected, one);
});

test("memory: on any other machine the size after a GPU can be the card's", () => {
  for (const one of [
    "Lenovo laptop 8-core GPU 8GB 512GB SSD",
    "ASUS ROG Ryzen 7 8-core GPU 8GB 1TB SSD",
    "HP Omen 10C CPU, 8C GPU, 8GB, 512GB SSD",
    "MacBook Pro 16 2019 i9 8-core GPU 8GB 1TB",
    "MacBook Pro 16 2019 8-core GPU 8GB 1TB M2 SSD",
    "MacBook Pro 16 2019 8-core GPU 8GB 1TB M2",
    "Lenovo 8-core GPU 8GB 512GB, MacBook Air M1 style",
    "MacBook Air M1 8-core GPU, RTX 4060 8GB 512GB",
    "MacBook Pro M1 GPU 8GB 512GB",
  ]) assert.deepEqual(memory(title(one)), NO_MEMORY, one);
  assert.deepEqual(memory(title("MacBook Air M1 8-core GPU 8GB")), NO_MEMORY, "one small size says nothing");
});

test("memory: a MacBook title can start with a word for new or for a laptop", () => {
  for (const one of ["New MacBook Air M1 8-core GPU 8GB 256GB", "Шинэ MacBook Air M2 8-core GPU 8GB 256GB", "Ноутбук Apple MacBook Air M2 8-core GPU 8GB 256GB"]) assert.deepEqual(memory(title(one)), ["8 GB", "256 GB"], one);
});
