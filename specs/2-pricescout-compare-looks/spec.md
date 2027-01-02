# Spec 2 - compare page look for iPhone, Galaxy S and MacBook

No tracker. This file is the source. Builds on PR #20 (iPad drawings, colours, rows).

## The five fields
- **Goal:** on the compare page an iPhone, a Galaxy S phone and a MacBook from the saved lists look like the iPads do today: a drawing on top of the column, a colour for the family, and extra rows with facts.
- **Done-condition:** after one deploy the user opens 3 live links on their iPhone: phones only, MacBooks only, one mixed with an iPad. The old iPad link `/compare?id=9b2bbd3def93` looks the same as before.
- **Decided (user, 2027-01-01):**
  - Scale: one scale per compare. The biggest group in the compare sets it. A small drawing gets its size text under it.
  - Colours: same level, same colour, the 4 iPad colours again. Yellow = normal model, blue = Air, purple = Pro / Pro Max / Ultra / iPhone Duo, red = the small or cheaper one (mini, SE, e, FE, Neo). iPhone Plus and Galaxy S+ = yellow, Galaxy S25 Edge = blue.
  - iPads get one new fact, the weight. It shows only in a mixed compare. Camera, battery and cores of an iPad stay "Мэдээлэл алга".
  - Phone rows: released, screen type, resolution, port, unlock, newest iOS or Android with a badge, main camera, battery size (mAh), weight, water protection.
  - MacBook rows: released, screen type, resolution, ports, unlock, newest macOS with a badge, battery hours, weight, CPU and GPU cores, fan or no fan.
  - One deploy at the end. The four small problems left by PR #20 are one small task here.
- **Must not change:** what a compare of only iPads shows (drawing sizes, colours, rows, texts), except the explanation of "laminated" in T006 · the saved compare format, version 1, and the API · model ids · `lib/matching.ts` and the title readers · old `?report=` links · Facebook text is never saved.
- **Platform rules:** free Cloudflare Workers + D1, no new shop request, no migration, no paid service · the repo is PUBLIC · the page looks facts up by the saved `modelId`, so old links get the new look too · the title readers stay out of the page's JavaScript (`ipad-details.ts` does not import `ipad.ts`) · Tailwind writes `max-sm` rules after `max-[..]` rules, so two ranges for one property must never overlap · `npm test` rebuilds `dist`: never while a local server or smoke uses it.

## T001 - one shape for all devices, nothing visible changes
- `lib/spec-lists/details.ts` (new): `DeviceDetails` = `group` ("ipad" | "iphone" | "galaxy-s" | "macbook"), `family` ("base" | "air" | "pro" | "mini", the colour), `inches`, `body` (outer width and height in inches), `facts` (text by row key), `os` (system name, version, newest version), `checked` (the day this group was read). `deviceDetails(modelId)` asks each group.
- `ipad-details.ts` gives its models in that shape. The frame of 0.35 inch moves into `body`, so the iPad boxes stay as they are.
- `ViewProduct.ipad` becomes `ViewProduct.device`. `ipad-drawing.tsx` becomes `device-drawing.tsx`.
- Table: each group has an ordered list of its own rows. A row is shown when a product's group lists it. The order of today's iPad rows stays.
- Proof that nothing changed: the HTML of a compare with four iPads and of the saved live link, rendered before and after, is the same text. The "before" files are made from `origin/main` first and kept as a test fixture (made-up shops and prices, no real data; a Galaxy Tab as the product with no model). `data-slot="ipad-drawing"` and the `bg-ipad-*` classes keep their names.
- That test only guards. What proves the task: unit tests of `deviceDetails(id)` and of `ViewProduct.device`.

## T002 - phone and laptop drawings, one scale per compare
- Shapes: phone = rounded body from its real outer size; laptop = lid with the screen and a thin base line; tablet as today. Corners and frame get smaller with the drawing (a phone next to a 16-inch MacBook is about 22 px wide at 320 px).
- Scale: the biggest group present sets what fills a column: MacBook → the widest MacBook of the list (the 16-inch), iPad → the 13-inch as today, phones → the iPhone Duo, whose outer size is the OPEN one. All drawings of the compare use it.
- The size text goes under the drawing when it does not fit inside. Decide it from the share of the column, tested at the narrowest column (2 products at 320 px, about 119 px).
- Creates `iphone-details.ts`, `galaxy-s-details.ts`, `macbook-details.ts` and registers them in `details.ts`. Sample models: iphone-duo, iphone-16; galaxy-s26-ultra, galaxy-s24; the widest 16-inch MacBook Pro and one MacBook Air. T003-T005 then change only their own file.
- `compare-view.test.mjs` uses `iphone-16` as "has no details". Change it to an id that is in no list.

