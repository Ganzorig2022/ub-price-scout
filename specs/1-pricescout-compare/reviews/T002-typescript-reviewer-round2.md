# T002 Read specs - typescript-reviewer, round 2 of 3

Scope: fix pass `662847a..827cbe9` (lib/specs.ts, tests/unit/specs.test.mjs), with the full task diff `origin/main...HEAD` as context. Head 827cbe910a7f9173e340fbc6dd2ecc374f70d4b7.
Every line below was run with `readSpecs` / `chipName` at this head and, for the "before" notes, with the file of 662847a. The texts are mine unless a line says "real".

**Round 1 inputs: every input in the tables and lists of findings 1 to 11 is now correct or empty.** The 189 real Cody hits and the 114 saved titles give the same values as in round 1: 0 changed, so no clearly right real value was lost.
Close relatives of findings 1, 2, 3, 5, 8, 9 and 11 still give a wrong value. They are below only where the text is new.

## HIGH

### 1. A laptop with two drives: the RAM becomes the storage, or the storage is half
`lib/specs.ts:103`, `:147`, `:183`

| title | result | right |
|---|---|---|
| `Lenovo Legion 5 16GB 2x512GB SSD` | storage 16 GB | 1 TB or nothing |
| `HP Omen 16 i7-13700HX 16GB 2x512GB SSD RTX 4060` | storage 16 GB | 1 TB or nothing |
| `ASUS ROG i7-13650HX 32GB 2*512GB SSD` | storage 32 GB (before: 512 GB, RAM 32 GB) | 1 TB or nothing |
| `MSI Katana i7 16GB 512GB*2 SSD` | storage 16 GB (before: 512 GB, RAM 16 GB) | 1 TB or nothing |
| `HP Omen i9-14900HX 64GB 2x1TB SSD` | storage 64 GB | 2 TB or nothing |
| `Lenovo Legion 5 i7-13700HX 16GB RAM 1TB+1TB SSD` | storage 1 TB | 2 TB or nothing |
| `Lenovo Legion 5 i7-13700HX 16GB 1TB SSD x2` | storage 1 TB | 2 TB or nothing |
| shop `storage: "2x1TB SSD"`, `"1TB + 1TB SSD"`, `"512GB + 512GB SSD"` | 1 TB, 1 TB, 512 GB | double, or nothing |

Causes:
- `STICKS` was made for RAM but also removes "2x512GB" and puts nothing in its place. The word "SSD" then stands right after "16GB", so the RAM gets the storage label. The `x` form was wrong before this pass and round 1 missed it. The `*` and Cyrillic `х` forms are new in this pass.
- A multiplied TB size is not in `STICKS`. In "2x1TB" the 1 TB is not read at all, so the 64 GB is left alone and becomes storage. In "1TB x 2" it is read once.
- The `modules` check stops at 64 GB, so two equal drives count as one.

It reaches the listing: `toListings` for `HP Omen 16 i7-13700HX 32GB 2*512GB SSD` gives storage 32 GB.

Fix: a multiplied size of 128 GB or more, or in TB, makes storage a conflict (unless a total stands beside it), and the removed text must leave a mark that stops a label on its right side from reaching the size on its left. Two equal sizes of 128 GB or more joined by "+" and followed by SSD/HDD are a storage conflict too. Keep the repeated "8GB+256GB Navy 8GB+256GB" case.

### 2. issue item 5 not done: a memory card is still read as the storage, and the real storage as RAM
`lib/specs.ts:107-109`, `:227`

| text | result | right |
|---|---|---|
| title `Samsung Galaxy Tab A9 64GB memory card 1TB` | storage 1 TB, RAM 64 GB | storage 64 GB |
| title `Samsung Galaxy Tab A9 64GB, санах ойн карт 1TB` | storage 1 TB, RAM 64 GB | storage 64 GB |
| title `Samsung Galaxy Tab A9 64GB (TF card 1TB)` | storage 1 TB, RAM 64 GB | storage 64 GB |
| title `Samsung Galaxy Tab A9 64GB 1TB microSDXC` | storage 1 TB, RAM 64 GB | storage 64 GB |
| title `Lenovo Tab M10 32GB (512GB memory card)` | storage 512 GB, RAM 32 GB | storage 32 GB |
| description `Санах ой: 64GB (1TB memory card)` | storage 1 TB, RAM 64 GB | storage 64 GB |
| description `Санах ой: 64GB, санах ойн карт 1TB` | storage 1 TB, RAM 64 GB | storage 64 GB |
| description `Memory: 64GB, microSDXC 1TB` | storage 1 TB, RAM 64 GB | storage 64 GB |

