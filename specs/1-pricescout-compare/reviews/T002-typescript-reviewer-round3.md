# T002 Read specs - typescript-reviewer, round 3 of 3

Scope: redesign pass `827cbe9..ec3884a` (lib/specs.ts, tests/unit/specs.test.mjs), full task diff as context. Head ec3884a1eb4537b97cac8008cef7514bf4473618.
Every line below was run with `readSpecs` / `chipName` at this head. "before" is the file of 827cbe9. The texts are mine unless a line says "real".

**Round 2 findings 1 and 2: every input in both tables is now right or empty.** 0 wrong values left in them.
**This pass brings in two new groups of wrong values (findings 1 and 2).** Both gave nothing before. They have one cause: a size that is not sure is dropped without a word, and its neighbour then looks like the only value. Before, the two sizes were a conflict.

## HIGH

### 1. New: "64GB RAM 4GB" and one unknown word gives RAM 64 GB
`lib/specs.ts:237-242`, `:309`

| title | now | before | right |
|---|---|---|---|
| `Samsung Galaxy A06 64GB RAM 4GB Dual SIM` | RAM 64 GB | nothing | RAM 4 GB, storage 64 GB |
| `Samsung Galaxy A15 128GB RAM 4GB Dual SIM` | RAM 128 GB | nothing | RAM 4 GB, storage 128 GB |
| `Redmi 13C 128GB RAM 6GB Global` | RAM 128 GB | nothing | RAM 6 GB |
| `Samsung Galaxy Tab A9 128GB RAM 8GB Android 14` | RAM 128 GB | nothing | RAM 8 GB |
| `HP 14 Celeron 64GB RAM 4GB Windows 11` | RAM 64 GB | nothing | RAM 4 GB |
| `HP Victus RTX3050 6GB RAM 16GB Gaming` | RAM 6 GB | nothing | RAM 16 GB |
| `Lenovo ThinkPad i7-13700H 32GB SSD 512GB Windows 11` | storage 32 GB | no storage | storage 512 GB |
| `Samsung A15 128GB-RAM 4GB` (no other word needed) | RAM 128 GB | nothing | RAM 4 GB |
| description `Memory: 128GB RAM 4GB Dual SIM` | RAM 128 GB | nothing | RAM 4 GB |

`toListings` returns the first two as exact matches with RAM 64 GB and RAM 128 GB.

Cause: a label between two sizes goes to the left one. That wrong label was harmless while the right size raised a conflict. Now the right size raises one only when it is sure, and "Dual", "Global", "Windows" or "Android" after it make it unsure.

Fix: a RAM label between a size of 32 GB or more and a size of 24 GB or less belongs to the right one, as the code already does for a storage label. Also not to the left one when a graphics card stands before it. And finding 2's fix.

### 2. New: issue item 2 not done: of two values, the first is given as the only one
`lib/specs.ts:295-301`, `:309-310`

| text | now | before |
|---|---|---|
| shop `storage: "128GB/256GB сонголттой"` (also `хувилбартай`, `options`, `available`, `(сонгох)`) | 128 GB | nothing |
| shop `storage: "128GB; 256GB"`, `"128GB; 256GB; 512GB"` | 128 GB | nothing |
| shop `storage: "512GB SSD + 1TB 7200rpm HDD"`, `"256GB SSD + 1TB WD"` | 512 GB, 256 GB | nothing |
| shop `ram: "8GB/12GB сонголттой"`, `"8GB; 12GB"` | 8 GB | nothing |
| shop `ram: "8GB soldered + 16GB module"` | 8 GB (right: 24 GB) | nothing |
| description `Storage: 128GB/256GB сонголттой`, `RAM: 8GB (Soldered) + 16GB (slot)` | 128 GB, 8 GB | nothing |
| title `HP i5 8GB RAM 512GB SSD + 1TB WD HDD` | storage 512 GB | no storage |
| title `HP i5 8GB RAM 256GB SSD 1TB Seagate` | storage 256 GB | no storage |
| title `HP i5 RAM 8GB + 16GB нэмсэн SSD 512GB` | RAM 8 GB | no RAM |

`toListings` for a Galaxy S26 with `storage: "256GB/512GB сонголттой"` gives an exact match with storage 256 GB.

Cause: under a label, and beside a labelled size in a title, only a sure size can raise a conflict. The unsure one says nothing. ";" is not in the separator list of `knownBefore`, so the size after it is unsure too.

