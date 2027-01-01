# T009 saved iPhone and Galaxy S lists - typescript-reviewer, round 1

Tree: .claude/worktrees/t009-phone-lists @ a944e1fa49576d6a7a4032171dc5bccb0fcb3aaf
Range: origin/main...HEAD (6 files, +524 -2). Every result below comes from running `matchModel` at this commit, unless marked as not run.

No CRITICAL and no HIGH. Five MEDIUM, one LOW group. All 31 saved real titles that name a Galaxy S give the right model, and all other saved real titles give null.

## HIGH

None.

## MEDIUM

### 1. A price range whose first number is a model number gives that model - lib/spec-lists/iphone.ts:67, lib/spec-lists/phone-title.ts:33
`NOT_A_MODEL` knows a range only with a hyphen, one or two digits and "сая/мян/k/m". With another sign, or a full price after the hyphen, `PRICE_RE` takes the second half and the first half stays as the model.

| Title | Result | Can also mean |
|---|---|---|
| `iPhone 12/13 сая`, `iPhone 13/14 сая` | `iphone-12`, `iphone-13` | 12 to 13 million, or two models |
| `iPhone 12, 13 сая`, `iPhone 12 13 сая`, `iPhone 12_13 сая` | `iphone-12` | same |
| `iPhone 12-13,000,000₮`, `iPhone 12 - 13,000,000₮` | `iphone-12` | same |
| `iPhone SE 3/3.5 сая` | `iphone-se-2022` | an SE of any generation for 3 to 3.5 million |

`iPhone 12-13 сая`, `iPhone 12 - 13 сая` and `iPhone 12~13 сая` give null, as they should. MEDIUM: unusual forms.
Fix (not tried): let the range part accept `/`, `,`, `_` and a space as well as the hyphen, and a full price of 10 million or more after it. Keep `iPhone 13 1.2 сая` and `iPhone 12 - 650,000₮` working.

### 2. "iPhone SE 3/64GB" gives the 2022 SE, but it can be the 2020 SE with 3 GB RAM - lib/spec-lists/iphone.ts:72
`iPhone SE 3/64GB`, `iPhone SE 3/64`, `iPhone SE 3/128GB` and `iPhone SE (3/64GB)` give `iphone-se-2022` (A15, 4 GB). "3/64GB" is also the RAM/storage form this code reads elsewhere (`PAIR_RE`), and the 2020 SE has 3 GB RAM and 64/128/256 GB (my own knowledge, page not opened). Two possible models must give null. `iPhone SE 3+64GB` and `iPhone SE 3GB/64GB` already give null, so only the "/" is open.
Fix (not tried): after a bare `se 3`, refuse ` ?/ ?` before a storage size. `SE3 64GB`, `SE 3rd gen/64GB` and `SE 2022/64GB` stay.

### 3. PRICE_RE swallows a storage size that speaks against the model - lib/spec-lists/phone-title.ts:33
The branch `\d{3}[., ]\d00` also takes a storage and a short price as one price, so the storage is never checked.

| Title | Result | Written in full |
|---|---|---|
| `iPhone 15 Pro Max 128 900`, `128.900`, `128,500` | `iphone-15-pro-max` | `iPhone 15 Pro Max 128GB` gives null: never sold with 128 GB |

`iPhone 15 Pro Max 128 900 000` gives null, which is right. MEDIUM: needs a bare storage that does not fit the model plus a short price.
Fix (not tried): do not let this branch start with 128, 256 or 512 unless a money word follows or the group after is `000`.

### 4. A price that no phone can have is accepted - lib/spec-lists/phone-title.ts:33, lib/spec-lists/index.ts:16
`iPhone 13 25,000₮`, `iPhone 13 15k`, `iPhone 13 50$`, `Samsung S24 Ultra 25,000₮` and `Samsung S24 Ultra 35к` give the phone. A case or a film is the likely product.
Evidence that shops do this: the saved file cody-2027-01-01.json has accessories whose title is only the device name (an iPad case titled `iPad Pro 12.9"`, MacBook screen films titled `Macbook Air 13.6" M2(2022)`). Those give null today only because the iPad title is unclear and no MacBook list exists. A phone case titled the same way, for example `iPhone 15 Pro`, gives the phone.
UNCONFIRMED part: `matchModel(title)` has no product address and no listing price, so it cannot see this alone. Check in T004 that the caller runs the accessory check with the url (`accessoryVerdictFor(query, title, url)`, as lib/sources/index.ts:35 does) before it trusts `matchModel`. Two of the three saved examples have an address that says "case" or "screen-protector", one does not.
Fix for the title part (not tried): a stated price under about 100,000₮ gives null.

### 5. "зарна" (for sale) gives null, and it is a very common word in ads - lib/spec-lists/phone-title.ts:20
`iPhone 13 128GB зарна`, `iPhone 13 зарна`, `iPhone 13 pro 128gb zarna` give null. The repo's own Facebook fixtures use this form (`iPhone 13 128GB зарна 1.3 сая`, tests/facebook-collect.test.mjs:7), and lib/intake.ts:75 already treats it as an ad word. It is safe (no wrong match), but most ads would show no saved specs.
The iPad test at tests/unit/spec-lists.test.mjs:133 wants null for the same word, so this may be a choice. If it is not: add `зарна` and `zarna` to `COMMON`.

## LOW

