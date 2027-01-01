# T003 saved iPad list and matchModel - typescript-reviewer

Tree: .claude/worktrees/t003-ipad-list @ f814d631e0b002dc700bd567b8006797272c4e86
Range: origin/main...HEAD, 4 files, +621. All results below come from running `matchModel` at this commit.

The list is correct. The problems are in reading titles: four ways a title gives a wrong model.
No real title in the saved samples hits them (80 tablet titles, 39 matches, all 39 right). They come from titles I wrote.

## HIGH

### 1. A storage size that the model was never sold with still matches - lib/spec-lists/ipad.ts:257
`memoryFits` accepts every size between storage min and max. The list does not hold the sizes that really exist.

| Title | Result | Why it is wrong |
|---|---|---|
| `Apple iPad 2020 64GB Wi-Fi` | `ipad-8` | iPad 8 was sold with 32 and 128 GB only. The 2020 iPad with 64 GB is the Air 4 |
| `iPad 2018 64GB` | `ipad-6` | 32 and 128 only. 64 GB in 2018 is the iPad Pro |
| `iPad 2017 64GB` | `ipad-5` | 32 and 128 only. 64 GB in 2017 is the iPad Pro |
| `iPad 2019 64gb цагаан` | `ipad-7` | 32 and 128 only. 64 GB in 2019 is the Air 3 or mini 5 |
| `iPad 2021 128GB` | `ipad-9` | 64 and 256 only. 128 GB in 2021 is the iPad Pro M1 |
| `iPad 2022 128GB` | `ipad-10` | 64 and 256 only. 128 GB in 2022 is the iPad Pro M2 |

The source page lists the real sizes (Wikipedia: "32 GB, 128 GB" for iPad 5 to 8, "64 GB, 256 GB" for iPad 9 and 10).
Fix: keep the real storage sizes per model for matching (the shown range can stay) and compare with that list.

### 2. The year of purchase is read as the year of the model - lib/spec-lists/ipad.ts:167, used at :276
"2022 онд авсан" means "bought in 2022".

| Title | Result |
|---|---|
| `iPad 2022 онд авсан` | `ipad-10` |
| `2021 онд авсан iPad 64GB` | `ipad-9` |
| `iPad Air 2022 онд авсан 64GB` | `ipad-air-5` (an Air 4 bought in 2022 fits as well) |
| `iPad mini 64GB 2021 онд авсан` | `ipad-mini-6` (can be a mini 5) |
| `iPad Pro 11 2022 онд авсан 128GB` | `ipad-pro-11-m2` (can be the M1) |

Fix: a year followed by "онд", or a title with "авсан", gives an unexplained claim, so null. "2022 оны" (of 2022) can stay.

### 3. A family word that is not recognised turns the title into a basic iPad - lib/spec-lists/ipad.ts:240
`?? "base"` runs whenever "air", "pro" or "mini" was not found, also when an unknown word stands in that place. A Cyrillic letter that looks Latin, or a typo, is enough. The code already expects such letters in chips ("М3", "А16").

| Title | Result |
|---|---|
| `iPad Рro 11 256GB` (Cyrillic Р) | `ipad-a16` |
| `iPad Prо 11 256GB` (Cyrillic о) | `ipad-a16` |
| `iPad Аir 11 256GB` (Cyrillic А) | `ipad-a16` |
| `Айпад аер 11 256GB` | `ipad-a16` |
| `iPad Por 11 256GB` | `ipad-a16` |
| `iPad Мini 2021` (Cyrillic М) | `ipad-9` |
| `iPad Аir 2022` (Cyrillic А) | `ipad-10` |

The correct spelling `iPad Pro 11 256GB` gives null, so the typo is worse than the clean title.
Fix: map look-alike letters inside mixed-script words in `normalize`, and give null for a basic iPad when an unknown word stands between "ipad" and the number, size or year.

### 4. A count, age, price or RAM size right after the name is read as the generation - lib/spec-lists/ipad.ts:173 and :180
The noise list names exact word forms. Other endings of the same Mongolian words pass, and the number before them becomes the model. The tests already say that "iPad 6 насны хүүхдэд" and "iPad 10 хувь хямдрал" must be null.

| Title | Result | Meaning |
|---|---|---|
| `iPad mini 4 RAM 64GB` | `ipad-mini-4` | 4 GB RAM, 64 GB: that is the mini 6. The mini 4 has 2 GB |
| `iPad 4 RAM 64GB` | `ipad-4` | 4 GB RAM is the iPad 10 |
| `iPad 8 RAM 128GB` | `ipad-8` | 8 GB RAM. The iPad 8 has 3 GB |
| `iPad 5 настай хүүхдэд` | `ipad-5` | for a child aged 5 |
| `iPad 6 сараар хувааж төлнө` | `ipad-6` | pay over 6 months |
| `iPad 5 сард авсан` | `ipad-5` | bought in May |
| `iPad 7 хоногийн баталгаа` | `ipad-7` | 7 days of warranty |
| `iPad 10 хувиар хямдарлаа` | `ipad-10` | 10 percent off |
| `iPad mini 5 зуун мянга` | `ipad-mini-5` | price 500 thousand |
| `iPad 6 зуун мянга` | `ipad-6` | price 600 thousand |
| `iPad 2-р гарын` | `ipad-2` | second hand |

Fix: match the word stems with any Cyrillic ending (сар, жил, нас, хоног, цаг but not цагаан, хув), add "зуу", "гар" and "төрөл", and read "<number> RAM" as memory.

## MEDIUM

