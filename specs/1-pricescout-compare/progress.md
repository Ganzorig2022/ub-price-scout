# Progress - spec 1 Product Compare

Rules for any session that writes this file: under 15 000 bytes (`wc -c`) · **Next step** is one line · each line at most 300 characters · detail goes to `progress-archive-<date>.md` · **Open decisions**: waiting questions only (decided → `Decided:` in Fields; none → no line).
Base `main` (spec started at a3cabe6). Merge rule: brain merges (global CLAUDE.md, his own GitHub repos). No CI in the repo: the gate is the task's `proves:` run locally.
PRs merged: #3 (ff9765c) · #4 (29bcf5c) · #5 (1e66387) · #6 (44af2b2) · #7 (98ac85e) · #8 (52f8172) · #9 (f80ec8a) · #10 (31bc406) · #11 (7782921) · #12 (41c23f2) · #13 (ec3eb53) · #14 (5491389) · #15 (e441687) · #16 (1322ba4, README)

## Fields
- Name: Pricescout-Product-Compare
- Tracker: none - specs/1-pricescout-compare/spec.md
- Goal: search any product, tick 2-4 results or add one by name, see them side by side on a phone (price range, shops, specs), share as a link
- Done-condition: live site on the user's phone: search "iPad Air", tick 2, add a third by name, see all 3, open the saved link on another device
- Decided: specs from title + search answer + saved lists (iPads first) · list wins, else show every shop's value · missing = "Заагаагүй" · used prices dated, no sellers or phones · no paid services
- Decided 2027-01-01: plan approved (start T001) · price range from the same search · lists: iPad, iPhone + Galaxy S, MacBook · Claude deploys T008 after the local smoke
- Decided 2027-01-01: T002 memory part is rebuilt: a few allowed forms, everything else gives no value; at most 2 review rounds, then ask again
- Decided 2027-01-01: T011 (MacBook fixes) runs next to T004, before the deploy · the two extra memory checks of T002 stay (title against shop fields; shop RAM equal to or above storage)
- Decided 2027-01-01: compare: different RAM = two products (only when the model is sold with several RAM sizes) · Cellular = its own product; an iPad title that says nothing counts as Wi-Fi
- Decided 2027-01-01: T012 (site-wide limit) and T013 (shops that sell first, names that differ look different) are merged before the deploy
- Decided 2027-01-01: three T007 findings are fixed before the deploy (T014): keep old results, name silent shops, true error reason
- Decided 2027-01-01: T013: two names with the same first 12 letters always get the small line, no guess where the screen cuts; one review more than 3 is allowed for it
- Must not change: old ?report= links, the report screen, 20 scans/hour, Facebook text never saved. Exception: accessories leave the price range
- Platform rules: free Cloudflare Workers + D1, no new shop requests, blocked data = not stated, saved in the existing `scans` table, no migration, repo is PUBLIC
- Plan review: 2027-01-01 · 15 gaps, 15 taken

## Done
- T001 price range without accessories and Plus models · PR #3 · local: npm test 57 + 9, tsc, lint pass; 294 real titles compared · smoke NOT run (T008) · cost: 5 runs · 31m · out 304k · cache-w 1084k
- T003 saved iPad list and matchModel · PR #4 · local: 85 unit tests, tsc, lint pass; 39 of 56 real iPad titles match, all right · smoke NOT run (no page uses it yet) · cost: 6 runs · 150m (queue waits inside) · out 506k · cache-w 1629k
- T009 saved iPhone and Galaxy S lists (54 models) · PR #5 · local: 99 unit tests, tsc, lint pass; second reading 270 cells, 0 open · smoke NOT run (no page uses it yet) · cost: 3 runs · 30m · out 278k · cache-w 1104k
- T002 read specs from title and search answer · PR #6 · local: 146 unit tests, tsc, lint, build pass; 748 real values, 0 lost or changed · smoke NOT run (no page shows specs yet) · cost: 8 runs · 120m · out 1290k · cache-w 4273k
- T010 saved MacBook list (40 models) · PR #7 · local: 160 unit tests, tsc, lint, build pass; second reading 175 cells, 0 open; 35 of 38 real titles match · smoke NOT run (no page uses it yet) · cost: 3 runs · 27m · out 296k · cache-w 1101k
- T011 real MacBooks in the price range, with their memory · PR #8 · local: 168 unit tests + 9, tsc, lint, build pass; 341 real listings compared, "MacBook Air" exact 29 → 37 of 38, 0 other products changed · smoke NOT run (T008) · cost: 4 runs · 31m · out 140k · cache-w 817k
- T004 compare logic and used iPad prices · PR #9 · local: 200 unit tests + 9, tsc, lint, build pass; tried on reports from real shop answers · smoke NOT run (no page uses it yet) · cost: 6 runs · 40m · out 341k · cache-w 1654k
- T005 save and open a compare link (API) · PR #10 · local: 205 unit tests + 10, tsc, lint pass; curl on a local D1, all cases · smoke NOT run on the live site (T008) · cost: 5 runs · 14m · out 237k · cache-w 1348k
- T006 compare page for 2-4 products · PR #11 · local: 211 unit tests + 14, tsc, lint pass; browser smoke at 390 and 1100 px and in the iPhone simulator · real phone NOT run (T008) · cost: 3 runs · 15m · out 255k · cache-w 1463k
- T012 refused requests do not use up the site-wide limit, IPv6 by /64 · PR #12 · local: 218 unit tests + 14, tsc, lint pass; 5 of 7 new tests fail on the old code · real D1 NOT run (T008) · cost: 4 runs · 6m · out 116k · cache-w 589k
- T007 tick 2-4 products, add one by name · PR #13 · local: 231 unit tests + 19, tsc, lint pass; browser smoke at 390 px · real phone NOT run (T008) · cost: 4 runs · 50m · out 233k · cache-w 1204k
- T014 add by name: results kept, silent shops named, true error reason · PR #14 · local: 235 unit tests + 19, tsc, lint pass; browser smoke at 390 and 320 px, faked answers · real phone NOT run (T008) · cost: 4 runs · 16m · out 93k · cache-w 521k
- T013 compare: shops that can sell first, a line under names that start the same · PR #15 · local: 244 unit tests + 21, tsc, lint pass; browser smoke at 390 and 320 px · real phone NOT run (T008) · cost: 7 runs · 54m · out 462k · cache-w 2033k
- T008 README and deploy · PR #16 · live code 04e6f64c (main 1322ba4), then LIMIT_SALT set = version 50b0ce8c; rollback e7ded089 · live: API checks and 10 browser steps at 390, 320 and 1100 px pass (smoke-T008.md), 0 errors in the live log · done-condition on the user's phone: passed (user, 2027-01-01, on 04e6f64c) · cost: 1 run · 10m · out 44k · cache-w 332k