The round 1 fix is complete for the storage and RAM labels: there the same texts give nothing or the right size. It is not complete where the role is "any": titles, and the "memory" / "санах ой" label. There the word list still decides, and it knows only "micro sd" and "sd card". The new `(?![a-z])` in `OPTION_AFTER` also refuses "microSDXC". `toListings` gives the first row as an exact match with RAM 64 GB.

Fix: no word list is needed for most of it. In `readMemory`, two loose sizes become RAM and storage only when the small one is at most 24 GB, or has its own RAM word; 32 GB or 64 GB beside 512 GB or 1 TB is a conflict unless the text names a laptop or a processor. Also add "memory card", "санах ойн карт", "tf", "microsdxc" and "microsdhc".

## MEDIUM

3. `lib/specs.ts:113,206` - new in this pass: "DDR" before the only marked size makes it RAM in a device title. `Laptop i5 DDR4 128GB` -> RAM 128 GB, `Laptop Celeron DDR4 64GB` -> RAM 64 GB, `Lenovo 8 DDR4 128GB` and `Lenovo RAM: 8 DDR4 128GB` -> RAM 128 GB. Before this pass all four gave it as storage. Fix: use `DDR_BEFORE` only up to 32 GB, or when the title names no device (a memory kit).
4. `lib/specs.ts:304-310` - a 12 inch MacBook with "m3" but without the word "Core": `Apple MacBook 12 2017 m3 8GB/256GB`, `Macbook 12 m3 1.2GHz 8GB 256GB` -> chip M3; `MacBook 12 m5 512GB` -> M5. No Apple M chip was ever sold in a 12 inch MacBook. Fix: no M chip when the title has "macbook 12" or a year from 2015 to 2019.
5. `lib/specs.ts:101` - graphics memory is still RAM when the separator or the word is not in the pattern, in a title without the RAM: `HP Omen RTX 4070: 8GB 1TB`, `HP Omen RTX 4070 | 8GB | 1TB`, `ASUS RTX 4070 график карт 8GB 1TB SSD`, `Nvidia 4050 6GB 512GB SSD`, `Dell Nvidia T600 4GB, 512GB SSD`, `Lenovo VGA 4GB 512GB SSD`, `RTX 4050 Laptop Graphics Card with 6GB 512GB`. Fix: when the title names a graphics card and has only one size of 24 GB or less without a RAM word, give no RAM.
6. `lib/specs.ts:103,183` - two modules not joined by "+" or "x": `Lenovo V15 8GB Soldered DDR4-3200, 8GB SO-DIMM DDR4-3200, 512GB SSD` -> RAM 8 GB (also in a description), `ram: "8GB (2 ширхэг)"`, `"8GB 2ш"`, `"2pcs 8GB"` -> RAM 8 GB. Right: 16 GB or nothing.
7. `lib/specs.ts:326` - a region list with a comma, "&", "and" or a space is cut: `Snapdragon 8 Gen 1 (4 nm) - USA, China / Exynos 2200 (4 nm) - Europe` -> `Snapdragon 8 Gen 1 (USA) / Exynos 2200 (EUROPE)`, and the same for `USA & China`, `USA and Korea`, `(USA,KR)`. Fix: after the region only the end, ")" , a line break or the next chip name may follow.
8. `lib/specs.ts:59,61` - ranges that still give one size: `display: "14 - 16 inch"` -> 16", `"7-8 inch"` -> 8", title `MacBook 14.2-16.2 inch` -> 16.2" (the last one comes from `APPLE_BARE_SIZE`, which has no range check).
9. `lib/specs.ts:394` - parts that are not in the word list: `MacBook Air 13 M1 дэлгэц`, `MacBook Air 13 M1 LCD` -> 13", M1 · `MacBook Pro 14 M3 motherboard 16GB` -> 14", M3 · `Notebook fan 15.6 inch` -> 15.6".
10. `lib/specs.ts:215,220` - the size limits run before a size gets its role from the label, so a wrongly filled shop field is taken: `ram: "512GB"` -> RAM 512 GB, `ram: "1TB"` -> RAM 1 TB, swapped fields `ram: "256GB", storage: "8GB"` -> storage 8 GB. Was so before this pass. Fix: move the two limit lines below the label step.

## LOW (readable values now left out)

