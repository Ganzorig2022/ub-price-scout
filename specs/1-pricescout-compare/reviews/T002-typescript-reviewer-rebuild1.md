# T002 memory rebuild - typescript-reviewer, rebuild round 1 of 2

Scope: `ec3884a..HEAD` (lib/specs.ts, tests/unit/specs.test.mjs), full task diff as context. Head 8ff35f913fa41723e3e7f7bbb2be5970f2705068.
Every line below was run with `readSpecs` at this head. "old" is the file of ec3884a. The texts are mine unless a line says "real".

**Short answer.** The rebuild works: no HIGH. All memory texts of the three reports are right or empty. No wrong value in any real sample. The wrong values that are left need a text that no saved sample has. The price is fewer values, and one of those losses hits real MacBook titles (finding 7). It can be fixed with a few characters.

## HIGH
None.

## MEDIUM (wrong values, no saved title or field has these forms)

### 1. New: any second size that fits becomes the RAM, whatever word stands beside it
`lib/specs.ts:194-206`, `:225`

| title | now | old | right |
|---|---|---|---|
| `iPhone 16 256GB + 20GB дата` | RAM 20 GB | nothing | no RAM |
| `iPhone 15 256GB 20GB дата багц` | RAM 20 GB | nothing | no RAM |
| `Samsung Galaxy S25 256GB, 12GB дата бэлэг` | RAM 12 GB | nothing | no RAM |
| `iPhone 13 128GB + 8GB дата` | RAM 8 GB | nothing | no RAM |
| `iPhone 13 128gb Apple Watch 4gb` | RAM 4 GB | nothing | no RAM |
| `Transcend SSD230S SATA III 6Gb 512GB` | RAM 6 GB | nothing | no RAM |

It follows from the spec ("an unknown word beside the sizes does not matter"). The unit test has `iPhone 15 128GB 20GB дата багц` and passes only because 128/20 is below the ratio of 8. With 256 GB the same text is wrong, so the test hides the fault.
Why not HIGH: 0 of the 335 different saved titles names a data package, and no phone operator is in the source list. UNCONFIRMED how often Unegui sellers write it. Check: search saved Unegui titles for "дата".
Fix: a data word after a size ("дата", "data") closes the text, and the test gets the 256 GB form.

### 2. New: borrowed memory counts as RAM when a tablet's title says "PC", "компьютер", "Yoga" or "Legion"
`lib/specs.ts:127`, `:186`

- `Teclast P50 Tablet PC 16GB (4GB+12GB) 128GB` -> RAM 16 GB (right: 4 GB, old: nothing)
- `Xiaomi Pad 6 таблет компьютер 16GB (8GB+8GB) 256GB` -> RAM 16 GB (right: 8 GB, old: nothing)
- `Doogee T30 Ultra Tablet PC 24GB(12GB+12GB) 256GB` -> RAM 24 GB · `Lenovo Yoga Tab 16GB (8GB+8GB) 256GB` -> RAM 16 GB

"(12+12)" and "(12+12GB)" are safe. Only a unit on both parts opens it. The same word match loses the storage of `iPad 9 64GB таблет компьютер` and `Samsung Galaxy Tab A9 64GB Tablet PC`.
No saved title has a bracketed sum without "1x", and none calls a tablet a computer.
Fix: a title with "tab", "pad", "tablet" or "таблет" is not a computer for this rule.

### 3. New: a limit or an empty slot in a laptop title is read as the storage
`lib/specs.ts:117`, `:143`

- `HP 15 i5 8GB RAM, дээд тал нь 64GB` -> storage 64 GB (old: no storage)
- `Lenovo V15 i5 4GB RAM макс 32GB` -> storage 32 GB · `Lenovo V15 i5 8GB RAM, HDD слот 1TB` -> storage 1 TB (old: no storage for both)

Here the option-word list still decides. "дээд" and "макс" are not in it. The unit test has "дээд тал нь 32GB" only with a third size, and then the count closes the text.
Fix: add "дээд", "макс", "слот" and "slot" before a size. Or: in a computer a storage of 32 or 64 GB needs its own word (eMMC, SSD, ROM).

### 4. Graphics memory of a workstation card without "Quadro" or "Nvidia"
`lib/specs.ts:129`

New: `Dell Precision 7550 T1000 4GB 512GB`, `HP ZBook T1200 4GB 512GB`, `HP ZBook 15 M2000M 4GB 512GB SSD`, `HP ZBook 15 K2100M 2GB 512GB` -> RAM 4, 4, 4, 2 GB (old: no RAM).
Not new: `Dell Precision 5530 i7 P2000 4GB 512GB SSD`, `ThinkPad P15 A2000 8GB 1TB SSD`, `Dell 7530 WX4150 4GB 512GB SSD`, `MacBook Pro 15 2018 i7 560X 4GB 512GB`.
Only when the title leaves the RAM out. With the RAM there are three sizes, and the count closes the text. The worker named "T600".
Not new, in a description: `Graphics card: RTX 4060 / Memory: 8GB / Storage: 512GB` (three lines, no RAM line) -> RAM 8 GB, because each line is read alone.

