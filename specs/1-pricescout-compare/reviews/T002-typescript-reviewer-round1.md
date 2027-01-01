# T002 Read specs - typescript-reviewer

Scope: `git diff origin/main...HEAD` in the worktree `t002-read-specs`, head 662847ae593b73f34dc2cd75baa73839190540f6 (one commit, 7 files).
Every case below was run with `readSpecs` at this head. The texts are mine unless a line says "real". No wrong value was found in the 189 real hits.

## Issue items
1. done - `lib/sources/types.ts:16-17,47-48`, `lib/sources/index.ts:30-34,53-59`, `lib/sources/cody.ts:48-56`. `toListings` builds the listing from named fields, raw never enters it.
2. partly - title wins and labelled text work. An optional upgrade still counts when it is not worded with one of the listed words (finding 1).
3. done - `lib/sources/cody.ts:37`. No other adapter sets `raw`.
4. done - `screenSize`, `memorySize`, `chipName` at `lib/specs.ts:333-350`. Two regions keep both; the region list can be cut (finding 8).
5. done - all named traps give no wrong value. Close relatives do (findings 1 and 4).
6. done - 28 products, 30 KB, product data only. No names, phones, mails or tokens found.

## HIGH

### 1. issue item 2 not done: an optional size is read as the real one, and a labelled size changes its role
`lib/specs.ts:187-201`, `:166-170`, `:102-103`

| input | result | right |
|---|---|---|
| `storage: "64GB (1TB microSD)"` | storage 1 TB, RAM 64 GB | storage 64 GB |
| `storage: "64GB (1TB expandable)"` | storage 1 TB, RAM 64 GB | storage 64 GB |
| `storage: "64GB, 1TB-аар өргөтгөх боломжтой"` | storage 1 TB, RAM 64 GB | storage 64 GB |
| `ram: "8GB (max 64GB)"` | RAM 8 GB, storage 64 GB | RAM 8 GB |
| `ram: "4GB (Max 32GB)"` | RAM 4 GB, storage 32 GB | RAM 4 GB |
| title `Samsung Galaxy Tab A7 Lite 32GB, 1TB microSD` | storage 1 TB, RAM 32 GB | storage 32 GB |
| title `iPad Pro 11 2018 64GB/256GB/512GB/1TB` | RAM 64 GB | no value |
| title `iPad Pro 11 2018 256GB Wi-Fi` + description `Capacity: 64GB, 256GB, 512GB, 1TB` | RAM 64 GB | no RAM |
| title `Samsung Galaxy A06 + 128GB microSD` | storage 128 GB | no value |

The wrong values reach the listing: `toListings` with the first row returns `storage 1 TB, ram 64 GB`, match exact.

Two causes:
- The role from the label is used only when there is exactly one loose size (`:188`). With two, a size under a storage label can become RAM and a size under a RAM label can become storage. The "RAM and storage pair" branch (`:166`) does not look at the role at all.
- `OPTION_BEFORE` / `OPTION_AFTER` is a forbidden-word list that decides about correctness. "microSD" and "expandable" after the size, "max" without a colon and "-аар өргөтгөх" are not in it.

Fix: under a storage label a size becomes RAM only with its own RAM word ("128GB 8GB RAM"), under a RAM label a size never becomes storage, and two unlabelled sizes under one label are a conflict. This is the allow-list, and it makes most of the option words unnecessary for shop data. For titles, treat a size followed by an unknown word that is not a colour or a unit as unsure, or at least add "microsd", "sd card", "expandable" and "max" without a colon on both sides.

### 2. Two RAM modules are read as one: half of the real RAM
`lib/specs.ts:99`, `:140-145`

- title `Lenovo ThinkPad E14, Intel Core i5-1235U, 14 inch, 8GB Soldered DDR4-3200 + 8GB SO-DIMM DDR4-3200, 512GB SSD` -> RAM 8 GB (right: 16 GB)
- title `Lenovo IdeaPad 3, 4GB Soldered + 4GB SO-DIMM DDR4, 256GB SSD` -> RAM 4 GB (right: 8 GB)
- `ram: "8GB + 8GB"`, `ram: "8GB*2"`, `ram: "2*8GB DDR4"`, and `8GB х 2` with a Cyrillic х -> RAM 8 GB (right: 16 GB)

