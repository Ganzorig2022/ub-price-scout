# T011 review - two texts after T010

Diff: origin/main...d8b4932a9a0b0e290bda8a1075be12ace627c7ef, 6 files.
Result: no CRITICAL, no HIGH, 1 MEDIUM, 1 LOW. Items 1 to 5 are done. Item 6 is safe.

## Items

1. New sentence - done. app/components/compare-table.tsx:112, word for word. The old sentence is gone from the code and from the built page script. See finding 2 for one case where the new one does not fit.
2. Used-only report - done. lib/used-only.ts:20-25, app/components/report-view.tsx:48-49.
   - The rule: on 20,000 random reports it gave the same answer as a separately written one (`exact` empty, and a used offer that the shop search called exact and that is not sold out). 2,509 of them were used-only.
   - Close and open: `showNear` is null until the visitor presses the block, then it is their choice (report-view.tsx:135).
   - New search: `submit` and `reset` both set it back to null (app/page.tsx:194, 234).
   - Opened by link: the state is null on load, so the report decides (read in the code, not pressed in a browser).
3. Card title and text - done. report-view.tsx:121, 124, word for word.
4. All as before - done. A used accessory or another model in near, a sold-out used offer, an exact new offer beside used ones, and no used offer: the block starts closed and the old text is shown. Tests cover each one.
5. Must not change - done. No change in lib/report.ts, lib/compare.ts, lib/compare-view.ts, the verdict card, the saved format or the fixtures. Two expected texts in tests/rendered-html.test.mjs changed, as the spec needs.
6. Shops with no `listings` array are left out - safe. The first commit and the other versions looked at (about 12 early commits and the current one) write `listings: []` for a blocked, timed-out or unreadable shop, so no shop of a real report was seen to disappear. On normal reports the list and the counts are the same as before.

## MEDIUM

[MEDIUM] 1. out of scope: not asked by the issue
File: app/page.tsx:118, app/components/report-view.tsx:161
Issue: the spec does not ask to filter the list of shops and its counts; only the used-only rule needs the safe read of `sources`.
Why: it is safe (item 6) and keeps a report with no `sources` from crashing. But it is only part of a guard: a report with no `exact` or no `near` still crashes at report-view.tsx:90 and :104, as it did before this change. No code version that was looked at saves such a report.
Fix: none needed. Keep it, and name it in the PR text.

## LOW

[LOW] 2. "Энд зөвхөн хуучин санал байна" can stand above a new offer in the same column
File: app/components/compare-table.tsx:112
Issue: `price.used` looks only at offers on sale inside the price range, or at the ticked title when all are sold out. The column lists every offer, also a sold-out new one.
Why: the spec says that the new sentence is always true. I ran two compares where it is not exact:
- "Apple MacBook Air 13 M4 16GB 256GB Used" 3,790,000 in stock, and the same title without "Used" 4,599,900 sold out
- the same two, both sold out, with the used one ticked
Both give one column with `used: true` and both offers in the shop list. The sentence says that only used offers are here, and the list below shows a new one marked "Дууссан". The price and the badge are right, so the harm is small. The old sentence was true in these two cases.
Fix: the text is the user's choice, so this is only for information. If it should be exact, show the sentence only when every offer of the column says used: `product.offers.every((offer) => saysUsed(offer.title))`. The badge stays in every case.

Verdict: WARNING - 1 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t011 @ d8b4932a9a0b0e290bda8a1075be12ace627c7ef

## Coverage
Checked: the whole diff and spec sections T010 and T011; in full app/page.tsx (from the component down), report-view.tsx, listing-row.tsx, lib/report.ts, lib/used-title.ts, lib/used-only.ts; the needed parts of compare-table.tsx, compare-view.ts, compare.ts, source-list.tsx, verdict-card.tsx and the scan route. How older code versions saved `sources`. 299 unit tests and 44 rendered tests pass, eslint (with react-hooks and jsx-a11y) and tsc are clean. In the dist folder that was already there, both new texts are in the page script. lib/used-only.ts brings only lib/used-title.ts into it.
Not verified: no browser or phone was used, so pressing the block, a new search after it, and opening a report by link were only read in the code; no test covers the state in app/page.tsx. No build was made: the dist folder is 3 minutes older than the commit. lib/matching.ts was already in the search page's script before this change, through lib/facebook-collect.ts; this diff does not change that. No real saved report from D1 was opened and no live search was made.
Issue: spec T011 - 6 items: 6 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 1
Hunts: unverified-dependency-contract → n/a (no SDK, native or device code) · text-does-not-fit → clean (all three new texts wrap; the longest word of the compare sentence needs about 43 px)
Tests: run (299 unit pass, 44 rendered pass)

```qri-v1
[{"severity":"MEDIUM","category":"uncategorized","abstract":"Shop list and counts now skip broken entries, which the spec did not ask for","file":"app/page.tsx"},{"severity":"LOW","category":"ui-correctness","abstract":"Used-only sentence can stand above a sold-out new offer in the same column","file":"app/components/compare-table.tsx"}]
```