### 5. New: loose memory modules and some counts
`lib/specs.ts:109`, `:121`, `:222`

- `Samsung 64GB RDIMM 2933`, `Crucial 64GB UDIMM`, `Kingston Fury Beast 64GB 6000MT/s` -> storage 64 GB (old: nothing). `(?:so-?)?dimm` does not know "rdimm" and "udimm".
- `ram: "8GB 2шт"` -> RAM 8 GB (right 16 GB, old: nothing). "ш" and "ширхэг" are known, the Russian "шт" is not.
- Not new, named by the worker: two equal drives in two fields or two lines (`ssd: "1TB"` + `hdd: "1TB"`, `SSD: 1TB / HDD: 1TB`) -> storage 1 TB. In one text the same is empty. No saved product has two storage fields.

### 6. Out of scope: not asked by the issue
`lib/specs.ts:549-553`, `:562` (title against shop fields) and `:537-538`, `:234` (RAM equal to or above storage). The worker said so openly. My check says both are right (see "The two additions"). They only need the user's yes.

## LOW (readable values left out, speed)

### 7. "8-core GPU" in a MacBook title counts as a graphics card. This is the loss that matters.
`lib/specs.ts:129`, `:218`

Real, macbook.json: 13 of 38 titles lose their memory. Example: `Apple MacBook Air 13.6" M4-chip, 10-core CPU, 8-core GPU, 16GB RAM, 256GB SSD Starlight` -> no RAM, no storage (old: 16 GB, 256 GB). Against the old file these titles lose 13 storage values and 6 RAM values.
- Best Computers: 6 of its 8 MacBooks. This shop gives only a title, so nothing fills the gap.
- iTStore and Next Electronics: 7 titles. Their shop fields bring the values back when they are filled (tested with made-up fields).

So the worker's "0 lost" is true for the samples he had, and not true for this one.
Tried in a scratch copy: `gpu` -> `(?<!\\dc\\s|core\\s)gpu` in GRAPHICS. All 13 titles get the right RAM and storage, nothing else changes in all five sample files, and the 47 tests of the file pass.

### 8. Other losses against the old file
- Gaming laptops with everything in the title: `HP Victus 15 i5-13420H 16GB 512GB SSD RTX 3050 6GB` -> nothing without shop fields (three sizes, as the spec asks). Two real LOQ titles are like this and get both values from the shop. They stay empty when the card is written `RTX 4060 (8GB)`, `RTX 4060-8GB` or `RX 7600S 8GB`, even when the shop fields agree.
- `Intel Iris Xe Graphics 16GB 512GB SSD`, `... UHD Graphics 8GB 512GB` (graphics before the sizes).
- Shop data: `memory_internal: "12GB/256GB"`, description `Санах ой: 8GB / 256GB`, `RAM 8GB, Storage 256GB`, `RAM: 16GB` with `512GB SSD` on the next line, `ram: "32GB"` when the title has no computer word (`Microsoft Surface Pro 11`; the storage goes too), a Chromebook's `32GB eMMC`.
- `MacBook Air 13 M3 8/256GB` (RAM), `Flash sale iPhone 15 128GB` (storage).