The sizes go into a `Set`, so equal modules become one sure value. iTStore and Next write Lenovo's own long titles (real: "16GB Soldered DDR4-3200", "24GB (1x16GB + 1x8GB) DDR5"), and a PC Mall text has "(soldered + SO-DIMM)" (real), so this form is likely.

Fix: the same size twice in one text, joined by "+", or a multiplier (`*`, `x`, `х`) next to a size outside a total -> conflict, no RAM.

### 3. Intel Core m3 / m5 is read as Apple M3 / M5
`lib/specs.ts:262-278`

- title `MacBook 12 inch 2017 Core m3 8GB 256GB` -> chip M3
- title `Macbook Retina 12 inch (2016) m3-6Y30 256GB` -> chip M3
- `processor: "Intel Core m3-7Y30"`, `cpu: "Intel Core m3-8100Y"` -> chip M3
- `processor: "Intel Core M5-6Y57"` -> chip M5

Real products (MacBook 12 of 2015-2017, Surface Go 3 and Surface Pro). On a Compare page a 2017 Intel laptop gets the chip of a 2023 Mac.

Fix: no Apple chip when "core" or "intel" stands before the M, or a `-\d` model number follows it.

### 4. A core count before a number is read as an Intel chip
`lib/specs.ts:257-258`

- title `Kids tablet Quad Core 7 inch 2GB 32GB` -> chip Core 7
- title `Таблет Octa Core 7 inch 4GB 64GB` -> chip Core 7
- `cpu: "Octa-core 5 nm"` -> Core 5 · `processor: "Octa core 7 nm"` -> Core 7 · `cpu: "Quad Core 3 GHz"` -> Core 3

The guard `(?<!\d[\s-])` covers only "8-core", not "octa", "quad", "dual", "hexa", "deca".

Fix: an allow-list. The family "Core 3/5/7/9" only right after "intel", or with a model number ("Core 5 205H"). Also refuse a following inch, nm or GHz.

## MEDIUM

5. `lib/specs.ts:97` - graphics memory becomes RAM when the card name has a suffix the pattern does not know: `MacBook Pro 16 2019 i9 1TB Radeon Pro 5500M 4GB` -> RAM 4 GB · `ASUS TUF A16 Ryzen 7 RX 7600S 8GB 512GB SSD` -> RAM 8 GB · `RTX 4070 Ti Super 16GB 1TB SSD` -> RAM 16 GB · `Arc A370M 4GB 1TB SSD` -> RAM 4 GB. With the RAM also in the title the result is a conflict, so it needs a title without the RAM.
6. `lib/specs.ts:78` - a quoted name is unquoted only after a space or at the start: `Утас ("iPhone 15") 128GB` and `Ухаалаг утас:"iPhone 15" 256GB` -> screen 15". Accept any non-digit before the opening quote, and give no inch value when the number follows "iphone".
7. `lib/specs.ts:105,195` - a memory kit gets storage: `Kingston Fury DDR5 64GB kit` and `Corsair Vengeance RAM DDR5 64GB (2x32GB) 6000MHz` -> storage 64 GB. "ddr" before the size is not a RAM label.
8. `lib/specs.ts:287` - the region list is cut at a word it does not know: `Snapdragon 8 Gen 3 (4 nm) - USA/Canada/China` + `Exynos 2400 (4 nm) - International` -> `Snapdragon 8 Gen 3 (USA) / Exynos 2400 (INTERNATIONAL)`. China and Canada are lost. An unknown region after "/" must give no value or stay in the text.
9. `lib/specs.ts:355-359` - `NOT_A_DEVICE` is a forbidden-word list and parts get the specs of the device they fit: `Battery MacBook Air 13 M1 2020` -> 13", M1 · `MacBook Pro 14 M3 суурь` -> 14", M3 · `Laptop cooling pad 17 inch RGB` -> 17" · `iPad Air 11 M2 дэлгэц солих` -> 11", M2. An allow-list is safer here: a title gives screen or chip only when it also has a memory size, a model number of a processor, or shop data that agrees.
10. `lib/specs.ts:434-455` - a description of another product's needs counts: `System requirements: / Processor: Intel Core i5 / RAM: 4GB / Storage: 128GB / Display: 13 inch` on a printer gives all four specs.
11. Rare texts: `display: "14-16 inch"` -> 16" (`:58`) · `Snapdragon 8 Elite (Gen 5)` -> Snapdragon 8 Elite (`:244`) · `Quad-core ARM Cortex A9` -> A9 (`:224`, only "cortex-" with a dash is excluded).

