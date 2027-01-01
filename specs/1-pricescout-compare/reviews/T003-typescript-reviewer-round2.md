# T003 saved iPad list and matchModel - typescript-reviewer, round 2

Tree: .claude/worktrees/t003-ipad-list @ 5047e601dc745a161f98f0d0d01f90c2e618ac3e
Range: origin/main...HEAD (4 files, +751), new since round 1: f814d63..5047e60 (3 files). All results come from running `matchModel` at this commit.

All round 1 findings that had to be fixed are fixed, and the list is correct. One HIGH is left: a price written with spaces cuts the screen size in two, and the first half becomes the generation. Round 1 missed it: the old commit gives the same wrong results. The fix is a few characters in one pattern.

## Round 1 findings

| # | Status | What I ran |
|---|---|---|
| 1 impossible storage sizes | fixed | all 6 titles of the table and 8 of my own (`iPad mini 2021 128GB`, `iPad mini 3 32GB`, `iPad Pro 11 2018 128GB`, ...) give null |
| 2 purchase year | fixed | all 5 titles and 7 of my own (`2022 ond avsan`, `2022 оны`, `2022.05`, `2022/05`, ...) give null |
| 3 unknown family word | fixed | all 7 titles and 8 of my own (`proo`, `pr0`, `A1r`, `mnii`, Cyrillic а inside "iPad", ...) give null |
| 4 count, age, price, RAM | fixed | all 11 titles and my variants in words give null. The percent sign is a new gap, see finding 3 |
| 5 parts and accessories | fixed for every title in the table | wordings made only of known words still match, see finding 2 |
| 7 M5 RAM source | fixed | 125406 and 125407 are the fixed Tech Specs pages of the 11" and 13" M5. Both say 12GB for 256GB or 512GB and 16GB for 1TB or 2TB |

## HIGH

### 1. A price with spaces takes the decimals of the screen size, and the rest is read as the generation - lib/spec-lists/ipad.ts:189
The first branch of `PRICE_RE` starts with `(?<!\d)`, so it can start after a decimal point. In `10.2 650 000₮` it takes `2 650 000₮`. What is left is `iPad 10.`, which is then the 10th generation.

| Title | Result | Without the price | Why it is wrong |
|---|---|---|---|
| `iPad 10.2 650 000₮` | `ipad-10` | null | 10.2" is the 7th, 8th or 9th gen |
| `iPad 10.2 650 000₮ 64GB` | `ipad-10` | null | same |
| `Шинэ iPad 10.2 890 000 төг` | `ipad-10` | null | same |
| `iPad 9.7 350 000₮` | `ipad-9` | null | 9.7" is the 1st to 6th gen, never the 9th |
| `iPad mini 8.3 950 000₮` | `ipad-mini-a20-pro` | null | 8.3" is the mini 6 or 7. The result is the 2026 model with 12 GB RAM |
| `iPad mini 7.9 350 000₮` | `ipad-mini-a17-pro` | null | 7.9" is the mini 1 to 5 |
| `iPad 9.7 128 350 000₮` | `ipad-9` | null | the price takes the storage too |

It needs a price under one million, grouped with spaces, right after the size. That is the normal price of these older models.
Fix: use the same start as the other patterns, `(?<!\d|\d[.,])`. I tried it on a scratch copy together with the word removal of finding 2: the titles above that I ran again give null, `iPad mini 5 690,000₮` and `iPad Air 5 1 290 000₮` still match, all 24 tests pass, and the same 39 real titles match. Add these titles as tests: no test has a decimal size right before a price.

## MEDIUM

### 2. Spare parts whose words are all in the known list match the device - lib/spec-lists/ipad.ts:172
`iPad 9 display`, `iPad 9 touch`, `iPad 9 touch black original`, `iPad 9 touch цагаан`, `iPad 9 Touch ID`, `iPad mini 5 touch display original`, `Display iPad Air 4`, `iPad Air 4 OLED` all return the device. "display" and "touch" are how parts shops name a screen and a digitizer. The Mongolian forms "дэлгэц" and "тач" give null already, so the two languages do not agree.
Fix: remove `display`, `touch`, `id`, `face`, `liquid`, `oled` from `WORDS`. None of the saved iPad titles uses them: on the scratch copy the count stays at 39 matches. "usb", "c" and "a" can stay: I found no wrong model through them.

### 3. A percent after the name is the generation - lib/spec-lists/ipad.ts:273 and :277
`iPad 10%`, `iPad -10%`, `iPad -10% 64GB` give `ipad-10`, `iPad Air -5%` gives `ipad-air-5`, `iPad mini -5% 64GB` gives `ipad-mini-5`. Line 277 checks words and digits only, so a "%" next to a number is not seen. `iPad 10%` was null before the fix pass. `iPad 5+` gives `ipad-5` for the same reason. With any word like "хямдрал" or "off" the title gives null, so only bare titles are hit.
Fix: a bare number followed by `%` or `+` is unexplained.

