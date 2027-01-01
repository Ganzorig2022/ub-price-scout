# Spec 1 - Product Compare for UB Price Scout

## Fields
- **Goal:** search any product, tick 2-4 results or add one by name, see them side by side on a phone (price range, shops, specs), and share the result as a link. For any product, not only iPads.
- **Done-condition:** on the live site, on the user's phone: search "iPad Air", tick 2, add a third by name, see all 3 side by side, open the saved link on another device.
- **Decided:** specs come from the title and from data already inside the shop's search answer, plus saved lists (iPads first, then iPhone + Galaxy S, then MacBook) · a saved list wins; with no list, show every shop's value with the shop's name · a missing spec shows "Заагаагүй" (not stated), never a guess · used prices are dated snapshots with no seller names, phone numbers or ad links · no paid services · tracker: this file.
- **Must not change:** old `?report=` links, the normal report screen, the limit of 20 scans an hour per visitor, Facebook post text is never saved. Planned exception: accessories leave the price range.
- **Platform rules:** free Cloudflare Workers + D1 · no new requests to shops · a shop that changes or blocks its data gives "not stated", not an error · compare links are saved in the existing `scans` table, no migration · the GitHub repo is PUBLIC: nothing private in code, fixtures or spec files.

## Measured 2027-01-01 (three real searches, real products only)
| all four of screen, RAM, storage, chip | tablet 36 | laptop 35 | phone 24 |
|---|---|---|---|
| title only | 0 | 14 | 0 |
| title + search answer | 15 | 32 | 13 |
| also product pages (not built) | 18 | 32 | 13 |

Facts from the raw answers:
- Cody shops (`lib/sources/cody.ts`) hold `property` (object, string values) and `description` (HTML or text) in the same `_source`. Largest description total for 12 hits: 26 KB, so the 900 000 character cap in `fetchText` is safe.
- `property` keys differ per shop. Screen: `display`, `screen_size`, `Дэлгэц / Display`, `Дэлгэцний хэмжээ / Screen Size` (`size` is the body size, not the screen). RAM: `ram`, `Санах ойшил`. Storage: `storage`, `internal_storage`, `memory_internal`, `HARD`, `SSD`, `SSD M.2`, `hardssd`, `storege`, `Багтаамж / Storage`. Chip: `chipset`, `processor_model`, `processor`, `CPU Model`, `Процессор / CPU`, `Цөм / CPU`; `cpu` is often only a core count ("8-core"), which is not a chip. Keys can have trailing spaces or tabs.
- Traps seen: "S25+ 256GB" is not 25 GB of RAM, "S26 /256GB/" is not 26 GB · a PC Mall laptop text says "512GB" and later "1TB хүртэл" (optional upgrade) · `memory_internal` "128GB 8GB RAM" holds both · Galaxy S26 `chipset` names Snapdragon (US/CN) and Exynos (ROW): keep both · TurboTech gives iPad Air 5 RAM as 4GB on two ads and 8GB on one.

## T001 Price range without accessories and without "Plus" models
Two exact-match mistakes seen live: `iPad Air` counts "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3...)" (1,399,000₮) as exact, and `Samsung Galaxy S25` counts "Samsung Galaxy S25+ 256GB" as exact.
- A keyboard is an accessory when it is the thing sold ("Magic Keyboard, iPad Air", "keyboard for iPad"). A device sold with a keyboard ("iPad Pro M2 with Magic Keyboard", a laptop "Backlit Keyboard") stays. Also Mongolian "цүнх" (bag). Decided 2027-01-01 after two review rounds: an unsure title is shown as "near" and never dropped; a title with "цүнх" is always near, except "цүнхтэй", " + цүнх", "цүнх дагалдана" (the device with a bag).
- A `+` glued to a model token ("S25+", "Tab A9+") is the Plus variant, equal to "S25 Plus". The `+` in a memory pair ("12+128GB", "8GB+256GB") and in "Wi-Fi + Cellular" is not.
- Moves the unit-test script so that new tests in `tests/unit/` run without another edit of `package.json`.
- The accessory rule moves from `lib/sources/index.ts` to its own file `lib/accessories.ts`, so the saved list can use the same rule.

## T002 Read specs from title and search answer
- `RawCandidate` gets an optional raw part (`fields`, `description`); `Listing` gets `specs?: { screen, ram, storage, chip }`, each `{ value, from: "title" | "shop" }`. Raw text is never stored in a report.
- New `lib/specs.ts`. Inside one listing the title wins over the shop's data. Only labelled text in a description counts. No confident reading → the key is left out.
- Cody asks for `property` and `description`. Other adapters give title specs only.
- Test fixtures: small cuts of today's real answers, product data only.
- One written form per spec, made only in `lib/specs.ts`: screen `10.9"`, RAM and storage `8 GB` / `1 TB` (from "8GB", "8 GB", "8ГБ", "1024GB"), chip without the maker's extra words (`M3` from "Apple M3 chip", `Core i5-13420H`). A chip text with two regions keeps both. The function is exported, so the saved list and Compare use the same form.
- Real answers for fixtures: `outputs/spec-samples/` in the main checkout (git-ignored, product data only, 2027-01-01). Commit only small cuts.