### 6. Other clear titles that give null, and one odd "E" form - lib/spec-lists/phone-title.ts:20, lib/spec-lists/iphone.ts:70
- `Apple iPhone Air + Бэлэгтэй` (with a gift) is a real saved shop title and gives null.
- `iPhone 15 Pink 128GB шинэ битүү`, `iPhone 15 плус 128GB`, `iPhone 16 A18`, `iPhone 16 Pro A18`, `Samsung S24 FE Exynos 2400`, `Samsung S24 Ultra 25 000₮`, a title with an emoji, `iPhone 16е` with a Cyrillic "е".
- Wrong the other way, only on invented forms: `iPhone 16 E/SIM`, `iPhone 16 E_SIM`, `iPhone 16 e.sim`, `iPhone 17 E, SIM 256GB` give the 16e / 17e. Allowing any one separator in `e(?![ -]?sim)` closes it.
- `iPhone 17 Duo` gives `iphone-duo`: the "17" in iphone.ts:74 is meant for the Air only, as its comment says.

## Issue items

1. done - `SpecList` and `types.ts` unchanged, `ipad.ts` unchanged, one line in `LISTS` (lib/spec-lists/index.ts:10). One entry or null (index.ts:19). Accessories give null through `isAccessory` (index.ts:17) and through unknown words. Findings 1 to 4 are unusual titles where the one entry can be the wrong one.
2. done - 30 iPhones from the 12 on (iphone.ts:30-60), 24 Galaxy S from the S21 on (galaxy-s.ts). That no model on sale is missing was settled by the second reading, not by me.
3. done - sources and the date 2027-01-01 are in the header of both data files (iphone.ts:5-8, galaxy-s.ts:5-9), and `ramByStorage` has its own url and date. For iPhone screens the header says "the Wikipedia page of each model" without the addresses.
4. done - regions are marked for S21, S21 FE, S22, S23 FE, S24 and S26 (galaxy-s.ts:29-36). A test checks region = more than one chip.
5. done - separate entries, and `S25`, `S25+`, `S25 Ultra`, `S25 FE`, `S25 Edge` each find their own.
6. done - checked by the test "every value has the one written form".
Out of scope: nothing.

Last commit: in tests/unit/spec-lists.test.mjs only the string "iPhone Air" left one list. Nothing else changed there. "iPhone Air" is now tested as a match in the phone tests.

Verdict: WARNING - 5 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t009-phone-lists @ a944e1fa49576d6a7a4032171dc5bccb0fcb3aaf

## Coverage
Checked: all 6 changed files, lib/accessories.ts, types.ts, the matching half of ipad.ts, the spec sections T003 and T009, the second reading. About 300 hand-written titles (prices, two products, older iPhones, other Galaxy lines, monitors, chips, memory pairs, warranty, SIM, Cyrillic). About 1.27 million generated titles of two different models in one text: they gave 356 different matching patterns. 208 are a two-digit number plus "сая" (finding 1, or a price), the other 148 I read: `12/256GB` taken as RAM and storage, "iPhone 17 Air" and "iPhone 17 Duo". 59 real phone titles and 131 real titles of other groups (none of those gives a phone). Speed on this Mac: 0.006 ms for a normal title, 0.13 ms for the worst of 390 hostile titles of 400 characters. `tsc --noEmit` clean, `eslint` clean. No phone numbers, ad links or seller names seen in the diff.
Not verified:
- Spec values: I opened no source page. The second reading was taken as given, and no cell looked wrong to me. I have no own knowledge of the iPhone 18 Pro, iPhone Duo and Galaxy S26 values.
- No real iPhone phone ads were available (the saved files hold three iPhone titles, two of them accessories), so how often sellers write the forms in findings 1 to 5 is not known.
- Speed on Cloudflare Workers was not measured, only on this Mac.
- `npm run build` and the rendered-html test were not run. There is no PR for this branch yet, so no CI result or merge state was seen.
- Nothing calls `matchModel` yet, so the accessory check by product address (finding 4) can only be checked in T004.
- None of the suggested fixes was tried.
Issue: T009 - 6 items: 6 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean · unrecorded-failure-outcome → n/a (pure functions) · leaver-keeps-access → n/a (no identity) · unverified-dependency-contract → n/a (no dependency) · pattern-scan-over-bytes → n/a (titles only) · outside-service-rule → n/a (no outside call) · assumptions about real input → findings 1 to 4
Real input: one title = one model · added a second number with a price word (`iPhone 12/13 сая`) and a title that is only the device name (saved accessories do this) · the first gives the iPhone 12, the second gives the phone
Tests: run (99 pass, `npm run test:unit`)

```qri-v1
[
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A price range written without a plain hyphen turns its first number into an iPhone model","file":"lib/spec-lists/iphone.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"SE 3/64GB gives the 2022 model although it can be the 2020 model with 3 GB RAM","file":"lib/spec-lists/iphone.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"The price pattern swallows a storage size that contradicts the matched model","file":"lib/spec-lists/phone-title.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A title with an accessory-level price still matches the phone it names","file":"lib/spec-lists/phone-title.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"The very common ad word for sale makes a clear phone title give null","file":"lib/spec-lists/phone-title.ts"},
  {"severity":"LOW","category":"matching-correctness","abstract":"Several clear titles give null and separated E SIM wording gives the e model","file":"lib/spec-lists/phone-title.ts"}
]
```
