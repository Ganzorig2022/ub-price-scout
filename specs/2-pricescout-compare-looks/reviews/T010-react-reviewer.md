# T010 review - a used shop offer does not set the new price range

Diff: origin/main...f69117b7f50fb760ad5cb2c41073678deb4ae99c, 12 files.
Result: no CRITICAL, no HIGH, 3 MEDIUM, 1 LOW. All 8 items are done.

## Items

1. saysUsed - done. lib/used-title.ts:2-5. The word alone, any case, "/USED/", not "unused"; no imports.
2. splitListings - done. lib/report.ts:29-37. On 20,000 random lists, exact + used is the old exact, and near is the same as before.
3. summarize - done. lib/report.ts:39-50. The numbers come from exact only, used ones are in near with match "near", none lost or doubled, no new field (same 20,000 lists).
4. compare.ts - done. lib/compare.ts:127-143, 296. 16,945 random compares gave the same saved result as the code of origin/main.
5. compare-view.ts - done. lib/compare-view.ts:61-68. All four cases read from the saved offers, so old links work. A product with no used offer gives the same view as before. Version 1 is unchanged.
6. Badge - done. compare-table.tsx:100, 107, 112, 127; listing-row.tsx:36; compare-add-panel.tsx:75; compare-bar.tsx:78. source-list.tsx shows only a count of offers and no price, so it needs none. But see findings 1 and 3.
7. "Хамгийн хямд" - done. report-view.tsx:109 gives it only to the first of exact, and a new search has no used offer there.
8. Must not change - done. No change in lib/matching.ts, lib/spec-lists, lib/sources or tests/fixtures. The "same HTML" test passes.

## MEDIUM

[MEDIUM] 1. The page can say "no new one is on sale" when a new one is on sale
File: .claude/worktrees/t010/app/components/compare-table.tsx:112
Issue: "Шинэ нь одоо зарагдаагүй байна" is shown when the offers of this column are all used, but the column does not always hold every offer of the product.
Why: a used listing gets a column of its own in two cases: the saved lists do not know the model (the word "Used" is then part of its name), or its title leaves out the storage, or the RAM when shops sell two sizes. I ran these pairs, both in stock and in one report:
- "Lenovo IdeaPad Slim 3 8GB 256GB" 1,900,000 and the same title with "Used" 1,200,000
- "Apple MacBook Air 13 M4 16GB 256GB" 4,599,900 and "Apple MacBook Air 13 M4 Used" 3,790,000
- "Apple Watch Series 10 46mm" and the same title with "Used"
Each gives two columns. The used column has `used: true`, so it says that no new one is on sale, beside the column that shows the new one on sale. The price and the badge are right; only this sentence is false. The groups must stay as they are (item 4), so the text is the thing to change.
Fix: say only what the column knows, for example "Энд зөвхөн хуучин санал байна". The current text is in the spec, so the user must agree to the new one.

[MEDIUM] 2. A search that finds only used offers says that nothing was found, and hides them
File: .claude/worktrees/t010/app/components/report-view.tsx:112
Issue: with only used offers, `exact` is empty, so the page shows "Баталгаатай, яг ижил бараа олдсонгүй" and tells the reader to shorten the model name. The used offers are in "Төстэй бараа", which is closed at first (app/page.tsx:41), and nothing on the page says that they are there.
Why: before this change these offers were in the open list. Now the reader sees "-" for the prices and bad advice, and can miss the right product. Moving them to near follows the spec; the spec does not say what the empty list should tell.
Fix: when `exact` is empty and `near` has a used offer, say it in the empty card, for example "Зөвхөн хуучин санал олдлоо, доорх жагсаалтаас харна уу", or open the block at first.

[MEDIUM] 3. UNCONFIRMED (estimate) - the badge pushes the price out of the line for a used pick with an error
File: .claude/worktrees/t010/app/components/compare-bar.tsx:78
Issue: on a 360 px phone the line needs about 309 px and has 274 px, so the end of the price is cut.
Why: the line is `truncate`. Width left: 360 - 32 padding - 2 border - 12 padding - 40 button = 274. Text: "Энэ барааг шалгана уу · " 173 + badge 61 + space 3 + price 72 = 309. Without the badge it is 245 and fits. Only the error state is hit; the normal line fits.
Fix: put the badge in the line only when there is no error text, or put the error text on a line of its own.
Check: in the browser at 360 px, get "same_product" with a used pick, and read `scrollWidth > clientWidth` on that line.

## LOW

[LOW] 4. UNCONFIRMED - "Used" at the end of a very long title is lost
File: .claude/worktrees/t010/lib/report.ts:36
Issue: lib/sources/index.ts:53 cuts a title at 180 letters before `saysUsed` reads it, so a "Used" after that place is not seen and the offer counts as new.
Why: the count of 475 saved titles cannot show this, because those titles are already cut. The known used titles are far shorter, so it is rare. No change is needed now.
Check: count the saved titles that are exactly 180 letters long.

Verdict: WARNING - 3 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t010 @ f69117b7f50fb760ad5cb2c41073678deb4ae99c

## Coverage
Checked: the whole diff and spec section T010; in full lib/report.ts, compare.ts, compare-view.ts, compare-picks.ts, used-title.ts, and compare-table, compare-bar, listing-row, report-view, source-list, verdict-card, used-badge; the list part of compare-add-panel. Every use of money(), splitListings and saysUsed in app, lib and worker. Old and new code compared on 20,000 random lists. tsc and eslint (with react-hooks and jsx-a11y): no errors. 11 of the 12 new tests in used-offers.test.mjs fail on the code of origin/main; the 12th guards what must not change.
Not verified: no browser or phone was used, so the look of the badge, the narrow columns and the print page were not seen. No build was made, so the page's JavaScript was not opened to check that title readers stay out; only the imports were read. The full rendered-html file was not run, only 11 tests chosen by name. No live search and no real saved compare from D1 was opened. How often real used titles leave out storage or RAM (finding 1) is not known.
Issue: spec T010 - 8 items: 8 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → n/a (no SDK, native or device code) · text-does-not-fit → finding 3; price cell, shop list, search row and add panel fit by the same sum
Tests: run (294 unit pass, 11 chosen rendered tests pass)

```qri-v1
[{"severity":"MEDIUM","category":"ui-correctness","abstract":"Compare page can say no new offer is on sale while a new one is on sale","file":"app/components/compare-table.tsx"},{"severity":"MEDIUM","category":"ui-correctness","abstract":"Search with only used offers says nothing was found and hides them in a closed block","file":"app/components/report-view.tsx"}]
```
