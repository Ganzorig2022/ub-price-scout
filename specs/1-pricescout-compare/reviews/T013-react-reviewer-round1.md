# T013 offers order and alike names - react-reviewer

Diff: `origin/main...HEAD` at 92d278c, 4 files, +221 -13. No CRITICAL. 2 HIGH, 3 LOW.

## HIGH

[HIGH] 1. Two different names can look the same on screen and still get no note
File: lib/compare-view.ts:129-136 (`shownName`, 15 letters per line)
Issue: The function assumes that every column shows 3 lines of 15 letters. Capitals and wide text fit fewer, so it decides "they already differ" while the screen cuts both before the difference.
Why: Measured in headless Chrome with the app's Golos Text and built CSS (static copy of the strip). All of these got `["", ""]` from `nameNotes`:
- `SAMSUNG GALAXY TAB S10 FE WIFI 128GB GRAY` / `... BLUE`: at 320 px with 2 products (143.5 px column) and with 3-4 products (152 px) both show `SAMSUNG GALAXY TAB S10 FE WIFI 128GB …`.
- `SAMSUNG GALAXY WATCH ULTRA LTE SM-L705 BLUE` / `... GRAY`: same widths, both show `... SM-…`.
- `Samsung Odyssey G5 Monitor 27 inch WQHD 165Hz` / `... 180Hz`: at 320 px both show `Samsung Odyssey G5 Monitor 27 inch …`.
The person scrolls down and cannot tell which column is which: the exact case T013 is for. Shop titles in capitals are ordinary. The doc comment "surely shows" (line 128) is not true. The unit tests only check the function against its own assumption, and the screenshots have no capitals case.
Fix: Be more careful in the estimate. In a scratch copy, 13 instead of 15 (both places) gave notes for all three pairs and all 12 tests of compare-view.test.mjs passed (12 broke one of them). 13 is not a proof for every string (`ЗӨӨВРИЙН ...` caps did fit here, wider text such as many W/M can still be cut), so add these pairs as tests. Erring low costs only an extra true line.

[HIGH] 2. The word note can say the opposite of the name ("OS" for a "No OS" laptop)
File: lib/compare-view.ts:159-171 (`ownWords`), split at :150-156
Issue: The note is built from single words, and a word that the other name has anywhere is dropped. "No" is dropped when the other name has a "No" for something else.
Why: Run at this head: `..., No FP, Win 11` and `..., FP, No OS` (same long start) give `["Win 11", "OS"]`. The column of the laptop WITHOUT an operating system is labelled "OS". The same happens with "No BL", "No FPR", "no bag" next to "No OS". This breaks item 3 (true, never invented). A milder form: "Win 11 Pro" / "Win 10 Pro" with "11th gen" in both give bare `11` / `10` (true, but says little).
Fix: Keep a negation with the word after it as one word before splitting, for example join `no|without` + next word with a no-break space in `nameWords` (and `гүй` with the word before it). Add the pair above as a test.

## LOW

[LOW] 3. A word can be shown with its last letter changed
File: lib/compare-view.ts:155
Issue: The trim `[^\p{L}\p{N}+"]+$` also removes a trailing combining mark (`\p{M}`).
Why: With decomposed (NFD) text, `өнгөтэй` is shown as `өнгөтэи` (run at this head). Rare, but it is a word nobody wrote.
Fix: Add `\p{M}` to both kept classes, or `normalize("NFC")` first.

[LOW] 4. Two products can still get the same note
File: lib/compare-view.ts:197-202 (`add`)
Issue: A product without a note can receive a text equal to the note another one already has, and the pair is then removed from `alike` as solved.
Why: Random runs found it only when a word of a name equals a shop name (for example notes `["Pro", "Shop A", "Shop A"]`, where the third name contains "Shop A"). Then two columns and two reader names read the same. With no shop names among the name words, the random run found no duplicate.
Fix: Drop a pair only when `note(one) !== note(two)` after the push.

