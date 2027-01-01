# T013 offers order and alike names - react-reviewer, round 2

Diff: `origin/main...HEAD` at bd455e4 (rebased on 5491389), fix pass = HEAD. No CRITICAL, no HIGH, no MEDIUM. 3 LOW.

## Round 1 status

| Round 1 | Now |
|---|---|
| HIGH 1, cut names with no note (13 letters now) | fixed for the reported pairs and for every pair of real sample titles at 143.5, 152 and 178 px; a narrow remainder is LOW 1 below |
| HIGH 2, word note inverts meaning | fixed: words are no longer used |
| LOW 3, combining mark lost | gone with the word step |
| LOW 4, two equal notes | fixed (`note(one) === note(two)` is now in the filter) |
| LOW 5, equal price written twice | still there, LOW 2 below |

## LOW

[LOW] 1. All-capital names can still be cut alike with no note on a 320 px phone with 2 products
File: lib/compare-view.ts:132 (`LINE_LETTERS = 13`)
Issue: In capitals, even 13 letters do not fit one 320 px line ("SAMSUNG SMART" wraps), so the estimate thinks the difference is shown when it is cut.
Why: Static headless Chrome render with Golos Text and the built CSS, 119.5 px of text width. "SAMSUNG SMART MONITOR M8 32 GRAY" / "... SILVER" (also BLACK/BLUE, 256GB/512GB, 8GB/16GB) both show "SAMSUNG SMART MONITOR M8 3…" and `nameNotes` gives ["", ""]. Same for "APPLE MACBOOK PRO 14 M4 PRO 256GB" / "512GB" (a recognized Mac gets the saved model name, so only unrecognized listings keep such a title). The person cannot tell the two columns apart. No miss at 152 px (3-4 products) or 178 px (390 px, 2 products). LOW because only 1 of 228 sample titles is all capitals and 320 px is the minority width.
Fix: Use 12 when the name has no lower-case letter (check before `toLowerCase`). With 12 every miss in my sets went away. Do not lower it for all names: 12 everywhere fails "names that differ where everybody sees it have no note" (iPad Air Cellular pair).

[LOW] 2. Equal price is written under two products and tells nothing apart (round 1 LOW 5, unchanged)
File: lib/compare-view.ts:186-187
Why: Run at this head: `["2,000,000₮ - 2,500,000₮ · 1-р бараа", "2,000,000₮ - 2,500,000₮ · 2-р бараа", "3,000,000₮"]`. The sticky strip grows by about two lines. All text is true. Rare (equal names).
Fix: Optional.

[LOW] 3. Names that differ only by an invisible character get no note
File: lib/compare-view.ts:126 (`unbroken` collapses `\s`, which does not include U+200B and similar)
Why: Run at this head: "iPad 9" and "iPad<U+200B> 9" give ["", ""]; both columns and both reader names read the same. Needs odd shop text in two otherwise equal titles; not seen in the samples.
Fix: Optional. Strip `\p{Cf}` in `unbroken`.

## Task items

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Sellable offers first by price, then sold out, then 3; page only | done | lib/compare-view.ts offersInOrder; compare-table.tsx OffersCell; lib/compare.ts and saved format not in the diff; unit and rendered tests |
| 2 | Alike names get an uncut line; short names unchanged | done (limit: LOW 1) | note div has no clamp or truncate; no miss among real sample titles at three widths |
| 3 | The line is true, never invented | done | only sure spec values, the page's own price, the place; missing, range, differs and two regions are left out; no words of name or shop |
| 4 | Pure function, no pixels, holds with 3-4 products | done | `nameNotes` is pure; no miss at 152 px in any set (real, upper-cased real, variants except one artificial one-letter change, hand-made) |
| 5 | Reader names distinct | done (limit: LOW 3) | compare-table.tsx `abbr` and sr-only use name plus note |
| 6 | Strip low, code small | done | usual case adds one line; worst is LOW 2 |

Extra changes no item asks for: none.

Looked at and not raised: a chip longer than 18 letters ("Snapdragon 8 Elite Gen 5") is not used, so the note falls to price, then place. Both are true and distinct, as decided.

Other lanes (types, XSS, odd input, tests): no finding. No `any` or unsafe cast in the new code, notes are rendered as React text, odd spec fields are already nulled by `readCompare`, and the new tests assert behaviour.

## Coverage
Checked: the full diff without specs; lib/compare-view.ts (new code and the reader); lib/compare.ts name and model code; compare-table.tsx table part; round 1 report. `npm run test:unit` 244 pass; worktree clean at bd455e4 after. Scratchpad `t013-react2/`: headless Chrome renders with the built CSS and Golos Text at 143.5, 152 and 178 px of 227 real sample names (all pairs), the same upper-cased, 2,378 one-letter variants, and hand-made Latin, capital and Cyrillic pairs; LINE_LETTERS 11 and 12 tried on copies; hand cases for mixed notes, long chip, price states, invisible character.
Not verified: the real page in a running server (left to the browser check) · that dist/ CSS was built from this exact head · a real iPhone or Android phone, Safari line breaking, large text settings · a real screen reader · tsc, lint and `npm test` not re-run (caller's run at this head) · how often all-capital titles occur beyond the saved samples
Issue: T013 - 6 items: 6 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → clean · text-does-not-fit → note wraps and is never clipped; cut name remainder is finding 1
Tests: run (244 pass: unit)

Verdict: WARNING - 3 LOW
Reviewed: .claude/worktrees/t013-offers-names @ bd455e40b0a55ab675909cf335da06a2416fa438

```qri-v1
[
{"severity":"LOW","category":"ui-correctness","abstract":"All capital names can be cut alike on narrow phones without a note","file":"lib/compare-view.ts"},
{"severity":"LOW","category":"ui-correctness","abstract":"Equal price text is repeated under two products and adds height","file":"lib/compare-view.ts"},
{"severity":"LOW","category":"ui-correctness","abstract":"Names differing only by invisible characters receive no note","file":"lib/compare-view.ts"}
]
```