## Open findings
- T008 parked (small, seen live): the report says "no price range" right above a mixed price range; add by name lists sold-out A-series first for "Tab S10"; an old report says "31882 minutes ago"; picks stay in the bar on an unrelated report; two same-looking "Best Computers" rows → smoke-T008.md
- T008 Not tested: 4 products live, shop links, dark mode, rate limit refusal, print → smoke-T008.md
- T013 not fixed (LOW): an equal price is written under both products; names that are already clear can get the line too (user's choice); a letter saved as two characters ("й") counts as another start, 0 of 395 saved titles; a made-up name of very wide letters can get no line · lib/compare-view.ts:134
- T013 Not verified: real phone, Safari, large text, fallback font, screen reader, Latin/Cyrillic look-alike letters → smoke-T013.md, reviews/T013-react-reviewer.md
- T014 not fixed (LOW, from T007): the add panel itself scrolls 8 px sideways · app/components/compare-add-panel.tsx
- T014 not fixed (LOW): a new answer swaps the rows in place, so a tap at that moment can tick another product · app/components/compare-add-panel.tsx:61
- T014 Not verified (react): phone keyboard and focus, scroll place, 390 px with an error over a kept list, no render test of the panel → reviews/T014-react-reviewer.md
- T014 not fixed (LOW): a search where every shop is silent replaces the earlier results, and its text has no product name, so it can read as the reason of a later error · lib/compare-picks.ts:133, 143
- T014 Not verified (silent failures): browser, phone, how often all shops are silent → reviews/T014-silent-failure-hunter.md
- T007 not fixed (MEDIUM, unconfirmed): at 320 px the seller name and the "cheapest" badge can run into the price · app/components/listing-row.tsx:8, 42
- T007 not fixed (LOW): one listing from two searches can be ticked twice (then a 409); the wrong-pick line cuts the price on a computer; keyboard focus can hide behind the bar · report-view.tsx:44, compare-bar.tsx:74, 133
- T007 Not verified (react): real phone, Safari, screen reader, print, no tests of taps in the panel → reviews/T007-react-reviewer.md
- T007 not fixed (LOW): iOS before 16 cannot send (no AbortSignal.timeout); an old error returns after "remove all"; unconfirmed: button stays locked when the page load is stopped · compare-add-panel.tsx:34, compare-bar.tsx:26, 35
- T007 Not verified (silent failures): browser, phone, Worker over its limits, old iOS → reviews/T007-silent-failure-hunter.md
- parked: POST /api/scan checks no origin or content type, so another site could use up a visitor's 20 searches (old, not tried) · app/api/scan/route.ts
- T007 Not verified (security): browser and phone, blocked storage, rest of lib/compare.ts, dependency audit → reviews/T007-security-reviewer.md
- T012 not fixed (MEDIUM, old): the site-wide limit refuses everybody with no log line, and the text says "your" limit · lib/rate-limit.ts:82
- T012 not fixed (LOW): two missing-row errors share one text; the DELETE reads the whole table on each call; /share serves when the limiter is down (old); one IPv6 connection with a /56 (20 or more /64) can still fill a limit, the file comment says more than that · lib/rate-limit.ts:71, 79-81, app/share/route.ts:33
- T012 Not verified: real D1 and Worker, free plan numbers → reviews/T012-security-reviewer.md, reviews/T012-silent-failure-hunter.md
- T006 not fixed (MEDIUM): "not found" / "try again" reason is not logged; unconfirmed: no script file → loading for ever; unconfirmed: names under the clock in the installed iPhone app (T008) · app/compare/page.tsx:25, 83, compare-table.tsx:198
- T006 not fixed (LOW): 5 findings (dropped values leave no sign, share button, installed app, screen reader, phone clock) → PR #11, reviews/T006-silent-failure-hunter.md, reviews/T006-react-reviewer.md
- T006 Not verified: real phone, installed app, real share sheet, screen reader, lost network, live site → reviews/T006-react-reviewer.md, reviews/T006-silent-failure-hunter.md
- T005 not fixed (LOW): saved compares are never deleted, 14-99 KB each · app/api/compare/route.ts
- T005 not fixed (LOW): a broken upload says "pick again", no test; a damaged row can put ~20 characters of its text in the scan log · app/api/compare/route.ts:31, app/api/scan/route.ts:58
- T005 not fixed (LOW): an unreadable saved report answers 503 "try later" for ever (old) · app/api/scan/route.ts
- T008: first compare POST took 16 ms CPU live, a search 39 ms (Workers free names 10 ms), all answered "ok" · watch for error 1102 → smoke-T008.md
- T005 Not verified: real Worker and D1, real 15-shop reports, `?report=` in a browser → reviews/T005-typescript-reviewer.md, T005-security-reviewer.md, T005-silent-failure-hunter.md
- T004 not fixed (LOW): the name depends on the ticked listing ("8 GB / 256 GB" or "256 GB"); across two searches one listing with no RAM can show in two columns · lib/compare.ts:280, 334
- T004 not fixed (LOW): a cheap used iPad can lose its model by the same-name price rule; a sold-out cheap accessory gets no mark · lib/compare.ts:241, 129
- T004 not fixed (LOW): one impossible RAM text keeps silent offers out of the other products; cheap same-name listings leave the shop list; with 2 listings an accessory can be the lowest price · lib/compare.ts:247, 122
- T004 not fixed (LOW): an iPad title with "сим" or "no sim" gets no saved model · lib/spec-lists/ipad.ts
- T004 Not verified: CPU on a real Worker, a real D1 report, used prices on the poster by a second person → reviews/T004-typescript-reviewer.md, reviews/T004-silent-failure-hunter.md
- T011 not fixed (MEDIUM): no test fails when the two-sizes rule or the "M2 SSD" guard is removed · tests/unit/matching.test.mjs
- T011 not fixed (LOW): Intel title with "SSD M2" reads as an M2 chip; "Liquid Retina" titles stay near; "Зөөврийн компьютер MacBook" gives no memory · lib/matching.ts:107-124
- parked: a part title with no core count ("MacBook Air M1 logic board") is exact, so a part can be the lowest price (old rule) · lib/matching.ts
- T011 Not verified: live shop searches, CPU on Workers → reviews/T011-typescript-reviewer.md
- not fixed (MEDIUM and LOW): odd titles read wrong by the saved lists and lib/specs.ts, T002 3 lines · T003 4 lines · T009 6 lines · T010 3 lines → progress-archive-2027-01-01.md
- T002 Not verified: CPU on a real Worker, live shops, shop fields of MacBooks → reviews/T002-typescript-reviewer.md
- T010 Not verified: no real MacBook Pro or Unegui titles, no run on Workers, no caller → reviews/T010-typescript-reviewer.md
- T009 Not verified (6 lines): no real iPhone ads, no run on Workers, no build → reviews/T009-typescript-reviewer.md
- parked: SEGU's site changed (no `__NEXT_DATA__`), the adapter reads nothing · lib/sources/zochil.ts
- parked: PC-Mall.mn fails on its certificate chain from this Mac; not tested from the live Worker · lib/sources/pcmallmn.ts
- parked: Best Computers stock is always "unknown"; 2 of 2 opened iPad pages were sold out · lib/sources/bestcomputers.ts:14
- parked: real products with "pencil", "screen" or "хайрцаг" in the title are dropped as accessories (old rule, "iPad Air + Pencil Pro" set) · lib/accessories.ts
- T001 not fixed (MEDIUM, old): "iPad Air 11 Wi-Fi+Cellular Magic Keyboard", "Compatible with iPad Bluetooth Keyboard" are exact · lib/accessories.ts:25
- T001 not fixed (MEDIUM, new): "Tablet with Keyboard Lenovo Tab P12", "Бэлэг: Keyboard. iPad Air 11 M2" are dropped · lib/accessories.ts:44
- T001 code-reviewer Not verified (5 lines): no live shop search, no run on Workers → reviews/T001-code-reviewer.md
- T003 Not verified: no Facebook or Unegui titles, no run on Workers, no callers → reviews/T003-typescript-reviewer.md
- parked: a product address with a bad "%" (`/100%-new`) makes `decodeURIComponent` throw and stops that search's listings · lib/accessories.ts

## Open decisions (for the user)

## Next step
Spec closed 2027-01-01: goal-verifier PASS, done-condition passed on the user's phone, spec files committed with a docs PR. New work starts from **Open findings**, as a new issue or spec