### 9. Speed
200 fields, all named "ram" in different spelling, each 300 characters of "1гб": 12.6 ms (old file's worst field text 8.8 ms). Description of only "Chipset", 900 000 characters: 11.6 ms (old 12.5 ms). Both grow in a straight line, so there is no slow pattern. Real data: 189 products together 7.1 ms. A cap on the number of fields and labels that are read (for example 30) closes both.

## Answers to the brief

1. **Texts of the three reports**: 129 memory texts run, 0 wrong, 83 with at least one key empty. The screen and chip texts of the reports are as before. `MacBook 12/m3/256GB` still gives M3 (round 3, known).
2. **Real data**: 189 Cody products: 0 values lost or changed, 5 values changed only their source. tablet, laptop and phone.json: no change in titles. macbook.json: 110 values, each checked by hand against its title, 0 wrong. One value gained (`MacBook Air M3 512gb 15''`), 13 titles lose memory (finding 7).
3. **Own variants**: about 300 by hand (findings 1 to 5). 354 279 built titles with known RAM and storage: new file 1 131 wrong RAM, all from one ending, "20GB дата". Old file: 3 958 wrong RAM and 1 976 wrong storage. The price: RAM given in 155 000 titles instead of 215 000. 400 000 random changes to real titles: 0 wrong RAM or storage.
4. **The two additions**: both right. (a) let no wrong value in. It hides good values only when the title has a card size it cannot explain (finding 8), or when title and shop really disagree. (b) hides nothing good: no product has RAM equal to or above its storage.
5. **Chip and screen**: 400 000 mixed titles: chip 0 different, screen 1 102 different. In those I read, the title says the size. The old file gave none because it did not see a device. One chip is lost in an unusual title, as the worker named it (`HP Pavilion i5 GTX 1050 4GB DDR5 1TB`).
6. **Simpler?** Yes in its centre, no at its edges. `readPair` and the count in `readMemory` are one clear rule, and the part went from 229 to 147 lines. Around it stand about ten word lists (OPTION, VARIANTS, CARD, TIMES, DRIVES, BUNDLE, COMPUTER, GRAPHICS, CARD_MEMORY, NAME_ENDS). The real gain: most of them can now only refuse, so a missing word mostly costs nothing. Three still let values in: COMPUTER (finding 2), OPTION in a laptop title (finding 3) and GRAPHICS (finding 4). When the next fault comes, work on these three and add no new list.
7. **Speed**: finding 9.

## Memory rebuild, point by point
The spec part has an opening rule and 6 bullets. I count the opening rule as 1.
1. done - count first: `lib/specs.ts:210-231`. Two exceptions by design: a number taken for a model name (`:149`), and a second bare number after a storage size (`:177`).
2. done - what a size is: `:104-115`, `:156-181`.
3. done - title forms: `:185-191` (total with parts), `:194-207` (pair), `:226` (one size). "64GB RAM 4GB" gives both values, "512GB RAM, 8GB SSD" gives nothing.
4. done - refusals: `:216-219`. Gaps in the word lists: findings 3, 4 and 5.
5. done - shop field or line: `:229-234`. One difference: a pair is allowed by the word RAM inside the value, in every storage field, and not by the key. I found no wrong value from it.
6. done - unknown words do not matter. Its cost is finding 1.
7. done - exported names and written forms unchanged. `memorySize("12/256")` is now null, which is better.

Verdict: WARNING - 0 HIGH, 6 MEDIUM, 3 LOW
Reviewed: .claude/worktrees/t002-read-specs @ 8ff35f913fa41723e3e7f7bbb2be5970f2705068

## Coverage
Checked: the diff ec3884a..HEAD; lib/specs.ts and lib/accessories.ts in full; the lib/sources and app diff; 129 memory texts of the three reports with their right values, and their chip and screen texts; 189 real Cody products and the titles of tablet, laptop, phone and macbook.json, old against new, macbook.json by hand; about 300 own titles, fields and descriptions, old against new; 354 279 built titles with known values; 400 000 changed real titles; 400 000 mixed titles for chip and screen; about 90 hostile units in title, 200 fields and a 900 000 character description, and their pairs in titles; a scratch trial of the fix in finding 7; tsc --noEmit and the project's lint (both clean).
Not verified: CPU time on a real Cloudflare Worker (only measured on this Mac, best of 3 runs); the live shops (no request sent); how often the texts of findings 1 to 5 occur in the shops (none in the 335 different saved titles, Unegui free text is the least covered); whether the MacBooks of iTStore and Next have filled RAM and storage fields (macbook.json holds titles only); the Compare page and T004 with these values; PR merge state and CI (no PR exists for this branch); npm run build and tests/rendered-html.test.mjs were not run.
Issue: T002 Memory rebuild - 7 items: 7 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 1
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a | leaver-keeps-access → n/a | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → n/a (no outside call in this diff) | assumptions about real input → finding 1
Real input: two sizes in a title that fit are RAM and storage · added "20GB дата" after "iPhone 16 256GB" · the listing became RAM 20 GB (finding 1, MEDIUM because no saved title has it)
Tests: run (104 pass, npm run test:unit)

```qri-v1
[
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A data package or second device size in a title becomes the RAM.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Borrowed tablet memory counts as RAM when the title names a computer word.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A memory limit or empty drive slot in a laptop title becomes storage.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Memory of an unnamed workstation graphics card is read as product RAM.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Loose memory modules get a storage size and some counts are missed.","file":"lib/specs.ts"},
{"severity":"MEDIUM","category":"uncategorized","abstract":"Two cross checks were added that the written issue does not ask for.","file":"lib/specs.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Real MacBook titles lose RAM and storage because of the core GPU wording.","file":"lib/specs.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Several other readable memory values are now left out of listings.","file":"lib/specs.ts"},
{"severity":"LOW","category":"performance","abstract":"Hostile shop fields or descriptions can exceed the ten millisecond budget.","file":"lib/specs.ts"}
]
```
