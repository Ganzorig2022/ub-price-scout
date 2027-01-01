# T013 offers order and alike names - react-reviewer, round 4

Head d9a7600. Full diff `origin/main...HEAD`, in depth `9c8317f..d9a7600`. No CRITICAL, HIGH or MEDIUM. 1 LOW.
Earlier findings are not repeated. The estimate that round 3 finding 1 and 2 were about is removed.

## LOW

[LOW] 1. Names that differ only in hidden encoding within the first 12 letters count as different starts
File: lib/compare-view.ts:134 (`startOf`)
Issue: `startOf` removes spaces and format characters but does not normalize Unicode. A decomposed Cyrillic short i (U+0438 U+0306) and the composed one (U+0439) give different starts.
Why: `nameNotes` returns ["", ""] for two names "Зөөврийн компьютер Lenovo IdeaPad Slim 3 15 BLACK" (decomposed) and "... WHITE" (composed), run on this head. On a narrow phone both could then look the same with no note. Not seen in real data: 0 of 395 strings in tests/fixtures and the saved sample titles are decomposed. The on-screen sameness of the two forms was not screenshotted.
Fix: `name.normalize("NFKC").toLowerCase()` in `startOf`, with this pair as a test. Change it only in a commit that something else needs.

## What held (tried to break, did not)

- Fewer than 12 visible letters in 3 lines: 9,000 made-up names built to waste line space (short word, then a long word that does not fit), headless Chrome, Golos Text, strip classes of compare-table.tsx at 320 px, 2 products (boxes 119 and 118 px). Of 10,953 cut cells, 4 showed under 12 letters (2 names, both showing 11, with runs such as "TV WWWWWWW TV MMMMMMMM ..."). No name that looks like a real shop title went under 12. So no finding. The same run had 61 cells under 16, so the "19 letters or more" in the comment at lib/compare-view.ts:130-131 is a figure for its own sample, not a floor.
- Notes of alike products stay different: the last step adds the place in the table to every pair that still has equal or empty notes.
- No leftover of the estimate in app/, lib/, tests/ or README.md (searched for the width table, `shownName`, `looksAlike`, "estimat"). `unbroken` is still used by the component, so it stays.
- The test changes match the new rule: the "no note" cases now start differently, and the round 3 and smoke round 2 pairs are in the note cases.

## Task items

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Sellable offers first, then sold out, each by price | done | lib/compare-view.ts `offersInOrder`, compare-table.tsx `OffersCell`, unit and rendered tests |
| 2 | Alike names always get different notes, also at 320 px with 2 products | done | lib/compare-view.ts:133-134, 161, 179; Chrome probe above. Edge: finding 1 |
| 3 | Only sure specs, then price, then place | done | lib/compare-view.ts `sureValue`, `priceText`, `nameNotes` |
| 4 | Names whose first 12 letters differ get no note | done | `alike` holds only pairs with an equal start; unit test "names that start differently have no note" |
| 5 | No code left from the estimate | done | diff of this round and search above |

Extra changes no item asks for: none.

## Coverage
Checked: the round diff and the test diffs; lib/compare-view.ts (from line 60) and app/components/compare-table.tsx in full; round 3 report and smoke round 2. On a `git archive` copy of d9a7600 in the scratchpad `t013-react4/`: `npm test` (build, 244 unit pass, 21 rendered pass), `npx tsc --noEmit --incremental false` exit 0, `npm run lint` exit 0. Chrome probe of 9,000 names with the dist/ CSS and Golos Text (no server, no port). Worktree HEAD d9a7600 and no file changed in it.
Not verified: the real page in a running server (the strip was rebuilt as static HTML with the same classes; the browser check on 5199 runs apart) · that the dist/ CSS used by the probe was built from this exact head (the name box classes did not change) · iPhone Safari or a real Android phone: line breaking, ellipsis and font widths may differ · large text settings, and the fallback font before Golos Text loads (fewer letters show there) · look-alike letters from another alphabet (Latin C against Cyrillic С) also give different starts, not tested on screen, none seen in the 395 strings · a real screen reader
Issue: T013 - 5 items: 5 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → clean (the 12 letter margin rests on browser line breaking; probed in Chrome) · text-does-not-fit → clean (cut names keep 12 letters or more for realistic titles; the note wraps and is never clipped)
Tests: run (265 pass: 244 unit, 21 rendered)

Verdict: WARNING - 1 LOW
Reviewed: .claude/worktrees/t013-offers-names @ d9a7600cad0e62b2e53e79e91512054849231391

```qri-v1
[
{"severity":"LOW","category":"ui-correctness","abstract":"Decomposed Unicode names count as different starts and get no note","file":"lib/compare-view.ts"}
]
```