11. New in this pass: every spec of a used device with its battery state (`iPhone 13 128GB battery 89%`, `iPhone 12 батарей 85% 128GB`); RAM with "RAM DDR4" before the storage (`Lenovo 8GB RAM DDR4 128GB`, `Asus E410 4GB RAM DDR4 64GB`); RAM after an integrated card (`Ryzen 5 7535HS Radeon 660M 16GB 512GB SSD`, `Intel Arc 140V 32GB 1TB`); storage in `iPhone 15 Pro-Max 256GB`, `iPhone 15 128GB х 3 төлөлт`, `Galaxy Tab A9 4GB 128GB microSD support`; screen in `HP 15-15.6"`; `storage: "16GB/512GB"`.

## New code, place by place

- Role rule and small pair exception: good. No wrong value under a storage or RAM label, except doubled drives (finding 1).
- `variants`: good. Three sizes give no storage and no guess.
- `modules`: right for RAM, blind to drives (finding 1) and commas (finding 6).
- "max" on both sides: right for "Pro Max" in all normal spellings; only "Pro-Max" and "Pro+ Max" lose the storage.
- `DDR_BEFORE`: finding 3. Intel checks: finding 4. `GPU_MEMORY`: finding 5. `REGION`: finding 7. `INCHES`: finding 8.
- Core family rule: no wrong value in about 20 variants.
- Speed: no slow pattern. Worst of 999 hostile patterns (100 KB in title, 12 fields and description each) 4.9 ms, average 0.36 ms, warm, on this Mac. Before this pass the worst one took 4.4 ms.

## Task items
1. done - `lib/sources/types.ts`, `lib/sources/index.ts`. Raw text put in a description did not reach the listing.
2. done - title wins, only labelled text counts, unclear readings are left out. The wrong readings are findings 1 to 10.
3. done - `lib/sources/cody.ts`. No change since round 1.
4. done - one written form in `lib/specs.ts`, functions exported, two regions keep both. Region list with a comma: finding 7.
5. partly - accessories, module lists and graphics memory as named are handled. Missing: a memory card in a title or under "санах ой" (finding 2).
6. done - fixture unchanged since round 1; a search for phone numbers, mail addresses, links and tokens found only video modes like "4K@30fps".

Verdict: BLOCK - 2 HIGH
Reviewed: .claude/worktrees/t002-read-specs @ 827cbe910a7f9173e340fbc6dd2ecc374f70d4b7

## Coverage
Checked: the full fix diff; lib/specs.ts and lib/accessories.ts in full; the lib/sources and app diff; all round 1 inputs of findings 1 to 11; about 500 own variants, old and new file side by side; 189 real Cody hits and 114 saved titles, old against new (0 changed); three titles through toListings; 60000 random inputs (no crash; the only odd form was RAM in TB, finding 10); 999 hostile patterns for time.
Not verified: CPU time on a real Cloudflare Worker (only measured on the Mac, warm); the live shops (no request sent); how often the texts of findings 1 to 10 occur in the shops (a search of the saved samples found no doubled drive, no "memory card" size beside a storage size and no "Core m3"); the Compare page and T004 with these values (not built yet); PR merge state and CI (no PR named); npm test, tsc and lint were not run again, as asked.
Issue: T002 - 6 items: 5 done, 1 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a | leaver-keeps-access → n/a | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → clean (no change to the Cody request in this pass) | assumptions about real input → finding 1, finding 2
Real input: two loose sizes in a title are RAM and storage · added "memory card 1TB" after "64GB" · the listing became storage 1 TB and RAM 64 GB (finding 2)
Tests: run (33 pass, tests/unit/specs.test.mjs alone)

```qri-v1
[
{"severity":"HIGH","category":"matching-correctness","abstract":"Laptops with two drives get RAM as storage or half the storage.","file":"lib/specs.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"A memory card size becomes storage and the real storage becomes RAM.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A DDR word before the only size turns storage into RAM.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Old twelve inch MacBooks with Intel m3 still read as Apple M3.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Graphics memory becomes RAM with other separators or card words.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Two RAM modules listed with a comma are read as one.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Region lists with commas or ampersands are silently cut short.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Some screen size ranges still give a single wrong size.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Spare parts outside the word list still receive device specs.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"validation","abstract":"Impossible RAM sizes from wrongly filled shop fields are accepted.","file":"lib/specs.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Several readable values are now left out after the fix pass.","file":"lib/specs.ts"}
]
```