Fix: the allow-list must work in both directions. A size that is not sure closes the key it could belong to, unless a known reason explains it (an upgrade word, a memory card). "сонголт", "options" and "available" are a choice between variants, not an upgrade, so they must not count as such a reason when sizes are listed.

Tried in a scratch copy, 4 small edits (`<scratchpad>/t002-r3/mkfix.mjs`): all tested titles of findings 1 and 2, "128GB; 256GB" and "512GB SSD + 1TB 7200rpm HDD" become empty, "64GB (1TB memory card)" and "8GB (up to 16GB)" stay, and 0 of the 303 real readings change. The "сонголттой" rows stay wrong in that copy, because `OPTION_AFTER` holds "сонголт". The unit tests were not run on it.

### 3. Not new, not reported before: "8 RAM 128GB" gives RAM 128 GB
`lib/specs.ts:154`, `:248`, `:262`

`Samsung Galaxy A15 8 RAM 128GB`, `Samsung Galaxy A15 8ram 128gb`, `iPhone 13 4 RAM 128GB`, `Redmi 8 рам 128гб` -> RAM 128 GB. `Samsung A06 4 ram 64gb`, `HP i5 16 RAM 64GB` -> RAM 64 GB. Same before this pass. With 256 GB it is now empty, because of the 192 GB limit.

This is round 2 finding 3 with "RAM" in the place of "DDR4". The pass fixed only the DDR word. The saved samples have no title in this form.

Fix: a RAM word with a bare number of 1 or 2 digits right before it belongs to that number, not to the size after it.

## MEDIUM

4. `lib/specs.ts:201` - new: borrowed memory of a tablet counts as RAM when the title has a resolution. `Lenovo Tab P12 2000x1200 16GB (8GB+8GB) 256GB`, `Xiaomi Pad 1280x800 16GB RAM (8GB+8GB) 256GB` -> RAM 16 GB (before: nothing). The "x" of "2000x1200" passes the test for memory modules. Fix: look for the multiplier only next to a size.
5. `lib/specs.ts:153` - not new: "DDR5" after graphics memory still counts as the RAM word: `HP Pavilion i5 GTX 1050 4GB DDR5 1TB` -> RAM 4 GB, `Asus MX150 2GB DDR5 512GB SSD` -> RAM 2 GB. Only in a title without the RAM. Fix: after a graphics card only the word "RAM" itself counts.
6. `lib/specs.ts:304` - not new: `MacBook Pro 16 M3Max 128GB` (no space) -> storage 128 GB. "M3 Max 128GB" is fixed.

## LOW (readable values that this pass loses)

7. `lib/specs.ts:486` - Apple's own wording "12-core CPU" is taken for a 12-inch MacBook: `MacBook Pro 14 M2 Pro 12-core CPU 19-core GPU 16GB 1TB` loses the chip, also when the shop states it. RAM is lost too. `MacBook Pro 14 M3 Pro chip with 12-core CPU 18GB 1TB` keeps only the screen.
8. Other losses:
   - real title `Apple iPad Air WF CL 256GB SKY BLUE-ITP MYH62ZP/A`: no title storage any more. The listing keeps 256 GB only because the shop's field has it.
   - `HP 15 i5 16GB 512GB SSD 2x USB-C`, `iPhone 15 Pro 256GB 5x zoom`, `1TB NVMe x4`: storage lost ("2x", "5x", "x4" read as a count), and the shop's storage is blocked.
   - `16GB (1x16GB)`, `ram: "8GB dual channel"`, `Redmi 13C 4/128GB RAM`, `iPhone 13 128GB зай 89%`, `battery 100%` (still empty), screen in `iPad 9, 10.2 inch`, everything in `HP i5 15.6 дэлгэц`.
9. Speed - not new: a description of 20 000 characters with only "Chipset" repeated takes 12.1 ms, "Processor" 9.6 ms (warm, this Mac; the same before this pass). The time grows in a straight line, so it is no slow pattern, but it is more than the 10 ms of one request. Real descriptions are far below it. A cap on the number of labels would close it.

## Round 2 findings 3 to 10

