# T008 - react-reviewer

Range: `origin/main...HEAD` in `.claude/worktrees/t008-rows`, commit 0a22d00. 9 files, +490 -57.

No CRITICAL and no HIGH finding. Two MEDIUM, one LOW. All three are about the gate for T003-T005. The page itself is clean.

## Findings

[MEDIUM] 1. The script says "0 differences" when a model is missing in BOTH files
File: specs/2-pricescout-compare-looks/compare-readings.mjs:54 (`IDS`)
Issue: for iphone, galaxy-s and macbook the ids come from the facts file itself (`IPHONE_IDS` and so on), not from the saved list. Only the ipad group uses its list.
Why: today the facts file has 2 of 30 iPhones. A reading with the same 2 gives "28 cells compared, 0 differences", exit 0 (run). If T003 forgets a model and the second reader takes the ids from the facts file, the gate is green with a model that nobody read. A model missing on ONE side is caught. The test that the spec asks of T003-T005 (list against details) would also catch it, but it does not exist yet.
Fix: take the ids from `iphoneList`, `galaxySList` and `macbookList`, as for the iPads, and report "not in the facts file" for an id without details. Keep the unit test on the sample models. Or at least print "2 of 30 models of the list" and exit 1 when the numbers differ.

[MEDIUM] 2. No rule for an iPhone that has two battery sizes
File: specs/2-pricescout-compare-looks/compare-readings.mjs:26 (`"battery": 3561, mAh, the typical value`)
Issue: Wikipedia gives two batteries, physical SIM and eSIM only, for four models of the list: 17 Pro 3988 / 4252, 17 Pro Max 4823 / 5088, 18 Pro 4056 / 4288, 18 Pro Max 5391 / 5567 mAh. The row takes one number, and the header does not say which. The rule for two weights speaks only of mmWave.
Why: two readers may choose differently (a difference that no source settles), or both may choose the eSIM one. Then the gate is green and the page shows a battery that the physical SIM phone does not have.
Fix: decide it before T003 starts and write one line in the header, for example "two batteries: the one with a physical SIM", and the same for the weight. The comment in iphone-details.ts should name the choice. No change of the type is needed.

[LOW] 3. Cells that nobody found, and a model written twice, are not visible in the result
File: specs/2-pricescout-compare-looks/compare-readings.mjs:78-98
Issue: `null` against `null` counts as a compared and equal cell. With every cell null on both sides the function reports 28 cells and 0 differences (run). A model key that stands twice in the JSON is also silent: `JSON.parse` keeps the last one (run, exit 0).
Why: `null` on both sides is allowed by design, but the last line does not tell the person how many of the 1400 cells were really confirmed.
Fix: print the count, for example "390 cells compared, 4 of them not found by both". Exit code as now.

## The items

1. One list of rows: done. app/components/compare-table.tsx:26-57. Phone and MacBook rows are the decided ones, "Порт" is one row, the iPad order is the same.
2. Whole-group truths: done. lib/spec-lists/details.ts:83. Duo: Apple's page says "Supports Apple Pencil (USB-C)", own fact in iphone-details.ts:33.
3. System row: done. compare-table.tsx:58-64, 194-206, 260. Label, badge text, three colours and both grey texts are tested.
4. "Шалгасан": done. `OsCell` prints `device.checked`; tested with a different date on one product.
5. iPad weight: done. Not in the ipad rows; shown in a mixed compare when it is there. Tried in a scratch copy with a weight on all iPads: the "same HTML" tests stay green.
6. compare-readings.mjs: done as asked. Exit 1 for a difference, a model missing on either side, no file, a broken file, zero cells, wrong group. Exit 1 also through a symlink, a linked folder and a path in other letter case. What still gives a false green: findings 1 and 3.
7. Row form: done. Tried with tsc and factText in a scratch copy: iPhone SE 2022 (Touch ID in the home button, battery null), iPhone 12 mini with "18.7", MacBook Neo ("Touch ID (512 GB)", "2 x USB-C"), MacBook Pro 13 M1 (Touch Bar, no MagSafe), 14 M3 Pro (11-12 / 14-18), weight as a number on the iPads. All type check and print right. A left-out fact is a type error. Read at the source and it fits: PROLED 16.3" is "OLED, 120 Hz" with its own weight. Missing is only the rule of finding 2.
   Note for T009: the unit test "one iPad in the shape of all devices" in tests/unit/ipad-details.test.mjs compares the whole object, so T009 must add the weight there too.