## T008 - rows per group, system row (built after T002)
- One ordered list of all rows. A row is shown when the group of some product in the compare has it. "Порт" is one row for all groups. The iPad rows keep today's order.
- A fact that is true for a whole group is a real answer, not "Мэдээлэл алга": Apple Pencil on phones and MacBooks "Дэмжихгүй", fan on phones and iPads "Сэнсгүй". A fact nobody saved stays "Мэдээлэл алга".
- System row: label "iOS хувилбар", "Android хувилбар", "macOS хувилбар", "iPadOS хувилбар" when all devices have one system; "Системийн хувилбар" when they differ, and then the badge says "iOS 27". Badge: green = gets the newest version, yellow = stopped one version back, grey = older.
- Grey text: Apple devices keep "Хуучирсан, шинэчлэлт авахгүй". A Galaxy can still get security updates, so its text is "14 дээр зогссон" with its own number.
- "Шалгасан" is the date of the product's own group.
- `compare-readings.mjs <group>` in this spec folder: compares the facts file with `<group>-reading-b.json`, prints cells compared and differences, exit 1 on a difference or a missing model.

## T003, T004, T005 - the facts
- One row per model of the saved list: T003 all 30 iPhones, T004 all 24 Galaxy S, T005 all 40 MacBooks. A test fails when a list model has no details, or details have no list model. Inches must agree with the list, and for MacBooks also the year and the CPU and GPU cores.
- Facts: the decided rows, plus the outer size (width and height; for a MacBook width and depth) for the drawing.
- Sources: maker's spec page or Wikipedia, opened on the day, named in the file comment. Apple gives no mAh, so iPhone batteries come from Wikipedia. No value from memory. Two sources differ → say it in the comment. Not found → left out, shown as "Мэдээлэл алга".
- A model sold in two versions (iPhone 17 Pro, 17 Pro Max, 18 Pro, 18 Pro Max: physical SIM and eSIM only have different batteries): take every value of the version with a physical SIM. Weight: the version without mmWave.
- The JSON form of a reading and the allowed texts are at the top of `compare-readings.mjs`. Not found = `null` on both sides; the report lists every `null` and the reason.
- The script takes its phone and MacBook ids from the facts file, so a model missing in BOTH files passes it. The unit test "every saved model has details" must catch that: show it failing with one model taken out.
- Newest system = the newest version the model gets, also when it has not arrived yet in Mongolia. Android: only main versions count.
- Second reading: another agent reads all cells again from the source without seeing the first ones (`specs/2-pricescout-compare-looks/<group>-reading-b.json`). `node specs/2-pricescout-compare-looks/compare-readings.mjs <group>` compares the two. Each difference is settled by opening the source.

## T009 - weight of 46 iPads
- A `weight` fact in `ipad-details.ts`, the Wi-Fi model, in grams, from Wikipedia "List of iPad models", read twice like T003. The unit test "one iPad in the shape of all devices" in `ipad-details.test.mjs` compares the whole facts object and must get the weight. The iPad group does not list the row, so a compare of only iPads does not show it ("same HTML" test).
- The phones and MacBooks write weight the same way (grams under 1 kg, else kg with two decimals), set in T008.

## T006 - four small problems from PR #20
1. `listing-row.tsx`: at 359 px the price loses its place. `max-[360px]:` in place of `max-[359px]:`, and the test.
2. Print: page 2 has no product names, and the share button prints. The visible names are a strip outside the table, so nothing repeats. First try: a print-only row with the names in `<thead>`, and the drawings out of `<thead>`, because a tall head may not repeat (not tested).
3. At 320 px the example text in the "Нэрээр нэмэх" box is cut.
4. "laminated": a small line under the value: "Шил ба дэлгэцийн хооронд зайгүй".
- This task changes the "same HTML" fixtures. Allowed: the "laminated" line, the print-only names, print classes, the place of the drawing row. The reviewer reads the fixture diff line by line.

