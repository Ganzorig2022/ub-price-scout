# T013 browser smoke, round 3

Tested head: d9a7600cad0e62b2e53e79e91512054849231391 (feat/t013-compare-offers-names), 2027-01-01.
How: `vinext dev` from the t013 worktree on port 5199, headless Chrome (chrome-devtools-axi), saved compares in that worktree's local D1. Golos Text was loaded. No shop search, no remote.
Screenshots: <scratchpad>/t013-smoke3/
Earlier rounds: smoke-T013-round1.md, smoke-T013-round2.md

## Verdict: PASS on every listed case. One constructed name still breaks the rule (see below).

| Case | Result | Seen |
|---|---|---|
| B, names of rounds 1 and 2 plus the two named ones | PASS | 320 and 390 px (2 products), 390 px (4 products). Every pair has two different lines, none cut. |
| B, 5 new pairs | PASS | Long codes, slashes, hyphens, one very long word, wide capitals. Same widths. |
| A | PASS | Same offer order and button as in round 1. |
| C | PASS | "256 GB" and "512 GB". |
| D | PASS | "1-р бараа" and "2-р бараа". |
| E | PASS | No line when the first 12 letters differ (iPad 11-inch against 5th gen; a difference at letter 12). Line when it is at letter 13. Spaces, case and a zero-width space are ignored. |
| F | PASS | Both price ranges fully visible. Strip 98 px at 390, 115 px at 320. |
| iPad case, 390 px | PASS | Lines: "128 GB" under 11-inch 128, "256 GB" under 11-inch 256, none under 13-inch. Strip 79 px. iPads-390.png |
| Sideways scroll, 4 products, 390 px | PASS | Strip and columns share left edges at scroll 0, 150 and 252 (the end). No page scroll. 4products-390.png |
| Console | PASS | No errors on the A, C to E, F, iPad and 4-product loads. |

## 4 products that all start the same
Galaxy Tab and Galaxy Watch share their first 12 letters, so all four get price plus place ("1,000,000₮ · 1-р бараа"), over 2 lines. Strip 115 px. Allowed by the rule.

## Constructed name that gets no line and looks the same
"A ЩЩЩЩЩЩЩЩ BC DЩЩЩЩЩЩЩ" against "... BC EЩЩЩЩЩЩЩ", 320 px: both show "A / ЩЩЩЩЩЩЩЩ / BC…" (constructed-z9-320.png). Only 11 letters are visible, and the difference is letter 12.
This was built on purpose and is not a product name. Of 3,124 random cut names at 119 px, the fewest visible letters (spaces not counted) was 17.
The comment in `lib/compare-view.ts` says 19 or more; with spaces not counted I saw 17.

## Test data
Rows with "t013smok" in the id: 0 before seeding, 49 before the delete, 0 after. All rows in `scans`: 67 before the delete, 18 after.

## Not tested
- 1100 px (passed in round 1).
- Real phones, Safari, Firefox, a fallback font when Golos Text does not load, screens under 320 px.
- Names that differ only by look-alike letters (Latin A against Cyrillic А).
- Unit tests, lint, build.