- 3 fixed for DDR. The same fault with the word RAM is open: finding 3.
- 4 fixed. Only the unusual `MacBook 12/m3/256GB` still gives M3.
- 5 partly: all 7 listed titles are right or empty. Open: "DDR5" after the card's memory (finding 5).
- 6 fixed.
- 7 fixed: an incomplete region list gives nothing.
- 8 fixed for the 3 listed forms. Still one size: `10.9 | 12.9 inch`, `14 буюу 16 inch`, `14;16 inch`, `7 - 11 inch`.
- 9 partly: listed titles are empty. Still open: `MacBook Air 13 M1 дэлгэц шинэ`, `... LCD display`, `... speaker`, `... дэлгэцний солилт`, `MacBook Pro 14 M3 logic board` -> screen and chip.
- 10 fixed for the listed values. `ram: "128GB"` with `storage: "8GB"` still gives RAM 128 GB.

## `knownBefore` against the old expression

Not exactly the same, but safe. 1.2 million random texts of up to 40 characters: 546 answers differ, all in one direction (old "known", new "unknown"), 0 the other way. So it can lose a value and never adds one. The differing texts are chains such as `харmax 1080p-sm-a556b`. On the 303 real readings: 0 differences.
The title with "----1" repeated took 920 ms in 420b947 and takes 4.4 ms now (first call, cold). 9 310 hostile inputs of up to 900 000 characters and 17 689 pairs in title and fields: the slowest was "Processor" with 8.8 ms, average 0.41 ms, pairs 0.33 ms at most. "Chipset" was timed apart (finding 9).

## Real samples

189 Cody hits and 114 saved titles, 748 values: 0 values lost or changed in the listings. One value (the iPad title in finding 8) now comes from the shop and not from the title.

## Advice for the rethink

Three passes have moved the same fault around: a text with two sizes and one reading. The allow-list itself is good. What is missing is one rule at the end: no value for a key while an unexplained size that could belong to it stands in the same text. The scratch trial shows that this costs nothing on the real samples.

## Task items
1. done - no change in this pass.
2. partly - title wins and labels work. Missing: "no confident reading, key left out" fails for findings 1 to 3.
3. done - no change in this pass.
4. done - one written form, functions exported, incomplete region lists give nothing.
5. done - module lists, memory cards and graphics memory as named. Borrowed memory with a resolution: finding 4.
6. done - fixture unchanged in this pass.

Verdict: BLOCK - 3 HIGH, 2 of them new in this pass
Reviewed: .claude/worktrees/t002-read-specs @ ec3884a1eb4537b97cac8008cef7514bf4473618

## Coverage
Checked: the full diff 827cbe9..ec3884a; lib/specs.ts and lib/accessories.ts in full; all inputs of round 2 findings 1 to 11; about 300 own titles, fields and descriptions, old and new file side by side; 303 real readings, old, middle and new file; five titles through toListings; knownBefore against the old expression on 1.2 million random texts; about 27 000 hostile inputs for time; a scratch trial of the fix; tsc --noEmit and eslint on the two changed files (both clean).
Not verified: CPU time on a real Cloudflare Worker (only measured on this Mac); the live shops (no request sent); how often the texts of findings 1 to 6 occur in the shops (the saved samples have none of them; no shop field in the samples lists two variants); the Compare page and T004 with these values (not built yet); PR merge state and CI (no PR named, not looked up); npm run build and the other test files were not run; the scratch fix was not run against the unit tests.
Issue: T002 - 6 items: 5 done, 1 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a | leaver-keeps-access → n/a | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → n/a (no outside call in this diff) | assumptions about real input → finding 1, finding 2
Real input: one sure size in a text is the product's size · added a second size with an unknown word after it ("128GB/256GB сонголттой", "RAM 4GB Dual SIM") · the listing became storage 128 GB, and RAM 64 GB (findings 2 and 1)
Tests: run (43 pass, tests/unit/specs.test.mjs alone)

```qri-v1
[
{"severity":"HIGH","category":"matching-correctness","abstract":"A RAM label between two sizes gives the storage as RAM when an unknown word follows.","file":"lib/specs.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"Of two listed sizes or drives the first becomes the only value.","file":"lib/specs.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"A bare number before the RAM word makes the storage size the RAM.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A screen resolution in the title lets borrowed tablet memory count as RAM.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Graphics memory followed by a DDR type is still read as RAM.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A Max chip written without a space gives RAM as storage.","file":"lib/specs.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"A twelve core MacBook is taken for a twelve inch one and loses its chip.","file":"lib/specs.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Several readable memory and screen values are lost in this pass.","file":"lib/specs.ts"},
{"severity":"LOW","category":"performance","abstract":"A hostile description full of chip labels exceeds the ten millisecond budget.","file":"lib/specs.ts"}
]
```