### 4. A price range takes the generation of one product, and the other product is returned - lib/spec-lists/ipad.ts:189
The optional part `N - ` before the price reads `9 - 650,000₮` as one price. `iPad 9 - 650,000₮ 10 gen 950,000₮` gives `ipad-10`, and `iPad Air 4 - 900k, Air 5 1.2сая` gives `ipad-air-5`. Both titles sell two iPads, so the answer must be null.
Fix: when the taken range starts right after the name, mark the title as unexplained.

### 5. UNCONFIRMED - "iPad 11 inch" without a family word is always the A16 - lib/spec-lists/ipad.ts:272
`iPad 11 inch 256GB` and `iPad 11 инч 128GB` give `ipad-a16`. From 2018 to 2024 an 11" iPad was a Pro (or an Air M2). If a seller leaves out "Pro" or "Air", the page shows the wrong chip, RAM and year. This is a choice in the code, not a slip, and round 1 did not name it. The saved titles hold no such case: the two real basic ones also say "11th gen, A16".
Check: count Facebook or Unegui titles with "iPad 11" and no "Pro", "Air" or "A16". If they exist, ask for "11th gen" or "A16" as well.

## Task items

1. done - 36 generations, 46 entries, ten generations with two sizes, ids unique.
2. done - all fields present; `ramByStorage` has url and date; storage range equals the first and last of `storageSizes`.
3. done - one written form in all entries.
4. done - one entry or null; `iPad Air 10.9 256GB` gives null. Findings 1, 3 and 4 are titles where the one entry is the wrong one.
5. done for accessories. The gap for spare parts is finding 2, rated by the scale in the brief.
6. done - `storageSizes` is optional in the shared type, a new group is one line in `LISTS`, `matchModel` keeps its signature.
7. done - no used price, no private data, no Mac path in the diff.

## Data check

`storageSizes`, all 46 entries: read against the storage rows in the source text of Wikipedia "List of iPad models", with the column heads of each table. 0 differences.
Apple Tech Specs pages for iPad 1, 8, 9, 10, Air 5, Air 11 M2, mini 6 and both M5 Pro: same sizes.
ipad-reading-b.json, my own script, paired by family, year, screen and chip: 46 of 46 found, 92 storage min and max values compared, 0 differences.

Verdict: BLOCK - 1 HIGH
Reviewed: .claude/worktrees/t003-ipad-list @ 5047e601dc745a161f98f0d0d01f90c2e618ac3e

## Coverage

Checked: the full diff; lib/accessories.ts; all titles of the round 1 tables for findings 1 to 5 except the plurals "cables", "stands" and "protectors", which the test file covers; about 150 titles of my own; 37,152 generated titles (a title plus one token that says nothing about the model, such as a price, "Wi-Fi 6", "120 Hz" or a colour), which found finding 1; 193 real titles, 56 of them iPads: 39 match, all 39 right, 0 matches on other products; speed at 400 characters with 46 repeated units (worst average 0.09 ms) and 6000 random mixes (one single run of 7.4 ms, 0.002 ms on average when its first 80 characters, repeated to 400, were run 200 times, so not the pattern); the patterns without the limit at 20,000 characters (worst 0.9 ms).
Not verified: tsc, lint and the full test run (not run, as the brief asked; reported as passed at this head).
Not verified: how often the titles of findings 1 to 5 occur; the saved samples hold none, and there are no Facebook or Unegui titles in them.
Not verified: speed on a real Cloudflare Worker, only on this Mac with Node.
Not verified: the callers of matchModel, none exist yet (T004, T006).
Issue: T003 - 7 items: 7 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean · unrecorded-failure-outcome → n/a · leaver-keeps-access → n/a · unverified-dependency-contract → n/a · pattern-scan-over-bytes → n/a · outside-service-rule → n/a · Assumptions About Real Input → findings 1, 3, 4, 5
Real input: the number right after the name decides the model · one price added after the size ("iPad 10.2" + "650 000₮") · the title flips from null to the wrong model
Tests: tests/unit/spec-lists.test.mjs run alone (24 pass, 0 fail)

```qri-v1
[
{"severity":"HIGH","category":"matching-correctness","abstract":"A price grouped with spaces cuts the screen size and leaves a false generation","file":"lib/spec-lists/ipad.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Spare part titles with display or touch wording match the device","file":"lib/spec-lists/ipad.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A percent number after the name is read as the generation","file":"lib/spec-lists/ipad.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A price range hides one of two products and returns the other","file":"lib/spec-lists/ipad.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"Unconfirmed: an 11 inch title without family word always becomes the A16","file":"lib/spec-lists/ipad.ts"}
]
```
