# T003 saved iPad list and matchModel - typescript-reviewer, round 3

Tree: .claude/worktrees/t003-ipad-list @ eabafd90d701daef3445c6c551b7a48c0df1579a
Range: origin/main...HEAD (4 files, +804), new since round 2: 5047e60..eabafd9 (2 files). All results come from running `matchModel` at this commit, next to the same code at 5047e60.

No HIGH is left. The round 2 HIGH is fixed, and all titles named in the other four findings now give null. Three MEDIUM findings are left, all on contrived titles. The 39 real titles that matched before match the same models now.

## Round 2 findings

| # | Status | What I ran |
|---|---|---|
| 1 price cuts the screen size | fixed | all 7 titles and 15 variants (no currency sign, comma decimals, `10.9`, `1.1 сая`, ...) give null. 2,044,224 generated titles (name + size or number + storage + price) hold no case where a decimal size becomes a generation |
| 2 spare parts in English | fixed | all 8 titles give null |
| 3 percent and plus | fixed | all titles give null, also `iPad 5%` and `iPad 5 +` |
| 4 price range | fixed for the two titles | other ways to write it still match, see finding 2 |
| 5 "11 inch" without proof | fixed for the two titles | also null for `iPad 11" 256GB`, `iPad 11-inch 128GB Wi-Fi`. A year still counts as proof, see finding 3 |

## HIGH

None.

## MEDIUM

### 1. A price with spaces still takes the number before it, when that number says the model is wrong - lib/spec-lists/ipad.ts:189
The first branch reads `128 950 000` as one price of 128 million. The storage is gone, so it can no longer speak against the model. The same happens to a size written as `10 2`.

| Title | Result | Without the price |
|---|---|---|
| `iPad 2021 128 950 000₮` | `ipad-9` | null (the iPad 9 has 64 and 256 GB only) |
| `iPad 2022 128 950 000₮` | `ipad-10` | null (64 and 256 GB only) |
| `iPad Air 2022 128 950 000₮` | `ipad-air-5` | null (64 and 256 GB only) |
| `iPad 10 2 650 000₮`, `iPad 10-2 650 000₮` | `ipad-10` | `iPad 10 2 64GB` gives null |
| `iPad 9 7 350 000₮` | `ipad-9` | 9.7" is never the 9th gen |
| `iPad mini 8 3 950 000₮` | `ipad-mini-a20-pro` | 8.3" is the mini 6 or 7 |

Old code gives the same results. It is MEDIUM because each title needs a bare storage that does not fit the named model, or a size without its point. With "GB" (`iPad 2021 128GB 950 000₮`) the answer is null.
Fix (not tried): a spaced price whose first group is a storage size is unexplained, or its first group is also read as storage. For `10 2`, `10 5`, `10 9`, `9 7`, `8 3`, `7 9` right before ` ddd ddd`: unexplained.

### 2. Price ranges and two products in other wordings still give one model - lib/spec-lists/ipad.ts:191
`PRICE_RANGE_RE` knows only the hyphen, and only up to four digits after it.

| Title | Result | Meaning |
|---|---|---|
| `iPad Air 5~6 сая`, `iPad Air 5/6 сая`, `iPad Air 5_6 сая` | `ipad-air-5` | an Air for 5 to 6 million |
| `iPad Air 5-6,500,000₮` | `ipad-air-5` | same |
| `iPad mini 5-600,000₮`, `iPad Air 4-500,000₮` | `ipad-mini-5`, `ipad-air-4` | can be 500 to 600 thousand. These were null before this commit: the removed range part took both numbers |
| `iPad 64GB 650k, Air 5 64GB 950k`, `iPad 64GB 650,000₮, mini 5 550,000₮` | `ipad-air-5`, `ipad-mini-5` | two products, the first without a number |

`iPad 9 - 650,000₮` (with spaces) giving `ipad-9` is right and should stay.
Fix (not tried): allow `~`, `/` and `_` in the range pattern; treat a hyphen without spaces before a full price as unclear; two prices in one title are unexplained.

