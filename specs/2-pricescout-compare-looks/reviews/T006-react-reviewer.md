# T006 - react-reviewer

Diff: origin/main (5fed93f) ... ee669e59982add034e1f0bcd28c9a8966240fc16, 8 files.

Result: no CRITICAL, HIGH or MEDIUM finding. One LOW finding.

## Items

1. Price row at 359 px: **done**. `app/components/listing-row.tsx:18-21`. The built CSS has `@media not all and (min-width:360px)` and `@media (min-width:360px)`: no width without a rule, no overlap. The worker's picture at 359 px shows the price below the name, at 360 px beside it. Test: `tests/rendered-html.test.mjs:705-714`.
2. Print: **done**. `app/components/compare-table.tsx:294,314,335`, `app/compare/page.tsx:51`. Names are on every page in the worker's PDFs and in my own prints (A4 and A5, portrait and landscape, 4 products with long names and the note line). The share button does not print. On the screen the new `<tbody>` is `display: none`. A reader gets the names once: the strip and the print names are `aria-hidden`, the real names are in the `<th scope="col">`.
3. Example text at 320 px: **done**. `app/components/compare-add-panel.tsx:126`. My estimate: the text needs about 144 px at most, the box has about 160 px. The picture at 320 px shows it whole. The `<label htmlFor>` is still there.
4. "laminated" line: **done**. `app/components/compare-table.tsx:268`. Only two texts in `lib/` have the word ("LCD, laminated" and "LCD, laminated, 120 Hz"), no "not laminated" text exists. The badge still comes from `ownText` (lines 258-259), not from the new line.
5. Fixtures: **done**. I read both diffs line by line. Only these changes: `print:hidden` on the strip, `print:overflow-visible` on the scroller, `print:table-row-group` on `<thead>`, the print-only names, the "laminated" line (2 cells in each file). The drawing row did not move. No writing switch is left in the test file.
6. Must not change: **done**. No file in `lib/`, `app/api/` or `drizzle/` is in the diff. I compared the worker's before and after screenshots (the "laminated" line removed) pixel by pixel: 9 pairs have the same size; in the 3 pairs where I measured the strength, no pixel differs by more than 1 step of 255.

## Findings

### CRITICAL
None.

### HIGH
None.

### MEDIUM
None.

### LOW

[LOW] An opened shops list leaves a big empty space on printed page 1
File: app/globals.css:139
Issue: `tbody { break-inside: avoid }` moves the whole shops row to page 2 when it does not fit on page 1.
Why: I printed 2 iPads on A4. With 6, 9 and 20 open offers, about 40% of page 1 stays white. Without the rule the offers start on page 1. Nothing is lost or cut: a row taller than a page (20 offers) continues on the next page, with the names on top, and the number of pages is the same with and without the rule. With the closed list (3 offers) there is no such space on A4. The worker's own `pdf/open-offers.pdf` (5 offers, 4 products) shows it too.
Fix: optional. Let only the shops row break: give it `print:break-inside-auto` with a selector that wins over the plain `tbody` rule (that rule is outside of the Tailwind layers, so a utility class alone loses). The `a { break-inside: avoid }` rule already keeps each offer whole. I tried a print with no `avoid` on the rows: 9 offers fill page 1. I did not prove that the label "Дэлгүүрүүд" then never stays alone at the end of a page.

## The places to look hard at

- `tbody` rule: `compare-table.tsx` has the only table in `app/` and `components/`, so no other page changes.
- Head made of a `<tbody>`: several `<tbody>` after a `<thead>` is valid HTML. The test helper splits on the exact text `<tbody>`, so it does not count the new one. `first:border-l-0` counts cells inside a row, so it is not touched. The rounded corners belong to the card and the strip, not to the table.
- `print:overflow-visible` with 4 columns: on A4 the 38rem table fits. On A5 portrait it is a little wider than the card, so the card's right line runs through the last column. All the text is there. Before, that part was cut.
- Hydration: the table appears only after the page has its data in the browser, and the new code reads no time, width or random value. No risk found.

Verdict: WARNING - 1 LOW, nothing blocks the merge
Reviewed: .claude/worktrees/t006-small-fixes @ ee669e59982add034e1f0bcd28c9a8966240fc16

## Coverage
Checked: the full diff, both fixture diffs line by line, compare-table.tsx, compare-add-panel.tsx (form part), the print part of globals.css, the built CSS in dist/client; the worker's pictures, PDFs and scripts; my own prints with Chrome 159 from static HTML (3, 6, 9, 20 open offers; 4 long names on A4 and A5, portrait and landscape); before and after screenshots compared by pixel
Not verified: print in Safari and Firefox (Safari not tried, Firefox is not installed) and on a real phone or printer; a real screen reader (I read the code only); the live page in a browser by me (I used static HTML and the worker's pictures); the add panel width at 320 px measured by me (estimate and picture only); old ?report= links opened by me (no code for them is in the diff)
Issue: T006 - 6 items: 6 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → clean (the Chrome rule for a repeated head was printed and seen) | text-does-not-fit → clean
Tests: not run by me (the main session runs npm test). The worker's logs show 38 rendered tests pass, tsc exit 0, lint exit 0. No test covers the new `tbody` print rule

```qri-v1
[{"severity":"LOW","category":"ui-correctness","abstract":"An opened shops list moves whole to page two and leaves much of printed page one empty","file":"app/globals.css"}]
```