[LOW] 5. A price that is equal for two products is written under both
File: lib/compare-view.ts:212
Issue: A third product with another price makes the two equal ones get the same price text, and then also "1-р бараа" / "2-р бараа".
Why: Author's equal3-390-scrolled.png: both first columns read "2,000,000₮ - 2,500,000₮ · 1-р бараа" / "... · 2-р бараа", 3 lines of which 2 tell nothing apart, and the sticky strip grows. Only for equal names, so rare. Everything shown is true.
Fix: Optional. Not worth code unless `add` is changed anyway.

## Task items

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Sellable offers first, then sold out, then 3; page only | done | lib/compare-view.ts:118-121, compare-table.tsx:95; lib/compare.ts and saved format unchanged; unit and rendered tests |
| 2 | Alike names show the difference on an uncut line; short names unchanged | partly | compare-table.tsx:204 is never clipped and short names get no note; but finding 1: some cut-alike names get no line |
| 3 | The part is true, never invented | partly | specs step excludes missing, range, differs and two regions; shop, price, place are true; words can invert (finding 2) or lose a mark (finding 3) |
| 4 | Pure function, no pixels, holds with 3-4 products | partly | `nameNotes` is pure with no measurement; the 3-4 column case fails for capitals (finding 1) |
| 5 | Reader names in the table head are distinct | done | compare-table.tsx:222-228; only the contrived case of finding 4 repeats |
| 6 | Strip low, code small and simple | done | normal case adds one line. Worst seen: 3 name lines + 3 note lines (finding 5) |

Extra changes no item asks for: none (`unbroken` moved and now collapses whitespace, which the measure needs).

On "clearly less code": no. Items 2 and 3 ask for the chain specs, words, something else, and each step is a few lines. `add` is dense, but I see no route that is clearly shorter and keeps the behaviour. The two HIGH fixes are each small.

## Coverage
Checked: the full diff; lib/compare-view.ts and lib/compare.ts in full; compare-table.tsx lines 60 to end of the table; app/layout.tsx; the two T006 reviews. `npm run test:unit` (237 pass), `npx tsc --noEmit --incremental false` (exit 0), `npm run lint` (exit 0); worktree clean after. Scratchpad `t013-react/`: headless Chrome render of the strip with Golos Text loaded and the CSS in dist/ at column widths 143.5, 152 and 178 px; constants 10 to 15 against the unit test; random compares for duplicate notes; hand cases (negation, NFD, emoji, one long word). Screenshots looked at: ipad-390-top, lap2-390-scrolled, lap4-390-scrolled, lap4-390-side-scrolled, alike4-390-side-scrolled, equal3-390-scrolled, short2-390-top, lap2-320-scrolled, lap4-1100-top.
Not verified: the real page in a running server (none started; widths were copied from the screenshots into a static page) · that dist/ CSS was built from this exact head · a real iPhone or Android phone, Safari line breaking, large text settings · a real screen reader (only the code was read) · `npm test` rendered tests and build (author's run: 21 pass; not re-run because it writes dist/) · how often real shop titles hit findings 1 and 2 (no run over the saved samples).
Issue: T013 - 6 items: 3 done, 3 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → clean (no new dependency call) · text-does-not-fit → clean for the note (wraps, never clipped); the cut name itself is finding 1
Tests: run (237 pass: unit)

Verdict: BLOCK - 2 HIGH
Reviewed: .claude/worktrees/t013-offers-names @ 92d278c4706ec4692788f87031c4d9bcdcfb9278

```qri-v1
[
{"severity":"HIGH","category":"ui-correctness","abstract":"Line length estimate misses capital names that look identical when cut","file":"lib/compare-view.ts"},
{"severity":"HIGH","category":"ui-correctness","abstract":"Word note drops a negation and states the opposite of the name","file":"lib/compare-view.ts"},
{"severity":"LOW","category":"ui-correctness","abstract":"Word trimming removes a trailing combining mark and changes the word","file":"lib/compare-view.ts"},
{"severity":"LOW","category":"ui-correctness","abstract":"Two products can receive the same note in a rare collision","file":"lib/compare-view.ts"},
{"severity":"LOW","category":"ui-correctness","abstract":"Equal price text is repeated under two products and adds height","file":"lib/compare-view.ts"}
]
```
