# T013 offers order and alike names - react-reviewer, round 3

Head 9c8317f. Full diff `origin/main...HEAD`, in depth `bd455e4..9c8317f`. No CRITICAL. 1 HIGH, 1 LOW.
Earlier findings (rounds 1 and 2) are not repeated.

## HIGH

[HIGH] 1. issue item 2 not done: names with a hyphen in a long word look the same at 320 px and get no note
File: lib/compare-view.ts:168-185 (`shownName`, split at spaces only)
Issue: The browser also breaks a line after a hyphen, but the estimate does not. When a hyphenated word is wider than one line, the estimate cuts it in the middle, fills the line, and so claims more visible text than the screen shows.
Why: Headless Chrome, Golos Text, built CSS, the strip with the classes of compare-table.tsx at 320 px, 2 products. These pairs show identical text and `nameNotes` returns ["", ""] (prices differ):
- `Samsung Tab SM-T225NZACOKD Gray` / `... Silver`: both "Samsung Tab / SM- / T225NZACOKD...". Same for 4GB 64GB / 3GB 32GB, LTE / WiFi, 4/64 / 3/32.
- `Galaxy Tab A7 SM-T225NZACOKD Gray` / `... Silver` (same four endings).
- `SM-X920NZAAMNG Galaxy Tab S10 Ultra Gray` / `... Silver`: both "SM- / X920NZAAMNG / Galaxy Tab S10..." (screenshot checked).
- `MACBOOK PRO TAB APPLE MONITOR-BLACK` / `-WHITE` and `Зөөврийн компьютер УГААЛГЫН-BLACK` / `-WHITE`: both end "...-..." (screenshot checked).
The model code SM-T225NZACOKD is from a saved sample title (1 of 152 in the scratchpad names.json has a hyphen word wider than a line). The two short forms above are my variants of it; the sample title as written was not missed. The person on a narrow phone cannot tell the two columns apart, which is the case this task exists for.
Fix: Treat the place after a hyphen (U+002D, U+2010), an en dash, an em dash or `?` as a break too, and join such parts with no space. Chrome broke after exactly these in a probe of 28 characters (also before a digit). Tried on a copy:

```ts
for (const [word, glue] of unbroken(name).trim().split(" ").flatMap((whole) =>
  whole.split(/(?<=[-\u2010\u2013\u2014?])/).map((part, at) => [part, at ? "" : " "]))) {
  const last = lines.length - 1;
  const longer = `${lines[last]}${glue}${word}`.trimStart();
```

With it: all 15 tests of compare-view.test.mjs pass, and in the same random pair runs (1,200 pairs each of Latin, capitals, Cyrillic and hyphen codes) 0 pairs looked identical without a note (before: 0, 7, 23, 138). Add the Galaxy Tab pair and the MONITOR-BLACK pair as tests.

## LOW

[LOW] 2. The width budget is a little wider than the real box
File: lib/compare-view.ts:148-149 (`LINE_WIDTH = 853`), table at :133-146
Issue: 853 units are 119.4 px, but the boxes measured 119 px (column 1) and 118 px (column 2, which has the 1 px left border). `h n 1 3 ₮ & ®` are also up to 1.1 units wider than the table says ("rounded up" is not true for them), and the font has positive kerning (up to 4.45 units, for example TT, ДД, ГТ).
Why: Of 4,000 generated lines that the estimate puts just under the limit, 61 are wider than 118 px and 10 wider than 119 px. I found no pair of space-separated names that was missed because of this, so it is LOW.
Fix: `LINE_WIDTH = 840` (all 15 tests pass on a copy). Change it only together with finding 1.

## What held (tried to break, did not)

- Space-separated names (700 each Latin, capitals, Cyrillic; 1,200 with punctuation): the estimate never claimed more than Chrome showed, in either column.
- The "..." on line 3 cuts by letter, as the code assumes (screenshot).
- All other ASCII and Cyrillic letters are not wider than the table says. Unknown letters get 140, which errs toward an extra note.
- One name that is a start of the other: handled by `looksAlike`.
- Padding and weight: names are `text-sm font-semibold px-3`, as the table was measured for.
- Cost: 100,000 characters take under 15 ms. Not a concern.
- Glued made-up tokens (`a/b/c`, `a+b`): 30 of 900 still claim 1 or 2 letters more at the "..." with both fixes. Cause not pinned down; no such real name seen.

## Task items

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Sellable offers first, then sold out, each by price | done | lib/compare-view.ts:118-123, compare-table.tsx OffersCell; unit tests |
| 2 | Alike names always get different notes, also at 320 px with 2 products | partly | finding 1 |
| 3 | Only sure specs, then price, then place | done | lib/compare-view.ts:214-237, unchanged in this round apart from `looksAlike` |
| 4 | Clearly different names get no note | done | only estimate-driven extra notes, which the item accepts |

Extra changes no item asks for: none.

## Coverage
Checked: the fix diff; lib/compare-view.ts and app/components/compare-table.tsx in full; page wrapper in app/compare/page.tsx; rounds 1 and 2 and the smoke report. `npm run test:unit` 244 pass, `npx tsc --noEmit --incremental false` exit 0, `npm run lint` exit 0; worktree clean at 9c8317f after. Headless Chrome (--dump-dom and --screenshot, no server, no port) with the CSS in dist/ and Golos Text: table widths against the font, random names and pairs, break characters, two-column strip at 320 px. Both fixes tried on a copy in the scratchpad `t013-react3/`.
Not verified: the real page in a running server (the strip was rebuilt as static HTML with the same classes) · that dist/ CSS was built from this exact head · iPhone Safari or a real Android phone: line breaking, ellipsis and font widths may differ, and the break characters were probed in Chrome only · large text settings, and the fallback font before Golos Text loads · 3-4 product widths and 390 px were not re-run in this round for the finding 1 pairs · `npm test` rendered tests and build (not run, it writes dist/) · a real screen reader
Issue: T013 - 4 items: 3 done, 1 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → finding 1 (the estimate rests on browser line breaking; checked in Chrome) · text-does-not-fit → finding 1 (cut name); the note wraps and is never clipped
Tests: run (244 pass: unit)

Verdict: BLOCK - 1 HIGH
Reviewed: .claude/worktrees/t013-offers-names @ 9c8317fcf65ba7e3a497c5c84d94b773bc2a3760

```qri-v1
[
{"severity":"HIGH","category":"ui-correctness","abstract":"Hyphenated long words make alike names look identical without any note","file":"lib/compare-view.ts"},
{"severity":"LOW","category":"ui-correctness","abstract":"Line width budget is slightly wider than the real name box","file":"lib/compare-view.ts"}
]
```
