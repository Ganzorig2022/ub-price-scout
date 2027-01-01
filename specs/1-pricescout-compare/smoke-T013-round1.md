# T013 browser smoke

Tested head: bd455e40b0a55ab675909cf335da06a2416fa438 (feat/t013-compare-offers-names), 2027-01-01.
How: `vinext dev` from the t013 worktree on port 5199, headless Chrome (chrome-devtools-axi, own session), saved compares inserted into that worktree's local D1 (`scans`, ids contain `t013smok`). No shop search, no remote.
Screenshots: <scratchpad>/t013-smoke/

## Verdict: FAIL (case B)

| Case | Result | Seen |
|---|---|---|
| A | PASS | 390 px: unknown 2,299,900, in stock 2,299,900, sold out 1,590,000, then "Бусад 2 санал". After the press: plus sold out 1,790,000 and 1,990,000. |
| B | FAIL | The 4 given pairs pass at 390 and 320 px (2 products) and in the 4-product sets at 390 px: every alike pair has two different price lines, not cut. Made-up pairs break it, see below. |
| C | PASS | 390 and 320 px: the lines are exactly "256 GB" and "512 GB". |
| D | PASS | 390 and 320 px: "1-р бараа" and "2-р бараа". |
| E | PASS | 390 and 320 px: no extra line, strip 61 px. |
| F | PASS | 320 px: both price ranges wrap to 2 lines, fully visible, no sideways page scroll. Strip 115 px (98 px at 390). |
| G | PASS | 390 px: strip and table columns have the same left edges at scroll 0, 150 and 252 (the end), no page scroll. 1100 px: all 4 fit, table scroll range 0. |
| H | PASS | Hidden head name and `abbr` hold the extra line (C, D, F). No console errors or warnings on 4 pages (A, 4-product, D, F). |

## B: names that look the same and get no extra line

Prices were 1,000,000 and 2,000,000, no specs. `nameNotes` returned "" for both.

| Pair (differs only at the end) | Fails at | Visible on both | Screenshot |
|---|---|---|---|
| HUAWEI MATEBOOK D16 WINDOWS BLACK / WHITE | 320 px, 2 products | HUAWEI MATEBOOK D16 WINDOWS… | B-FAIL-h1-320.png |
| ТОГООНЫ ШИЛЭН ТАГТАЙ ИЖ БҮРДЭЛ BLACK / WHITE | 320 px, 2 products, and 390 px, 4 products | ТОГООНЫ ШИЛЭН ТАГТАЙ ИЖ БҮРДЭЛ… | B-FAIL-y1-320.png, B-FAIL-y4-390.png |

Both pass at 390 px with 2 products (full names visible). HUAWEI also passes in a 4-product set at 390 px.

A measuring probe (a copy of the name box at 119 px, not a full page load) found more at that width, not checked on the page: "УГААЛГЫН ШИНЭ ХАТААГЧТАЙ МАШИН" + ХАР/ЦАГААН, 7КГ/9КГ and 45Л/60Л, and "ШҮҮГЧТЭЙ ШИЛ ЦАХИЛГААН ЩИТ ЗУУХ BLACK/WHITE".

Likely cause (inferred from `lib/compare-view.ts`): `LINE_LETTERS = 13` is more letters than a line of capitals holds in the narrow column, so the estimate thinks the differing word is still shown while the screen cuts it.

## Strip height
- B, alike names with price lines: 98 px at 390 and 320 px. Without a line (failing pairs): 80 px.
- F, price ranges: 98 px at 390 px, 115 px at 320 px.

## Also seen
- Names that are visibly different at 390 px with 2 products (TAB GRAY/BLUE, WATCH, Odyssey 165Hz/180Hz) still get a price line. Extra, not wrong by the pass rule.
- At equal price, unknown stock can stand above in stock (the saved order is kept).
