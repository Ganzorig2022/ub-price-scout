# T010 saved MacBook list - typescript-reviewer, round 1

Tree: .claude/worktrees/t010-macbook-list @ d2df210092ba602a7bb7dd56203fdd4732934a5f
Range: origin/main...HEAD (5 files, +429 -27). Every result below comes from running `matchModel` at this commit. No fix below was tried.

No CRITICAL and no HIGH. Six MEDIUM, one LOW group. All 38 saved real titles that name a MacBook give the right model (35) or a correct null (3). No phone or iPad title changed.

## HIGH

None.

## MEDIUM

### 1. A core count 14 before a comma, a space or "|" is read as 14 inch - lib/spec-lists/macbook.ts:120
`NOT_A_SIZE` knows "14/20 core" and "14-20 core" only. Every 16" M4 Pro has 14 CPU and 20 GPU cores, so its core count gives the 14" model.

| Title | Result | Can also mean |
|---|---|---|
| `MacBook Pro M4 Pro 14, 20 core GPU 24GB 512GB` | `macbook-pro-14-m4-pro` | the 16" (14 and 20 cores) |
| `MacBook Pro M4 Pro 14 20 core`, `14 \| 20 core` | `macbook-pro-14-m4-pro` | same |
| `MacBook Pro M3 Max 14, 30C 36GB 1TB` | `macbook-pro-14-m3-max` | the 16" (14 and 30 cores) |
| `MacBook Pro M4 Max 14, 32 core GPU 36GB 1TB` | `macbook-pro-14-m4-max` | the 16" (14 and 32 cores) |

Found by writing all true configurations in 19 forms (74,404 titles): these were the only wrong models (6 patterns).
Fix: let the range part of `NOT_A_SIZE` also accept `,`, `|` and a space before a core count. Keep `M4 Pro 14 12-core CPU` (a count with its own "CPU") working if possible, else null is fine.

### 2. "M4" or "M5" with 24GB can be a shortened "M4 Pro" or "M5 Pro" - lib/spec-lists/macbook.ts:178
The comment there says sellers shorten "M1 Pro" to "M1", but the guard works only without a size. With "14" written, the plain chip wins:
- `MacBook Pro 14 M4 24GB 512GB`, `MacBook Pro 14 M4 24/512`, `MacBook Pro 14 M4 24GB 1TB` give `macbook-pro-14-m4`. 24 GB is the smallest RAM of the M4 Pro.
- `MacBook Pro 14 M5 24GB 1TB` gives `macbook-pro-14-m5`. 24 GB / 1 TB is the smallest M5 Pro.

The title does say M4, so the result is the most direct reading. That is why this is MEDIUM and not HIGH. M1, M2 and M3 are safe: no plain 14" M1 or M2 exists, and 18 / 36 GB is not sold with the plain M3.
UNCONFIRMED: how often sellers leave out "Pro" when they write the size. The saved files hold no MacBook Pro title with a chip. Check on real Facebook or Unegui ads.
Fix: for a plain M4 or M5 14", give null when the RAM is 24 GB and no core count is written. `10-core` proves the plain chip.

### 3. A RAM of 16 before the storage is read as 16 inch with some signs between - lib/spec-lists/macbook.ts:123
`BARE_16_RE` refuses `16 512`, `16, 512`, `16/512`, `16 | 512`, `16 - 512`. It does not know the other signs of `SEPARATOR_RE`, more than three signs, or a word between.
`MacBook Pro 16 • 512 M1 Pro`, `16:512`, `16 * 512`, `16 _ 512`, `16  --  - 512` and `MacBook Pro 16 storage 512 M1 Pro` give `macbook-pro-16-m1-pro`. The same title with "/" gives null.
Fix: use the sign set of `SEPARATOR_RE` in the lookahead, and add `storage` next to `ssd`.

### 4. A price range whose first number is 13, 14 or 15 gives a size - lib/spec-lists/macbook.ts:120
`MacBook Air M2 13-15,000,000₮`, `MacBook Air M3 13 - 15,000,000₮`, `MacBook Air M3 13, 15 сая`, `13 15 сая` and `13_15 сая` give the 13" Air. `13-15 сая`, `13/15 сая` and `13~15 сая` give null, as they should. Same kind as T009 finding 1, now with a size in place of a model number. Some of these can also mean "13 inch, 15 million".
Fix: let `NOT_A_SIZE` also refuse a hyphen without spaces before a full price of 10 million or more, and `,` or `_` before "сая".

### 5. Model numbers of other MacBooks are accepted - lib/spec-lists/macbook.ts:128
The shape `a\d{4}` passes without a look at the model:
- `MacBook Air 13 M1 A2179` gives the M1 Air. From my own knowledge A2179 is the Intel Air of 2020 and A2337 the M1 (page not opened).
- `MacBook Air 13 M1 A2337 A2179 A1932`, `MacBook Air 13 M3 A2681 A3113` and `MacBook Pro 14 M1 Pro A2442 A2779` give one model. A list of several A-numbers is how a part or a case for several models is titled.
- `m[b-df-hj-np-z]...` also takes `MX500`, an SSD: `MacBook Air 13 M1 MX500 1TB` gives the M1 Air.

Fix: two different A-numbers in one title give null. Better: save the A-number per model and compare it. `MX500` needs its own refusal.

### 6. "M4 Pro 16" gives null while "M4 Pro 14" works - lib/spec-lists/macbook.ts:123
`MacBook Pro M4 Pro 16 24GB 512GB`, `MacBook Pro M1 Max 16 32GB`, `MacBook Pro M1 Pro 16` and `MacBook Pro 2021 16 M1 Pro` give null. The same titles with 14 match. Safe, but it is a very common word order, and it hides most 16" models written without "inch".
For M1 Pro and M2 Pro the null is right, 16 can be the RAM. M1 Max, M2 Max and every M3, M4 and M5 Pro or Max were never sold with 16 GB, so there 16 can only be the size.
Fix: accept a bare 16 after the chip when no model of that chip has 16 GB RAM, and keep the price and core checks of `NOT_A_SIZE`.

