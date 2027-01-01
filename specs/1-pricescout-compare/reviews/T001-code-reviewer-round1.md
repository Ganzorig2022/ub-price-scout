# T001 code review - price range without accessories and Plus models

Range: `origin/main...HEAD` at 02e973f962bc161c1be57c9dca1b6cabec21ee9e. "main" below = the same title run through origin/main. All title results come from `toListings` with the given query. The titles in the findings are my own, in the style sellers use: none of them is in the saved samples.

## Issue check

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Keyboard sold for an iPad is not exact | done | lib/accessories.ts:23-46; the 3 Magic Keyboard titles in the samples are dropped, 2 of them by this change |
| 2 | Device sold with a keyboard stays | partly | the quoted titles stay, close variants disappear: finding 1 |
| 3 | "цүнх" is an accessory word | done | lib/accessories.ts:8; "COTECi iPad, Tablet ны цүнх" is dropped. Side effect: finding 3 |
| 4 | Glued "+" = Plus | done | lib/matching.ts:27,54-64; all 12 sample titles with S25+/S26+/A9+/S10+ get "plus". Side effect: finding 4 |
| 5 | Memory pair and Wi-Fi + Cellular are no Plus | done | lib/matching.ts:56-61; no such sample title changed its tokens |
| 6 | tests/unit/ files run without a package.json edit | done | package.json:15; the quoted glob ran 2 of 2 files in a scratch folder on Node 22.23.5; the 3 old files are still listed |
| 7 | Rule in lib/accessories.ts, usable with a title alone | done | lib/accessories.ts:42, `url` is optional |

## Findings

[HIGH] 1. issue item 2 not done: devices sold with a keyboard disappear from the results
File: lib/accessories.ts:12, 20, 31-38
Issue: for a tablet, `keyboardRole` keeps the device only when memory stands BEFORE the word "keyboard", or a joining word is right next to it. Otherwise it returns "sold" and the listing is dropped completely. All of these were "exact" on main and are gone now:
  a. `surface` is in TABLET_RE, so a Surface Laptop is read as a tablet: "Microsoft Surface Laptop 5 13.5 inch i5 Backlit Keyboard", "Microsoft Surface Laptop Go, English Keyboard, 8GB 128GB". This is the "laptop, Backlit Keyboard" case of item 2.
  b. Memory after the keyboard is ignored when the device comes first: "iPad Air 11 M3 Magic Keyboard 128GB", "Huawei MatePad 11.5 S Smart Keyboard, 8GB, 256GB".
  c. The normal Mongolian order "with a keyboard, <device>": "Magic Keyboard-тай iPad Pro 11 M2", "Magic Keyboard бэлэгтэй iPad Pro 11 M4", "Keyboard-той Samsung Galaxy Tab S9". JOINED_AFTER_RE is tested only when the device comes first.
  d. "iPad Pro 11 M2 Magic Keyboard дагалдана" (comes with): the word is not in JOINED_AFTER_RE.

  if (deviceFirst && (JOINED_BEFORE_RE.test(before) || JOINED_AFTER_RE.test(after))) return "included";
  if (deviceFirst) return tabletFirst ? "sold" : "included";

Failure: query "Microsoft Surface Laptop 5", one shop title as in (a) at 3,900,000. main: range 3,900,000. HEAD: no range and no near listing.
Why no guard catches it: `toListings` does `continue` on an accessory before it matches, so the listing is not even shown as "near".
Fix: read `surface laptop|surface book` as a laptop before the tablet test. Test DEVICE_SPEC_RE on `after` too when the device is first and no "for" stands between. Test JOINED_AFTER_RE whatever the order. Add "дагалдана". Add these titles to the "stays" test.

[MEDIUM] 2. A search for a keyboard turns the whole accessory filter off
File: lib/accessories.ts:49-52
Issue: `asksForAccessory` is true for any query with a lone "keyboard", and then `looksLikeAccessory` skips ACCESSORY_RE and BAG_RE too. On main these were dropped, now they are "exact": query "Apple Magic Keyboard" with "Apple Magic Keyboard silicone cover", "Logitech MX Keys Keyboard" with "... Carrying Case", "Keychron K2 keyboard" with "... Cable".
Run through `summarize`: one real keyboard at 450,000 plus a cover at 35,000 gives low 450,000 on main and 35,000 at HEAD. With three or more exact listings the outlier rule in lib/report.ts removes the cover, so this is MEDIUM and not HIGH.
Fix: a keyboard query should switch off only the keyboard rule. Keep ACCESSORY_RE and BAG_RE active unless the query matches them itself.

