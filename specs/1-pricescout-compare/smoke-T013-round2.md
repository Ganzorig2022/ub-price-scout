# T013 browser smoke, round 2

Tested head: 9c8317fcf65ba7e3a497c5c84d94b773bc2a3760 (feat/t013-compare-offers-names), 2027-01-01.
How: `vinext dev` from the t013 worktree on port 5199, headless Chrome (chrome-devtools-axi), saved compares in that worktree's local D1. Golos Text was loaded. No shop search, no remote.
Screenshots: <scratchpad>/t013-smoke2/
Round 1: smoke-T013-round1.md

## Verdict: FAIL (case B, one new kind of name)

| Case | Result | Seen |
|---|---|---|
| B, the 9 listed pairs | PASS | 320 and 390 px (2 products) and 390 px (4 products): every alike pair has two different price lines, not cut. |
| B, 6 new pairs | PASS | Same widths. Small letters, capitals, Cyrillic, one very long word, " / ", a late difference. Pairs with no line show the difference on screen (Cyrillic and long word checked by screenshot). |
| B, long hyphenated word | FAIL | See below. |
| C | PASS | 390 and 320 px: "256 GB" and "512 GB". |
| D | PASS | 390 and 320 px: "1-р бараа" and "2-р бараа". |
| E | PASS | 390 and 320 px: no line, strip 61 px. |
| F | PASS | Both price ranges fully visible, no sideways page scroll. Strip 98 px at 390, 115 px at 320. |
| 4 products at 390 px | PASS | G-4products-390.png. |
| Console | PASS | Only vite and React DevTools info messages on the C-F and 4-product loads. No errors. |

## The fail

"Монитор LG Ultra-Wide-Curved 34 BLACK" against "... WHITE", 2 products at 320 px (B-z1-320.png):
both show "Монитор LG / Ultra-Wide- / Curved 34…" and neither has a line (`nameNotes` returns "").
At 390 px (2 and 4 products) the full names are visible, so it passes there.

Likely cause (inferred from `lib/compare-view.ts` `shownName`): Chrome breaks a word after a hyphen. The estimate splits only at spaces and breaks a word longer than a line by letters, so it fits more text in 3 lines than the screen does.

A probe (a copy of the name box at 119 px) on 6,000 generated pairs with no line found 30 that look the same. All 30 hold "Ultra-Wide-Curved". No other kind of miss showed up. The generator is random words and punctuation, so this is not proof for all names.

## Test data
Rows with "t013smok" in the id: 50 before the delete (21 of them were left from round 1), 0 after. All rows in `scans`: 68 before, 18 after.

## Not tested
- Case A, sideways scroll sync and 1100 px (passed in round 1 on bd455e4; since then only `lib/compare-view.ts` and its test changed).
- Real phones, Safari, Firefox, a fallback font when Golos Text does not load, screens under 320 px.
- Names that differ only by look-alike letters (Latin A against Cyrillic А).
- Unit tests, lint, build.