### Memory rebuild (user's yes, 2027-01-01, after 3 blocked reviews)
The old reader understood many wordings; each fix opened new wrong values. The new one counts first: every size in the text must be explained by one allowed form, or the text gives no RAM and no storage.
- A size is a number with GB/TB (also ГБ/ТБ), a number right beside a RAM word ("8 RAM 128GB"), or a number of a unitless pair ("12/256", "12+128GB").
- Title, allowed forms: (1) one size → storage when it is big enough, else nothing; (2) two different sizes that fit as RAM and storage → the small one is RAM, the big one storage, decided by size and never by which side a label stands on; a label can only refuse ("64GB RAM 4GB" is fine, "512GB RAM, 8GB SSD" is nothing); (3) a total with its parts in brackets that add up, counted as one size.
- Three or more sizes, two equal sizes, a multiplied drive, an option or upgrade word, a memory card word, or a small size that can be graphics memory → no RAM and no storage. No partial answer from such a text.
- A shop field or a labelled line: exactly one size (or form 3) → that value, when it is possible for that label. Two sizes → only a RAM + storage pair where the key holds both (`memory_internal`). Anything else → nothing.
- An unknown word beside the sizes does not matter any more: the count decides.
- Screen, chip and the exported names stay as they are.

## T003 Saved iPad list
- Source: the poster `~/Desktop/ipad-comparison/all-ipads-2010-2026.jpg` (from Wikipedia "List of iPad models"). 36 generations; a generation with two sizes has two entries.
- Each entry: id, name, `screen` (real diagonal) and `marketed` (Apple's name size: 10.9 is sold as "11-inch", 12.9 Air as "13-inch"), chip, RAM (a range where the poster has one; narrowed by storage only with a source the worker opened), storage range.
- `matchModel(text)` returns one entry or null. Two possible entries → null. "iPad Air 10.9 256GB" alone → null (4th or 5th gen). Accessories → null through `lib/accessories.ts`.
- Second reading: a fresh agent that does not see the code reads the poster into its own JSON; the two are compared cell by cell. Every difference is settled on the picture. A test checks 36 generations and the two-size entries.
- The structure takes more groups later without changing its callers.

## T009 Saved phone list (iPhone, Galaxy S)
- Same structure and rules as T003. Range (brain's choice, user may change it): iPhone 12 and newer, Galaxy S21 and newer, models on sale by 2027-01-01.
- Each value from a public spec page the worker opened (Apple, Samsung or Wikipedia), with the source url and date in the data file. Second reading by a fresh agent, as in T003. Not found → the key is left out.
- A Galaxy S model with two chips by region keeps both, marked by region. "S25", "S25+", "S25 Ultra", "S25 FE" are separate entries.

## T010 Saved MacBook list
- Same structure and rules as T009. Range (brain's choice, user may change it): MacBooks with an Apple chip, 2020 and newer.
- RAM and storage differ per unit sold, so the list gives screen and chip, and RAM only as the possible range. A RAM value stated by the shop is shown, never replaced by the range. Same for iPads and phones with more than one RAM size.
- MacBook results were not measured on 2027-01-01: save one real "MacBook Air" search to `outputs/spec-samples/` first.

## T004 Compare logic (no server)
- Pure functions in `lib/compare.ts`: saved reports + picks in, one result out. Starts after T002 and T003 are merged.
- A pick is `{ reportId, url, price }`. All three are needed: two listings of one report can share a url (`lib/sources/index.ts` keys them by url and price). The price only finds the listing; the shown price comes from the saved report.
- One product = the ticked listing plus the other listings of that report that are the same product: same saved-list model and same storage, or (no list) same model words and no known spec that differs. Unsure → not merged. Two picks of the same product → an error.
- User, 2027-01-01, changes the bullet above: (1) different stated RAM = two products, when the saved model is sold with more than one RAM size (after `ramByStorage`). A model with one RAM size is not split by a shop's wrong RAM text. A listing that states no RAM is unsure when its peers have different RAM: it is merged with none of them. (2) A title that says Cellular, LTE, 5G or SIM is its own product, apart from the Wi-Fi one. An iPad title that says nothing counts as Wi-Fi.
- The range comes from the same search the user already made. No new search per product (user, 2027-01-01).
- Price range: same rule as the report (sold-out offers stay out). Everything sold out → no range, the last price is marked sold out.
- Each spec is one of `list`, `stated` (shops agree), `differs` (every value with its shops), `missing`. Result also holds the saved-list `modelId` and, when there is one, the used price.
- Used prices in `lib/used-prices/ipad.ts`: `{ modelId, low, high, checkedAt: "2027-01-01", note }` from the poster's last column, "asking prices, Unegui and Facebook, September 2026 to January 2027". Left out: "not checked", "no ad found", "ads give no price", and mini A20 Pro (new only). No ad links, sellers or phone numbers.
- An old report with no `specs` still works: title specs are read again.
- From T002 (662847a): lib/specs.ts exports `readSpecs`, `screenSize`, `memorySize`, `chipName` (null when unsure). Two regions read `Snapdragon 8 Elite Gen 5 (US/CN) / Exynos 2600 (ROW)`, one chip drops its region: `Exynos 2600` agrees with that pair. A partial chip name (`Core i5`) agrees with the fuller one (`Core i5-13420H`).
- From T003: the list has `screen` (10.9") and `marketed` (11"). Shops write the marketed size, so 11" and 10.9" of one model agree. `chips` is a list with an optional `region`. `ramByStorage` narrows the RAM range when the storage is known.
- From T009: `matchModel` sees only the title. Saved shop data has accessories titled only with the device's name, so T004 first runs `accessoryVerdictFor(query, title, url)` (`lib/accessories.ts`) and uses the list only on "no". Phones have no `marketed` (only `screen`); `ramByStorage` can miss a size, then the range is shown.

## T005 Save and open a compare link (API)
- `POST /api/compare` `{ picks }`, 2-4 picks. The server reads the saved reports itself; prices, shops, titles and links never come from the client.
- Saved as `{ kind: "compare", version: 1, ... }` in `scans.report`, `query` = the names joined. `GET /api/compare?id=` returns it. `GET /api/scan?id=` answers 404 for a compare row, `GET /api/compare?id=` answers 404 for a normal report.
- Own hourly budget (`compare`); the scan budget is not touched.
- Local database: README gets the two `wrangler d1 execute ub-price-scout --local --file drizzle/...` lines (the worker finds the form that works with this vite setup and runs it). Without the tables no report is saved locally, so no later smoke can run.

- From T004 (f80ec8a): `compareProducts(reports: ReadonlyMap<string, unknown>, picks)` in `lib/compare.ts` returns `{ ok: true, products }` or `{ ok: false, error: { code, picks } }`; codes `pick_count`, `report_missing`, `listing_missing`, `same_product`, `picks` = places from 0. The caller checks the shape of each pick and refuses a compare row as a report.
- Measure the CPU: an old report with no specs took 13-28 ms on the first call on a Mac, the free Workers plan gives about 10 ms per request. Say what a POST with 2 and 4 picks costs, for new and old reports.
- Patterns to follow: `app/api/scan/route.ts` (id, error texts, 503), `lib/rate-limit.ts` `consumeHourlyBudget(request, "compare", …)`, `lib/request-body.ts` for the body limit.

## T006 Compare page (phone first)
- `/compare?id=...`. At 390 px: product names stay on top while scrolling, each spec has its label above the values, two products fit, 3-4 scroll sideways. On a computer all four fit.
- Rows: price range, shops with price and link, screen, RAM, storage, chip, used price (only when there is a snapshot, with its date). Shows the date the prices were checked. Share button, print not needed.
- `differs` shows each value with its shop. `missing` shows "Заагаагүй". Same design system as the report (`app/components/styles.ts`, shadcn cards). Shop links only when https.

- From T004: `maybeAccessory: true` → show a warning on that product ("may be an accessory", in Mongolian). `used.note` says what the used price covers. `price.state` is `range` or `sold_out`. A `list` spec has `value` (and `marketed`) or a `range`.

## T007 Tick and add by name
- A checkbox on each listing row (exact and near), outside the link. A bar at the bottom shows the count and "Харьцуулах"; works from 2, stops at 4.
- "Нэрээр нэмэх" in the bar: runs a normal `/api/scan` (costs 1 of the 20 searches), shows its first results to tick, and keeps the earlier picks.
- A report that could not be saved has no id: its checkboxes are off, with the reason.

## T008 Deploy, docs, live smoke
- README section, then Claude builds and runs `wrangler deploy` on the user's Cloudflare account after the local smoke passed (user's yes, 2027-01-01), then the done-condition on the live site.

## T011 MacBooks in the price range and their memory
Two mistakes measured on a real "MacBook Air" search, 2027-01-01 (`outputs/spec-samples/macbook.json`):
- `lib/matching.ts:10` CATEGORY_TOKEN: "core" in "10-core CPU" and "зөөврийн" in "( Зөөврийн Компьютер )" make a MacBook "near", so 8 of 8 from one shop leave the price range. "Core i5" must still count, and a search "MacBook Air" must still not get a desktop or another laptop as exact.
- `lib/specs.ts` GRAPHICS: "8-core GPU" counts as a graphics card, so 13 of 38 titles lose RAM and storage. The reviewer tried `(?<!\dc\s|core\s)gpu` in a scratch copy: all 13 came back, 47 tests passed, no other sample changed.