## LOW

### 7. Other clear titles that give null, and small oddities
- Null on clear titles: `MacBook Air M2 2022 8GB 256GB` (the year leaves only the 13", macbook.ts:180), `MacBook Pro (14-inch, M3 Pro, Nov 2023)` (Apple's own name), `Macbook air m1 2020 он` / `оны`, `MacBook Air 13.3" M4 16GB 256GB`, `MacBook Neo A18`, `MacBook Air 13 M1 8/16GB`, and anything with `зарна` (same as T009 finding 5).
- `4K`, `5K`, `8K` are read as a price (phone-title.ts:38, `\d{1,4}[kк]`): `MacBook Air M1 4K` gives the M1 Air. Old behaviour of the phone reader, now reached by laptops, where 4K can be a monitor.
- `MacBook Pro 14 M3 Max 512 900` matches although 512 GB is not in the list for it. Same cause as T009 finding 3 (phone-title.ts:38), not repeated as a new finding.
- `LCD_RE` (macbook.ts:126) fits every model that is not PROLED: `MacBook Pro 13 M1 Liquid Retina XDR` and `MacBook Air 13 M3 mini-LED` match, but only the 14" and 16" have that display. Invented titles.

## Issue check

1. done - `SpecList` used as it is, one line in `LISTS` (index.ts:11), one entry or null (index.ts:20, macbook.ts:182). iPad and phone lists behave as before: 600,000 generated phone and iPad titles, old against new, 174,476 of them matched, 0 different. All 147 unique saved real titles: no difference except new MacBook matches. Findings 1 to 5 are unusual titles where the one entry can be the wrong one.
2. done - 40 models, M1 (2020) to M6 (2026), macbook.ts:48-103. That no model is missing was settled by the second reading, not by me.
3. done - `ram` is a min and max (macbook.ts:36). The matcher returns only the list entry and does not touch a stated RAM. A stated RAM never sold with the model gives null.
4. done - page numbers stand above the entries, the url form and the date 2027-01-01 in the header (macbook.ts:4-11). The left-out 512 GB of the 16" M1 Max and the M2 Max is explained there.
5. done - checked by the test "every value has the one written form".
Out of scope: nothing.

Last commit d2df210: in tests/unit/spec-lists.test.mjs only the string `'Macbook Air 13.6" M2(2022)'` left one list. Nothing else changed there. The title is now tested as a match at tests/unit/spec-lists-macbook.test.mjs:86.

Verdict: WARNING - 6 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t010-macbook-list @ d2df210092ba602a7bb7dd56203fdd4732934a5f

## Coverage
Checked: all 5 changed files, lib/accessories.ts, spec sections T003, T009, T010 and T004, the T009 review. About 245 hand-written titles (Intel, chips, sizes, years, cores, memory, prices, two products, parts, Cyrillic and mixed letters, other Apple products, order numbers). 74,404 titles of true configurations in 19 written forms (6 wrong patterns, all finding 1). 83,592 titles with two sizes or two chips (no wrong match). About 190 single extra words before and after four names. 600,000 phone and iPad titles, old against new (0 different). 147 unique real titles. Speed on this Mac: 0.007 ms for a normal title, 0.20 ms for the worst of 468 hostile titles of 400 characters. `tsc --noEmit` clean, eslint on lib and tests/unit clean. No seller names, phone numbers or ad links seen in the diff.
Not verified:
- Spec values: I opened no source page and checked no cell. The second reading was taken as given, and no cell looked wrong to me. I have no own knowledge of the M5 Pro / Max PROLED, M6 and MacBook Neo values.
- No real MacBook Pro title with a chip and no Facebook or Unegui ad was in the saved files, so how often sellers write the forms in findings 1 to 6 is not known.
- Speed on Cloudflare Workers was not measured, only on this Mac.
- `npm run build` and the rendered-html test were not run. There is no PR for this branch yet, so no CI result or merge state was seen.
- `matchModel` has no caller outside lib/spec-lists yet, so the accessory check by address and price (T004) could not be checked.
Issue: T010 - 5 items: 5 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a (pure functions, no writes) | leaver-keeps-access → n/a (no identities) | unverified-dependency-contract → n/a (no dependency) | pattern-scan-over-bytes → n/a (text titles only) | outside-service-rule → n/a (no outside call) | Assumptions About Real Input → findings 1 to 5
Real input: n/a - no record stream, one title gives one answer. The same idea on a title (one extra number beside the chip) is findings 1 and 4.
Tests: run (113 pass, `npm run test:unit`)

```qri-v1
[
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A core count of fourteen before a comma or space is read as a fourteen inch screen.","file":"lib/spec-lists/macbook.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A shortened M4 Pro or M5 Pro title with 24 GB gives the plain chip model.","file":"lib/spec-lists/macbook.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A RAM size of sixteen before the storage is read as sixteen inch with some separators.","file":"lib/spec-lists/macbook.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"The first number of some price ranges is read as the screen size.","file":"lib/spec-lists/macbook.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"Model numbers of other MacBooks and lists of several model numbers are accepted.","file":"lib/spec-lists/macbook.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A bare sixteen after the chip gives null even when it can only be the size.","file":"lib/spec-lists/macbook.ts"},
  {"severity":"LOW","category":"matching-correctness","abstract":"Several clear title forms give null and a few contradicting words are accepted.","file":"lib/spec-lists/macbook.ts"}
]
```