### 5. Parts and accessories in common wordings match a model - lib/spec-lists/ipad.ts:153 and :158
These return the device:
- Parts: `iPad 9 дэлгэц`, `iPad Air 5 дэлгэц`, `iPad 9 тач`, `iPad 9 home button`, `iPad 9 charging port`, `iPad 9 flex`, `iPad 9 housing`, `iPad 9 эх хавтан`.
- Batteries sold as new: `iPad 9 battery 100% original`, `iPad 9 зай 100% шинэ` (any percent sign counts as battery health).
- Accessories: `iPad 9 чехол`, `iPad 9 кавер`, `iPad 9 уут`, `iPad 10 тавиур`, `iPad Air 5 хамгаалагч`, `iPad 9 адаптер`, `iPad 10 гар товчлуур`, `iPad Air 5 bluetooth гар`, and the plurals `iPad 9 cases / covers / chargers / cables / stands / protectors`.

"iPad 9 дэлгэц солих" gives null only because of "солих". `lib/accessories.ts` knows the English singular only (`\bcase\b`). That file is outside this task, so the words can go into `MADE_FOR_RE`. A device with a broken screen ("дэлгэц нь хагарсан") would then give null, which is safe.

## LOW

6. Clear titles that give null: `iPad Air 5 950 000₮`, `iPad 9 - 650,000₮`, `iPad Air 5 $500` (the price takes the generation with it), `iPad 9,64gb`, `iPad 10 11 inch`, `iPad Pro 11 M 1`.
7. lib/spec-lists/ipad.ts:31 - the source for the M5 RAM is Apple's page of the product on sale now. It is right today (12 GB for 256/512, unified memory text checked), but it will show the next model one day. The other rules use fixed support pages.

## Acceptance items

1. done - 36 generations, 46 entries, ten generations with two sizes, ids unique.
2. done - all fields present. 10.9" Air M2/M3/M4 and iPad A16 marketed 11", 12.9" Air marketed 13". `ramByStorage` has url and date.
3. done - one written form in all entries.
4. done - one entry or null; "iPad Air 10.9 256GB" gives null. Findings 1 to 4 are titles where the one entry is the wrong one.
5. done through lib/accessories.ts (index.ts:15). Word gaps are finding 5, rated by the scale in the brief.
6. done - `chips` is a list with `region`, `ram` can be a range without rules, a new group is one line in `LISTS`; `matchModel` keeps its signature.
7. done - no used price, no private data, no Mac path in the diff.

## Data check

My own script, rows paired by family, year, screen and chip: 46 of 46 entries found, 230 cells compared (screen, chip, RAM, storage, year), 0 differences. The 47th object in the reading file is its footnotes.
`number`: agrees with the source for all entries it numbers. M4 and M5 Pro are left out on purpose. 8 for the mini A20 Pro is a count, the source gives no number.
`marketed`: agrees with the footnote of the reading and with Apple's names.
`ramByStorage`: opened all seven Apple pages (M1, M2, M4, M5) and Wikipedia for 2018 ("4 GB (64, 256 or 512 GB)", "6 GB (1 TB)"). All rules are right.

## Coverage

Checked: the full diff; lib/accessories.ts; spec.md and tasks.md for T003; the list against ipad-reading-b.json with my own script; the seven Apple pages and the Wikipedia source; 80 real tablet titles (39 matches, all right; 0 matches among 182 phone and laptop titles); more than 250 titles of my own; time with 41 repeated units at 400 characters (worst 0.16 ms), 1,000,000 characters (0.001 ms, cut by the length limit), the pattern code without the limit at 100,000 characters (41 inputs, 13 ms together); 1000 normal titles 5.6 ms.
Not verified: tsc, lint and the full test:unit run (not run, as the brief asked; reported as passed at this head).
Not verified: how often the titles of findings 1 to 4 occur at real UB shops; the saved samples hold none, and Facebook or Unegui titles were not in the samples.
Not verified: speed on a real Cloudflare Worker, only on this Mac with Node.
Not verified: the callers of matchModel, none exist yet (T004, T006).
Issue: T003 - 7 items: 7 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean · unrecorded-failure-outcome → n/a · leaver-keeps-access → n/a · unverified-dependency-contract → n/a · pattern-scan-over-bytes → n/a · outside-service-rule → n/a · Assumptions About Real Input → findings 1-4
Real input: the first number, size or year after the name decides the model · one extra word added ("5 настай", "2022 онд авсан", "4 RAM") · the title flips from null to a wrong model
Tests: tests/unit/spec-lists.test.mjs run alone (18 pass, 0 fail)

Verdict: BLOCK - 4 HIGH
Reviewed: .claude/worktrees/t003-ipad-list @ f814d631e0b002dc700bd567b8006797272c4e86

```qri-v1
[
{"severity":"HIGH","category":"matching-correctness","abstract":"Storage sizes a model was never sold with still match that model","file":"lib/spec-lists/ipad.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"The year of purchase is read as the model year","file":"lib/spec-lists/ipad.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"An unrecognised family word turns the title into a basic iPad","file":"lib/spec-lists/ipad.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"A count, age, price or RAM number after the name becomes the generation","file":"lib/spec-lists/ipad.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Common Mongolian and plural wordings for parts and accessories match a device","file":"lib/spec-lists/ipad.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Some clear titles with a price next to the generation give null","file":"lib/spec-lists/ipad.ts"},
{"severity":"LOW","category":"dependency-config","abstract":"The M5 memory source is a live product page that will change","file":"lib/spec-lists/ipad.ts"}
]
```