## T007 - README, smoke, deploy
- README line for the new groups and the files to update when a new system version comes out.
- Browser smoke on the local build: phones only, MacBooks only, mixed with an iPad, the old iPad link (its saved answer from the live API is put into the local D1 `scans` table); 390, 320 and 1100 px; swipe with 3-4 products; print.
- Write down the live version id, build from main with the D1 id, `npx wrangler deploy`, read the version back, make the 3 links through the normal page, check them AND the old link 9b2bbd3def93 live, hand them to the user.

## T010 - a used shop offer does not set the new price range (user, 2027-01-02)
Decided by the user: both pages (search and compare) · when only used offers are on sale, the compare page shows their price with a mark.
Seen live: "MacBook Air M4" starts at 3,790,000 (TurboTech "... Midnight Used"), the lowest new one is 4,599,900. All 475 saved titles: TurboTech 12 with "Used", CityMall Computer 2 with "/USED/". No shop writes a Mongolian word for it.
- New file `lib/used-title.ts` with `saysUsed(title)`: the word "used" standing alone, any case, also "/USED/". Not "unused". No imports: the page JavaScript may hold it.
- `splitListings` in `lib/report.ts` returns `{ exact, used, near }`. The accessory (outlier) rule stays as it is today and runs first, on new and used offers together. Then the used ones leave `exact`.
- `summarize`: low, median, high and the verdict come from `exact` (new only). The used ones go into `near` (the block says "үнийн дүгнэлтэд ороогүй") with `match: "near"`. The saved report gets no new field.
- TRAP in `lib/compare.ts`: `demoted()` and `outliers()` read "not in `exact`" as "an accessory". A used offer is no outlier: both must count `exact` and `used` as kept. The groups of `sameProduct` stay as today: a used and a new offer of one model are one column.
- The saved compare stays version 1 with the same fields. `toProduct` keeps saving the range of all offers on sale, as today. `lib/compare-view.ts` makes the shown price from the saved offers, so old links are right too:
  - saved range, no used offer on sale → the saved price, nothing changes;
  - new offers on sale inside the saved range → lowest and highest of those;
  - only used ones on sale → the saved range with `used: true`;
  - sold out and the ticked title says used → `used: true` on the last price.
- Page texts: badge "Хуучин" on each used offer: the compare page's shop list, the search page's rows, and every other place that lists a shop offer with its price (`compare-add-panel.tsx`, `compare-bar.tsx`, `source-list.tsx`: check each one). Price row with `used: true`: badge "Хуучин" and the small line "Шинэ нь одоо зарагдаагүй байна". The note under names that start the same says "Хуучин <price>" too.
- "Хамгийн хямд" on the search page is never on a used offer of a new search.
- Not in this task: a saved search report made before this change keeps its numbers (it gets only the badge) · Mongolian words for used · the saved iPad snapshot in `lib/used-prices/`.
- Must not change: every page with no used offer, the "same HTML" fixtures, `lib/matching.ts`, model ids, the saved format.

## T011 - two texts after T010 (user, 2027-01-02: fix both)
1. `compare-table.tsx`: "Шинэ нь одоо зарагдаагүй байна" becomes "Энд зөвхөн хуучин санал байна", word for word. The first can be false, the second is always true. Tests and the badge stay.
2. Search page, when `report.exact` is empty and `report.near` holds a used offer that is on sale (`saysUsed(title)`, `stock` not "out_of_stock", `match` "near"):
   - the "Төстэй бараа" block is open from the start, the user can close it. Only for such a report; every other report opens closed as today. A new search must not keep the state of the last one.
   - the empty card: title "Шинэ бараа олдсонгүй, хуучин нь байна", text "Хуучин санал доорх «Төстэй бараа» хэсэгт байна. Үнийн дүгнэлтэд ороогүй."
   - a used accessory or another model can be in `near` too: count only used offers that the shop search called exact. `report.sources` keeps the first match (see the comment in `readReport`, lib/compare.ts), so look there.
- Must not change: reports with an exact offer, reports with no used offer, saved formats, the verdict card.

## Mongolian row names (new)
Үндсэн камер · Батарейн багтаамж · Батарейн ажиллах хугацаа · Жин · Усны хамгаалалт · CPU / GPU цөм · Хөргөлтийн сэнс
