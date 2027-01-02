# T009 review - weight of 46 iPads

Diff: origin/main...HEAD (base 966ae34, head b837ab5). 3 files: lib/spec-lists/ipad-details.ts, specs/2-pricescout-compare-looks/ipad-reading-b.json, tests/unit/ipad-details.test.mjs.
Merge readiness: there is no PR for this branch yet, so no CI result to read.

## Findings

CRITICAL: none. HIGH: none. MEDIUM: none.

### 1. LOW - the mixed compare test puts the iPad weight in by hand
File: tests/rendered-html.test.mjs:430 (not in the diff)

`ipad.device = { ...ipad.device, facts: { ...ipad.device.facts, weight: 579 } };` was needed in T008, when no iPad had a weight. Now the real fact is there, but the test still uses its own 579. I removed the weight from every iPad in a scratch copy: the rendered tests still gave 35 pass, 0 fail. So no rendered test proves that the SAVED weight gets to the page.
Effect for a user today: none. The unit tests catch a missing weight, and I rendered the real value myself (see item 2).
Fix: delete line 430. The test then expects the same "579 г" from the real data. The file belongs to T006, so it can go there.

## Items of the spec

1. done - lib/spec-lists/ipad-details.ts:71-123. All 46 have a weight in grams of the Wi-Fi model. I opened all 46 Apple pages: 46 of 46 equal to the Wi-Fi weight, and each page title is the right model. I also read the Wikipedia source: the only different value is the iPad 3 (650 there, 652 at Apple), and the comment at :8-9 says it.
2. done - a compare of only iPads has no weight row: GROUP_ROWS.ipad (app/components/compare-table.tsx) does not list it, the two HTML fixtures are not in the diff, and the "same HTML" test passes. When I added the row to the iPad group in scratch, that test failed, so it does guard this. A mixed compare shows the row: rendered in scratch with the real facts.
3. done - tests/unit/ipad-details.test.mjs:36 has `weight: 456`, and :44 checks all 46. In scratch: the weight of ipad-mini-3 removed -> "every saved iPad has a weight, in grams" fails with `ipad-mini-3: undefined`, and tsc gives TS2322. The weight removed for all -> 2 tests fail.
4. done - 46 models, 46 in the reading, 46 cells compared, 0 differences, exit 0. Every source in the reading is a support.apple.com page. With one wrong value in scratch (iPad 9 as 498, its Cellular weight) it gives 1 difference and exit 1.
5. done - a script loaded the old and the new file: 46 of 46 models are equal when the weight is left out (size, drawing, facts, system, date). The text of the 46 rows without the last column: 0 different.

Out of scope changes: none.

## What the user sees with a decimal

Real facts, rendered in scratch. iPad mini 5, iPad mini 4, iPhone 16, MacBook Air 13 M4:
"Жин Ялгаатай": 300.5 г | 298.8 г | 170 г | 1.24 кг
The decimals are Apple's own numbers and use a point, like "1.24 кг" and the screen sizes. It reads well, no rounding error, no long tail of digits. Only these two iPads have a decimal. iPad mini 5 next to iPad mini 4 alone: no weight row. Not a finding.

Good to know, decided in the spec: the page does not say that the weight is of the Wi-Fi model. A Cellular iPad is 0 to 15 g heavier on most models, the first iPad 50 g (730 against 680).

## Newer main

The remote main moved to e31212e (PR #25, T003 iPhones) after this branch was rebased. None of its 5 files is in this diff. I put those 5 files into the scratch copy: 5 test files, 58 pass, 0 fail.

Verdict: WARNING - 1 LOW, nothing that must be fixed before the merge
Reviewed: .claude/worktrees/t009-ipad-weight @ b837ab5b9b1328d15c51176fef1342a80590e8ef

## Coverage
Checked: the full diff; ipad-details.ts, details.ts, compare-table.tsx, compare-readings.mjs, ipad-details.test.mjs, the iPad and mixed tests of rendered-html.test.mjs; npx tsc --noEmit (exit 0, 0 errors); npm run lint (exit 0, 0 problems); compare-readings.mjs ipad (exit 0); old and new rows by script; 4 break tests in scratch; 46 Apple pages and the Wikipedia source opened on 2027-01-02, with 6 seconds between the Apple pages; the built page JavaScript has the iPad facts and no `ipadList` (the title reader).
Not verified: the page in a real browser (no server was started); the full npm test and a build on top of the newest main e31212e (the Mac was too busy, only 5 test files ran there); CI, because there is no PR yet; the live site.
Issue: T009 - 5 items: 5 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean · unrecorded-failure-outcome → n/a · leaver-keeps-access → n/a · unverified-dependency-contract → n/a · pattern-scan-over-bytes → n/a · outside-service-rule → n/a · Assumptions About Real Input → n/a
Real input: n/a - no record stream, a fixed table
Tests: run in a scratch copy of the head (npm test with its build: 269 unit pass, 35 rendered pass, 0 fail)

```qri-v1
[{"severity":"LOW","category":"test-eval","abstract":"The mixed compare test sets the iPad weight by hand, so no rendered test proves the saved weight reaches the page.","file":"tests/rendered-html.test.mjs"}]
```