8. iPad fixtures: done. Not in the diff, and green.
Files that must not change: none of them is in the diff. Nothing out of scope.

## Facts of the six samples, read today with curl

- iPhone 16 (121029, Wikipedia): 71.6 x 147.6 mm, 170 g, 2556 x 1179, USB-C, Face ID, 48 MP, IP68, 60 Hz, 3561 mAh, September 20, 2024: all agree.
- iPhone Duo (apple.com, Wikipedia): 164.6 x 117.8 mm open, 254 g, 2670 x 1878, 120 Hz, 48 MP, IP68, USB-C, Touch ID, USB-C Apple Pencil, 4883 mAh, October 23, 2026: all agree.
- MacBook Air 13 M4 (122209, Wikipedia): 11.97 x 8.46 in, 1.24 kg, 2560 x 1664, 2 x Thunderbolt 4, MagSafe 3, Touch ID, 18 h video, CPU 10, GPU 8 or 10, no fan, March 12, 2025: all agree.
- MacBook Pro 16 M5 Max (126319, Wikipedia): 14.01 x 9.77 in, 2.15 kg, 3456 x 2234, mini-LED 120 Hz, 3 x Thunderbolt 5, HDMI, SDXC, MagSafe 3, Touch ID, 22 h video, CPU 18, GPU 32 or 40, March 11, 2026: all agree. Fan: Wikipedia has a row "Number of fan(s)" with 1 or 2 for the MacBook Pro tables; I did not tie the number to this exact model.
- Galaxy S24 (samsungmobilepress.com, Wikipedia): 70.6 x 147 mm, 167 g without and 168 g with mmWave, 120 Hz, 50 MP, 4000 mAh, IP68, 2340 x 1080, USB-C, reader under the screen, Android 17, January 31, 2024: all agree.
- Galaxy S26 Ultra (samsungmobilepress.com, Wikipedia): 78.1 x 163.6 mm, 214 g, 120 Hz, 200 MP, 5000 mAh, IP68, 3120 x 1440, USB-C, Android 17, March 11, 2026: all agree. Fingerprint reader under the screen: agrees (Wikipedia).
- Newest systems: iOS 27, macOS 27 and Android 17 agree with Wikipedia.

Verdict: WARNING - 2 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t008-rows @ 0a22d0011ad8167a78fc6fc64840e1cde3696c8a

## Coverage
Checked: the whole diff; details.ts, compare-table.tsx, ipad-details.ts and the three phone and MacBook lists; spec.md and progress.md; tsc and lint (clean, react-hooks is configured); `npm test`; the new tests against the old code in a scratch copy (4 rendered tests fail there; both unit files fail at import, so their single tests were not shown to fail one by one); about 25 runs against compare-readings.mjs with broken input; the built browser files hold none of four texts that stand only in the title readers; odd ids ("constructor", "__proto__", "") give null; git state of the worktree is unchanged; screenshots mixed4-320, ipad-mac-320, phones4-320, phones2-320, mixed4-1100; the six samples at their sources.
Not verified: no browser opened by me, only 5 of the 15 screenshots read; print, dark mode, enlarged text and a real iPhone not looked at; the live link 9b2bbd3def93 not opened; the fan count not tied to the exact 16-inch M5 Max; facts of models outside the six samples checked only where a finding or item 7 names them.
Issue: no tracker, spec T008 - 8 items: 8 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → n/a (no library setup, native call or device) | text-does-not-fit → clean (320 px: badge "iPadOS 26.7" about 110 px of 119; longest label with "Ялгаатай" about 271 px of 274)
Tests: run (298 pass: 263 unit + 35 rendered)
Lifecycle: no subscription, timer, request or stored data is added, so there is nothing to clean up or revoke.

```qri-v1
[{"severity":"MEDIUM","category":"test-eval","abstract":"The readings script passes when a saved model is missing in both files","file":"specs/2-pricescout-compare-looks/compare-readings.mjs"},{"severity":"MEDIUM","category":"test-eval","abstract":"The reading rules do not say which battery counts for iPhones with two sizes","file":"specs/2-pricescout-compare-looks/compare-readings.mjs"},{"severity":"LOW","category":"observability","abstract":"The script result hides cells that both readings left as not found","file":"specs/2-pricescout-compare-looks/compare-readings.mjs"}]
```
