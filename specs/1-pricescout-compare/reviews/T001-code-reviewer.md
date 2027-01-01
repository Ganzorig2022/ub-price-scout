# T001 code review, round 3 (last) - after the second fix pass

Range: `origin/main...HEAD` at 68c067b807e0a9b5a12d9e4a0e49de232dfbaf2a; second fix pass `4408465..HEAD`.
"main" = the title run through origin/main (a3cabe6), "round 2" = through 4408465, "HEAD" = now. All results come from `toListings`. The titles in the findings are my own, in the style sellers use; the saved samples hold none of them.

## Round 2 findings

| # | Status | Title I ran (round 2 -> HEAD) |
|---|--------|-------------------------------|
| 1 Products with a gift bag dropped unless their name is in a short list | fixed | "Dell Inspiron 15 цүнхтэй", "HP Pavilion 15 + цүнх", "Canon EOS R50 цүнх дагалдана": dropped -> exact. "Asus TUF F15, цүнх бэлэг": dropped -> near (the lead's decision) |
| 2 A "+" in the device name makes bags and keyboards exact | fixed | "Samsung Galaxy Tab S9+ Keyboard", "Samsung Galaxy Tab S9 Plus Keyboard", "Xiaomi Redmi Pad SE 8+256GB цүнх", "iPad Air 11 Wi-Fi + Cellular цүнх", "iPad & Tablet Keyboard": exact -> near. All 8 quoted titles are near. Neighbour wordings that were not quoted: finding 1 below |
| 3 A set that names the keyboard first is dropped | fixed | "Magic Keyboard + iPad Air 11 M2", "Magic Keyboard iPad Air 11 M2 хамт": dropped -> near. Other wordings of the same order: finding 2 below |

"iPad Pro M2 + Magic Keyboard" and "iPad Pro M2+Magic Keyboard" are still exact. 19 titles quoted in round 1 were run again: none is dropped that should stay, none is exact that should not be.

## Issue check

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Keyboard sold for an iPad is not exact | done | lib/accessories.ts:35-58; "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3)" and "keyboard for iPad" are dropped. Edge: finding 1 |
| 2 | Device sold with a keyboard is not dropped | done | lib/accessories.ts:40-51; "iPad Pro M2 with Magic Keyboard" and the Surface Laptop and Dell "Backlit Keyboard" titles are exact as on main. Edge: finding 2 |
| 3 | A bag sold for the product is not exact | done | lib/accessories.ts:12,61-63; the sample "COTECi iPad, Tablet ны цүнх" is exact on main, near now |
| 4 | Glued "+" = Plus | done | lib/matching.ts:27,54-64; "Samsung Galaxy S25+ 256GB" is near for S25 and exact for S25 Plus; "Tab A9+" is near for A9 |
| 5 | Memory pair and Wi-Fi + Cellular are no Plus | done | lib/matching.ts:54-64; "Redmi Note 13 12+128GB", "Redmi 13 8GB+256GB", "iPad Air 11 Wi-Fi + Cellular" are exact |
| 6 | tests/unit/ runs without a package.json edit | done | package.json:15; the quoted glob ran on Node 22.23.5 (engines: >=22.13.0); the 3 old files are still listed |
| 7 | Rule in lib/accessories.ts, title alone | done | lib/accessories.ts:77,82; `url` is optional |

No change outside the items.

## Findings

No CRITICAL or HIGH.

[MEDIUM] 1. A keyboard is still exact when the device name or the radio stands between the joining sign and the word "keyboard" (pre-existing: exact on main too)
File: lib/accessories.ts:25 (used at line 44)
Issue: JOINED_BEFORE_RE accepts up to three words between the joining sign and "keyboard", and does not look at what they are. The new `(?!\s{0,3}cellular)` guard covers only a "+" with a space before it. The glued form goes through the second branch, `\+(?=[a-z])`.
Exact on main, in round 2 and at HEAD:
  query "iPad Air": "iPad Air 11 Wi-Fi+Cellular Magic Keyboard" (with spaces, "Wi-Fi + Cellular", it is near now)
  query "iPad": "iPad 10 Wi-Fi + LTE Magic Keyboard", "Compatible with iPad Bluetooth Keyboard", "Bluetooth Mouse + iPad Keyboard"
Range through `summarize`, query "iPad Air": one tablet at 2,999,000 and one "iPad Air 11 Wi-Fi+Cellular Magic Keyboard" at 990,000 give low 990,000. The outlier rule in lib/report.ts does not help: it needs 3 exact listings and a price under 500,000.
Why MEDIUM: not worse than main, and the titles of item 1 itself pass.
Fix, tried in a scratch copy: do not let those words be cellular, lte or a tablet name:
  /(?:\b(?:with|incl|including|includes|included)\b|w\/|\s\+|\+(?=[a-z]))[\s.:]{0,3}(?:(?!cellular|lte|ipad|matepad|surface|galaxy)[a-z]{1,15}[\s-]{1,3}){0,3}$/i
All four titles become near, low is 2,999,000 again, the "M2 with / + / glued +" titles stay exact, and the 44 tests pass.

[MEDIUM] 2. A tablet is dropped when the joining word stands before a keyboard that is named first, with no memory in the title (new in this diff; rest of round 2 finding 3)
File: lib/accessories.ts:44 and 52
Issue: JOINED_BEFORE_RE is asked only when the device comes first (`deviceFirst && ...`), and line 52 looks only at the text after the keyboard, and only for "+", "&", "with" and "хамт".
Exact on main, dropped at HEAD:
  query "Lenovo Tab P12": "Tablet with Keyboard Lenovo Tab P12", "Таблет + Keyboard Lenovo Tab P12"
  query "iPad Air": "Бэлэг: Keyboard. iPad Air 11 M2", "Keyboard, mouse бэлэг iPad Air 11 M2"
Why MEDIUM and not HIGH: sellers rarely put the keyboard before the tablet, a memory size rescues the title, and none of the 193 sample titles is written so. If shops do write this, it is HIGH on the task's scale: the offer is not shown at all.
Fix, tried in the same scratch copy: on line 52 also answer "unsure" when `JOINED_BEFORE_RE.test(before)` or the title has "бэлэг". All four become near, "Apple Magic Keyboard, iPad Air 11-inch (for M4/M3)" stays dropped, and the 44 tests pass.

Seen, not counted as findings:
- " + цүнх" and "цүнх дагалдана" are exact in any position, so "Mouse + цүнх MacBook Air 13" is exact, as on main. This follows from the lead's decision about the three wordings.
- "iPad Pro 11 and Magic Keyboard" and "iPad Pro 11 & Magic Keyboard" went from exact to near. They are shown, not in the range.

## Review Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0     | pass   |
| HIGH     | 0     | pass   |
| MEDIUM   | 2     | info   |
| LOW      | 0     | pass   |

## Merge risk
Blast radius: HIGH - every listing of every shop goes through both rules, and the later saved lists will too
Complexity: HIGH - ordered text heuristics in two languages, where one sign or one word order flips the result
Potential damage: MEDIUM - a wrong price range or a hidden offer; no stored data changes, a redeploy reverts it

Verdict: WARNING - 2 MEDIUM
Reviewed: .claude/worktrees/t001-exact-match @ 68c067b807e0a9b5a12d9e4a0e49de232dfbaf2a

## Coverage
Checked: the second fix pass in full, and the lib, package.json and tests/unit part of the full task diff; lib/accessories.ts and lib/matching.ts in full, lib/report.ts lines 1-46; main, round 2 and HEAD compared on 193 real titles x 31 queries (5,983 pairs: 31 differ from main, all 31 correct; 4 differ from round 2, all the "COTECi ... цүнх" bag, dropped -> near) and on about 145 own title and address cases; range effect through summarize; timing through accessoryVerdict, accessoryVerdictFor and productTokens with 29 repeated inputs up to 200,000 characters, best of 5 runs: the accessory rules grow in a line with the length, at most 1.5 ms for both calls, the tokenizer at most 11.5 ms (main 3.7 ms on the same input); a search of the added lines for secrets, addresses and local paths: none
Not verified: no live shop search and no run on Cloudflare Workers; timing is from this Mac only
Not verified: how often shops write the titles in findings 1 and 2; the saved samples hold none of them
Not verified: npm test, tsc and lint not run by me (they run in the shared queue, I have no result); tests/facebook-collect, tests/price-scale and tests/rendered-html not run
Not verified: opening an old saved report; the diff changes no stored field and no report code, but I opened none
Not verified: the two suggested fixes ran only in a scratch copy, on 15 titles and the 44 tests, not on the real samples and not timed
Issue: T001 - 7 items: 7 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Real input: the low end of the range hangs on one exact listing · added one "iPad Air 11 Wi-Fi+Cellular Magic Keyboard" listing to one real tablet · low fell from 2,999,000 to 990,000, the same as on main (finding 1)
Tests: run (44 pass: tests/sources.test.mjs 38, tests/unit/matching.test.mjs 6)

```qri-v1
[
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"A keyboard stays exact when the radio or device name follows the joining sign.","file":"lib/accessories.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"Tablets are dropped when a joining word precedes a keyboard that is named first.","file":"lib/accessories.ts"}
]
```