## LOW
12. Values that could be read and are missing: `iPad Air 13, M2` (screen), `display: "15.6 FHD"`, `ram: "2x8GB"`, `MacBook Air 16/512 M3` (RAM), `RAM/ROM: 8GB/256GB`, `Dimensity 7300X`, `Snapdragon 888 5G (5 nm) - USA/China` with an Exynos.

## Structure
One file for one job is fine, and 522 lines is not the problem. The problem is the three forbidden-word lists that decide about correctness: option words (`:102-103`, finding 1), card suffixes (`:97`, finding 5) and not-a-device words (`:355`, finding 9). Each has a failing case above. The label rule in finding 1 is the cheapest change with the biggest effect: it makes shop data safe without knowing the words.

Outside this diff, not counted: `decodeURIComponent` in `lib/accessories.ts` throws "URI malformed" on a product address like `https://x/100%-new`, and one such candidate stops the whole `toListings`. It was there before this branch and is called before `readSpecs`. Cody addresses are encoded, so they are safe.

Verdict: BLOCK - 4 HIGH
Reviewed: .claude/worktrees/t002-read-specs @ 662847ae593b73f34dc2cd75baa73839190540f6

## Coverage
Checked: the full diff; lib/specs.ts, lib/accessories.ts, lib/sources/index.ts, lib/sources/cody.ts, types, tests and fixture keys; readSpecs over all 189 raw Cody hits of 6 shops, values compared by eye with property and the start of the description for more than 100 products; title reading over the saved titles of all shops in tablet, phone and laptop.json; 94 own titles, 48 own property objects, 13 own descriptions; 60000 random inputs: no throw, no malformed value, chipName reads its own form back; time: 189 real hits 5-16 ms, one hostile listing (100 KB in title, ten fields and description) 3.7 ms at most over 154 patterns (second, warm call), 48 hostile listings together 113 ms on this Mac; property missing, null, array or non-text through the unit test.
Not verified: CPU time on a real Cloudflare Worker (only measured on the Mac); the live shops (no request sent, the live iTStore search is from the brief); how often the texts of findings 1 to 11 occur in the shops (none of them gave a wrong value in the 189 saved hits); descriptions of PC Mall products beyond the first 650 characters were not read by eye; whether the Compare page and T004 handle these values (not built yet); PR merge state and CI (not asked, no PR named).
Issue: T002 - 6 items: 5 done, 1 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a | leaver-keeps-access → n/a | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → clean (same single Cody request, two more _source names) | assumptions about real input → finding 1, finding 2
Real input: one size per label in a shop's storage value · added "(1TB microSD)" after "64GB" · the listing became storage 1 TB and RAM 64 GB (finding 1)
Tests: run (22 pass, tests/unit/specs.test.mjs alone); test:unit, tsc and lint not run again, as asked

```qri-v1
[
{"severity":"HIGH","category":"matching-correctness","abstract":"Optional or extra memory sizes are read as real storage or RAM.","file":"lib/specs.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"Two equal RAM modules are read as one, giving half the RAM.","file":"lib/specs.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"Intel Core m3 and m5 processors are read as Apple M chips.","file":"lib/specs.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"A quad or octa core count before a number becomes an Intel chip.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Graphics memory becomes RAM when the card suffix is unknown.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A quoted phone name after a bracket or colon becomes a screen size.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A DDR memory kit is given a storage size instead of RAM.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Unknown region names are silently cut from a two region chip.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Spare parts and stands receive the specs of the device they fit.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"System requirements in a description are read as product specs.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Rare size ranges and chip spellings give a wrong single value.","file":"lib/specs.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Several clearly readable spec spellings are left out as missing.","file":"lib/specs.ts"}
]
```
