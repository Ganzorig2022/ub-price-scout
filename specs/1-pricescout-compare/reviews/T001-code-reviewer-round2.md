# T001 code review, round 2 - after the fix pass

Range: `origin/main...HEAD` at 44084659be7d5594656361d4beb93323f131f0a0; fix pass `02e973f..HEAD`.
"main" = the title run through origin/main, "round 1" = through 02e973f, "HEAD" = now. All results come from `toListings`. Titles in the findings are my own, in the style sellers use; the saved samples hold none of them.

## Round 1 findings

| # | Status | Title I ran (round 1 -> HEAD) |
|---|--------|-------------------------------|
| 1 Devices sold with a keyboard disappear | fixed | "Microsoft Surface Laptop 5 13.5 inch i5 Backlit Keyboard": dropped -> exact. All 8 titles are exact |
| 2 A keyboard search turns the whole filter off | fixed | "Apple Magic Keyboard silicone cover": exact -> dropped. Case and cable too |
| 3 A laptop sold with a gift bag is dropped | partly | "Lenovo IdeaPad 3 15.6 цүнх дагалдана": dropped -> exact, the other 4 quoted titles are near. But laptops outside the short name list got worse: finding 1 below |
| 4 "+" of a standard or a chip reads as Plus | fixed | "Samsung QLED 55 4K HDR10+ Smart TV": near -> exact. All 7 titles are exact |

## Issue check

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Keyboard sold for an iPad is not exact | done | lib/accessories.ts:31-48; the sample Magic Keyboard titles are dropped |
| 2 | Device sold with a keyboard stays | done | lib/accessories.ts:36-45; the quoted titles are exact. Edge: finding 3 |
| 3 | "цүнх" is an accessory word | partly | lib/accessories.ts:7,55-67; a "+" in the device name switches the rule off: finding 2 |
| 4 | Glued "+" = Plus | done | lib/matching.ts:27,54-64; S25+, S26+, A9+, S10+ in the samples are near for the normal model |
| 5 | Memory pair and Wi-Fi + Cellular are no Plus | done | lib/matching.ts:54-64; the tests pass |
| 6 | tests/unit/ runs without a package.json edit | done | package.json:15, glob added, the 3 old files still listed |
| 7 | Rule in lib/accessories.ts, title alone | done | lib/accessories.ts:81,86, `url` is optional |

## Findings

[HIGH] 1. Products sold with a gift bag are dropped completely unless their name is in a short list (new in the fix pass)
File: lib/accessories.ts:60-66 (with the list at line 19)
Issue: `bagVerdict` protects a bag only when the title has a TABLET_RE or LAPTOP_RE name, or a memory size. LAPTOP_RE does not know Inspiron, Latitude, Aspire, Nitro, Pavilion, Victus, TUF, Legion, Yoga, and no camera or console. For those even the directly joined forms now return "yes":

  const deviceBefore = TABLET_RE.test(before) || LAPTOP_RE.test(before) || DEVICE_SPEC_RE.test(before);
  if (deviceBefore && (BAG_ADDED_BEFORE_RE.test(before) || BAG_ADDED_AFTER_RE.test(after))) return "no";
  ...
  return "yes";

Failure (query = the product name):
  "Dell Inspiron 15 цүнхтэй", "HP Pavilion 15 + цүнх", "Asus TUF F15, цүнх бэлэг", "Canon EOS R50 цүнхтэй", "Canon EOS R50 18-45mm + цүнх", "Nintendo Switch OLED цүнхтэй": main exact, round 1 exact, HEAD dropped.
  "Dell Inspiron 15 3520 i5 цүнхтэй": main near, round 1 near, HEAD dropped.
  "... цүнх дагалдана" for the same products: main exact, dropped in round 1 and still dropped.
13 product names tried with 5 bag wordings and no memory in the title: only the IdeaPad survives.
Why no guard catches it: `toListings` does `continue` on "yes", so the listing is not even shown as near. It also breaks the lead's own decision (directly joined bag = the device stays; otherwise near). The tests use only "Lenovo IdeaPad 3".
Fix: when some product text stands before the bag, let the direct forms (" + цүнх", "цүнхтэй", "цүнх бэлэг/дагалд/хамт") return "no" without needing a known name, and let any other EXTRA_RE word return "unsure", never "yes". Add a Dell, an HP and a camera title to the test.