### 3. UNCONFIRMED - the year 2025 does not prove the basic iPad - lib/spec-lists/ipad.ts:303
`iPad 11 inch 2025 256GB` and `iPad 2025 11 инч 256GB` give `ipad-a16`. The list itself has three 11" iPads of 2025: the A16, the Air M3 and the Pro M5, and all three were sold with 256 GB. The new rule exists because sellers may leave out "Pro" or "Air", and the year does not help there. The chip and "11th gen" are real proof. The test file names `iPad 11 inch 2025` as a wanted match, so this is a choice.
Same shape: `iPad 10.9 2022 64GB` gives `ipad-10`, and the Air 5 is also 10.9", 2022, 64 GB.
Check: in Facebook or Unegui titles, count "iPad 11 2025" without "Pro", "Air" or "A16" and see which device it is. If some are a Pro or an Air, count only chips and numbers as proof.

## LOW

### 4. Clear titles that give null - lib/spec-lists/ipad.ts:172, :189, :191, :206
Safe, only less is shown. No saved real title is hit.
- New: a bare storage before a hyphen and a short price reads as a range: `iPad 9 64 - 650k`, `iPad mini 6 - 64 - 900k`, `iPad Pro 11 - 2021 - 128 - 1.9 сая`. With "GB" it works.
- New: `iPad 9 Touch ID 64GB`, `iPad Pro 11 M2 Face ID 128GB`, `Apple iPad Air 11-inch Liquid Retina M3 128GB`, `Apple iPad Pro 11 M4 OLED 256GB`. This is the price of finding 2 of round 2 and a fair trade.
- New: `iPad Air 5 + 64GB`, `iPad mini 6 + cellular 64GB`.
- Old: a price under one million with spaces after "GB": `iPad 9 64GB 650 000₮`, `iPad Air 5 64GB 950 000₮`. Only `000₮` is taken and `650` stays. This is a common way to write a price, so it is the most useful one to fix.

## Task items

1. done - 46 entries, 36 generations, ten with two sizes, 46 unique ids (counted by script).
2. done - all fields present in all 46; every `ramByStorage` has a url and a date. Values not checked again, as the brief asked.
3. done - not changed since round 2.
4. done - one entry or null. Findings 1 to 3 are contrived titles where the one entry can be the wrong one.
5. done - accessories and the spare part titles of round 2 give null.
6. done - a new group is one line in `LISTS`, `matchModel` keeps its signature.
7. done - no used price, no private data, no Mac path in the diff.

Verdict: WARNING - 3 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t003-ipad-list @ eabafd90d701daef3445c6c551b7a48c0df1579a

## Coverage

Checked: the diff 5047e60..eabafd9, the whole matcher, lib/spec-lists/index.ts, types.ts and lib/accessories.ts; the titles of the round 2 tables and about 200 of my own, on the old and the new code; 2,044,224 generated titles, where 71 name, size and storage combinations give a model only because a price was added, all of them finding 1; 193 real titles, 56 with "iPad": 39 match, 0 differences from round 2, 0 matches on other products; speed at 400 characters with 5,512 repeated patterns (worst average 0.29 ms); the two new patterns alone on 20,000 characters (none over 2 ms).
Not verified: tsc, lint and the full test run (not run, as the brief asked).
Not verified: how often the titles of findings 1 to 4 occur; there are no Facebook or Unegui titles in the saved samples.
Not verified: speed on a real Cloudflare Worker, only on this Mac with Node.
Not verified: the callers of matchModel, none are in this diff (T004, T006).
Not verified: the list values and storage sizes, not checked again in this round, as the brief asked.
Issue: T003 - 7 items: 7 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean · unrecorded-failure-outcome → n/a · leaver-keeps-access → n/a · unverified-dependency-contract → n/a · pattern-scan-over-bytes → n/a · outside-service-rule → n/a · Assumptions About Real Input → findings 1, 2, 3
Real input: the number, year or size next to the name decides the model · one spaced price added after a bare storage ("iPad 2021 128" + "950 000₮") · the title flips from null to ipad-9
Tests: tests/unit/spec-lists.test.mjs run alone (28 pass, 0 fail)

```qri-v1
[
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A spaced price swallows the storage or size that contradicts the model","file":"lib/spec-lists/ipad.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Price ranges and two products in other wordings still return one model","file":"lib/spec-lists/ipad.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Unconfirmed: the year 2025 counts as proof of the basic iPad","file":"lib/spec-lists/ipad.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Some clear titles with spaced prices or screen words give null","file":"lib/spec-lists/ipad.ts"}
]
```