[MEDIUM] 3. A laptop sold with a gift bag is dropped in most ways of writing it
File: lib/accessories.ts:8
Issue: only "+ цүнх", "цүнхтэй" and "цүнх бэлэг" are protected. Exact on main, gone now (query "Lenovo IdeaPad 3"): "Lenovo IdeaPad 3 15.6 цүнх дагалдана", "... + үнэгүй цүнх", "... + mouse, цүнх", "... Бэлэг: цүнх", "... (цүнх, хулгана бэлгэнд)".
Fix: treat the bag as included when a device spec or a laptop name stands before it together with "+", "бэлэг/бэлг", "үнэгүй", "дагалд" or "хамт" anywhere near it. A bag title puts the device next to "ны/ний/-д зориулсан цүнх" or after the bag.

[MEDIUM] 4. A "+" that belongs to a standard or a chip reads as a Plus model
File: lib/matching.ts:29
Issue: NOT_A_MODEL misses common tokens of the same shape. "HDR10+" is the important one: it is a normal spec on TVs, monitors, phones and tablets. Exact on main, near now: "Samsung QLED 55 4K HDR10+ Smart TV", "Xiaomi TV A Pro 55 HDR10+", "Samsung Galaxy Tab S9 11 AMOLED HDR10+ 8GB 128GB". The TV alone in the results gives no price range. Same cause: "LPDDR5X+1TB", "LPDDR5+512GB" (`^ddr` does not match `lpddr`), "N100+16GB+500GB", and bundles "PS5+ 2 DualSense".
Fix: add `hdr\d{1,2}`, `(?:lp)?ddr\d[a-z]?`, `n\d{2,3}` and `ps\d` to NOT_A_MODEL, with a test line for each.

## Review Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0     | pass   |
| HIGH     | 1     | block  |
| MEDIUM   | 3     | info   |
| LOW      | 0     | pass   |

## Merge risk
Blast radius: HIGH - every search in every shop goes through both rules, and the later saved lists will too
Complexity: HIGH - ordered text heuristics in two languages, where one word order flips the result
Potential damage: MEDIUM - a wrong or missing price range; no money moves, no stored data changes, a redeploy reverts it

Verdict: BLOCK - 1 HIGH issue
Reviewed: .claude/worktrees/t001-exact-match @ 02e973f962bc161c1be57c9dca1b6cabec21ee9e

## Coverage
Checked: full diff; lib/accessories.ts, lib/matching.ts, lib/report.ts, lib/sources/index.ts (registry part), lib/sources/types.ts, queryVariants in lib/intake.ts, the callers of both rules; old and new code compared on all 193 different titles in outputs/spec-samples and on about 90 own titles; range effect through summarize; timing through productTokens and isAccessory with 31 repeated inputs of 100,000 characters in 4 layouts (slowest 70 ms, tokenizer, first run) and 7 inputs at 50,000/100,000/200,000 characters: growth is linear, tokenizer at most 32 ms and isAccessory at most 1.3 ms at 200,000
Not verified: no live shop search and no run on Cloudflare Workers, timing is from this Mac only
Not verified: how often shops really write the titles in findings 1-4; the saved samples hold none of them
Not verified: npm test, tsc and lint not run by me (passed at this head according to the brief); tests/facebook-collect, tests/price-scale and tests/rendered-html not run
Not verified: opening an old saved report; the diff changes no stored field and no report code, but I opened none
Issue: T001 - 7 items: 6 done, 1 partly, 0 missing, 0 cannot tell · out of scope: 0
Real input: the low end of the range hangs on one exact listing · added one "silicone cover" listing to one real keyboard · low fell from 450,000 to 35,000 (finding 2)
Tests: run (36 pass: tests/unit/matching.test.mjs 6, tests/sources.test.mjs 30)

```qri-v1
[
  {"severity":"HIGH","category":"matching-correctness","abstract":"Tablets and Surface laptops sold with a keyboard are dropped as accessories.","file":"lib/accessories.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A keyboard query disables the whole accessory filter, so covers count as exact.","file":"lib/accessories.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"Laptops sold with a gift bag are dropped in most common phrasings.","file":"lib/accessories.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A plus sign after display standards or chip names reads as a Plus model.","file":"lib/matching.ts"}
]
```