[HIGH] 2. issue item 3 not done: a "+" inside the device name counts as "sold together", so bags and keyboards for Plus tablets are exact
File: lib/accessories.ts:9, 13, 23, 40, 61, 64
Issue: BAG_ADDED_BEFORE_RE, EXTRA_RE and JOINED_BEFORE_RE take every "+" as a joining sign. They also see the "+" of "S9+", "8+256GB" and "Wi-Fi + Cellular". JOINED_BEFORE_RE has the word "plus" too, so "S9 Plus Keyboard" fails the same way.
Failure, all exact at HEAD:
  a. query "Samsung Galaxy Tab S9+": "Samsung Galaxy Tab S9+ Keyboard", "Samsung Galaxy Tab S9+ цүнх" (round 1 and main: exact too, I missed it in round 1)
  b. query "Samsung Galaxy Tab S9 Plus": "Samsung Galaxy Tab S9 Plus Keyboard" (also exact on main)
  c. new in the fix pass, dropped in round 1: "Samsung Galaxy Tab S9+ 5G 256GB ны цүнх", "Xiaomi Redmi Pad SE 8+256GB цүнх", "iPad Air 11 Wi-Fi + Cellular цүнх". The cause is line 64, `if (spec && extra) return "no"`.
Range through `summarize`, query "Samsung Galaxy Tab S9+": one tablet at 3,200,000 and one "Samsung Galaxy Tab S9+ Keyboard" at 590,000 give low 590,000.
Why no guard catches it: compareProductTitle sees all asked words, and the outlier rule in lib/report.ts needs 3 exact listings and a price under 500,000.
The same line 40 makes "iPad and Tablet Bluetooth Keyboard" and "iPad & Tablet Keyboard" exact for query "iPad" (also on main).
Fix: count a "+" as joining only with a space before it or a letter directly after it, and not in a memory pair or "Wi-Fi + Cellular". Drop "plus" from JOINED_BEFORE_RE when a model number stands right before it. "iPad Pro M2 + Magic Keyboard" and "M2+Magic Keyboard" must stay exact.

[MEDIUM] 3. A set that names the keyboard first is dropped when it has no memory in the title
File: lib/accessories.ts:42-47
Issue: the comment says "Magic Keyboard + iPad Air 128GB" is a set, but without the memory size the last line returns "sold". Query "iPad Air": "Magic Keyboard + iPad Air 11 M2" and "Magic Keyboard iPad Air 11 M2 хамт" are exact on main and dropped in round 1 and at HEAD.
Why MEDIUM: keyboard first is the less usual order, and no sample title is written so.
Fix: with a " + " between the keyboard and the device, or "хамт" after the device, return "unsure".

## Review Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0     | pass   |
| HIGH     | 2     | block  |
| MEDIUM   | 1     | info   |
| LOW      | 0     | pass   |

## Merge risk
Blast radius: HIGH - every listing of every shop goes through both rules, and the later saved lists will too
Complexity: HIGH - ordered text heuristics in two languages with name lists, where one sign or a missing name flips the result
Potential damage: MEDIUM - a wrong price range or a hidden offer; no stored data changes, a redeploy reverts it

Verdict: BLOCK - 2 HIGH issues
Reviewed: .claude/worktrees/t001-exact-match @ 44084659be7d5594656361d4beb93323f131f0a0

## Coverage
Checked: full task diff and the fix pass; lib/accessories.ts, lib/matching.ts, lib/report.ts in full; the toListings part of lib/sources/index.ts by its diff; the callers of both rules; the round 1 titles again; main, round 1 and HEAD compared on 193 different real titles x 21 queries (4,053 pairs, 20 changed from main, all 20 correct, none changed by the fix pass) and on about 150 own titles; range effect through summarize; timing through accessoryVerdict, accessoryVerdictFor and productTokens with 26 repeated inputs in 3 layouts at 50,000/100,000/200,000 characters, best of 7 runs: growth is linear, the accessory rules at most 2.6 ms and the tokenizer at most 26.8 ms at 200,000 (main 25.3 ms)
Not verified: no live shop search and no run on Cloudflare Workers; timing is from this busy Mac only, and single first runs were much slower (up to 732 ms for the tokenizer)
Not verified: how often shops write the titles in findings 1-3; the saved samples hold none of them
Not verified: npm test, tsc and lint not run by me (passed at this head according to the brief); tests/facebook-collect, tests/price-scale and tests/rendered-html not run
Not verified: opening an old saved report; the diff changes no stored field and no report code, but I opened none
Not verified: the suggested fixes were not tried in code
Issue: T001 - 7 items: 6 done, 1 partly, 0 missing, 0 cannot tell · out of scope: 0
Real input: the low end of the range hangs on one exact listing · added one "Samsung Galaxy Tab S9+ Keyboard" listing to one real tablet · low fell from 3,200,000 to 590,000 (finding 2)
Tests: run (41 pass: tests/sources.test.mjs 35, tests/unit/matching.test.mjs 6)

```qri-v1
[
  {"severity":"HIGH","category":"matching-correctness","abstract":"Products sold with a gift bag are dropped unless their name is in a short list.","file":"lib/accessories.ts"},
  {"severity":"HIGH","category":"matching-correctness","abstract":"A plus sign inside the device name makes bags and keyboards for it count as exact.","file":"lib/accessories.ts"},
  {"severity":"MEDIUM","category":"matching-correctness","abstract":"Sets that name the keyboard before the tablet are dropped without a memory size.","file":"lib/accessories.ts"}
]
```
