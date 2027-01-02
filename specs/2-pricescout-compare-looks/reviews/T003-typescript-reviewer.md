# T003 - typescript-reviewer

Range: `git -C .claude/worktrees/t003-iphone diff origin/main...HEAD`, 5 files, HEAD d71ba3e. Local branch, so no PR state or CI was checked.

## Findings

### 1. HIGH - issue item 3 not done: seven iPhone 12 and 13 weights (and maybe the iPhone 13) are of the US mmWave version
`lib/spec-lists/iphone-details.ts:35,37,59,61,63,65,91,93`, and the comment on line 11.

The spec says "Weight: the version without mmWave", and the header of `compare-readings.mjs` says "Two weights: the one without mmWave". The saved weights come from the en-us pages. Those pages say "5G (sub-6 GHz and mmWave)". Apple's pages for other countries say "5G (sub-6 GHz)" and give a lower weight. Both readers used the en-us page, so the 0 differences hide it.

| Model | Saved | Without mmWave | Read from Apple |
|---|---|---|---|
| iphone-12-mini | 135 | 133 | de-de, fr-fr, ja-jp 111877 |
| iphone-12 | 164 | 162 | en-gb, fr-fr, ja-jp 111876 |
| iphone-12-pro | 189 | 187 | de-de, fr-fr, ja-jp 111875 |
| iphone-12-pro-max | 228 | 226 | de-de, fr-fr 111874 |
| iphone-13-mini | 141 | 140 | en-gb, de-de, fr-fr, ja-jp 111873 |
| iphone-13 | 174 | 173 or 174, Apple disagrees | 173: en-gb, ja-jp 111872. 174: de-de, fr-fr 111872 |
| iphone-13-pro | 204 | 203 | de-de, fr-fr, ja-jp 111871 |
| iphone-13-pro-max | 240 | 238 | de-de, fr-fr, ja-jp 111870 |

Seven values are wrong by the spec. The iPhone 13 needs a decision: 173 fits the lower value that the Wikipedia page also gives (173-174 g).

What the user sees: 1 to 2 g too much on the page. It is small, but the rule was decided, and `galaxy-s-details.ts:8-9` already follows it ("only US models have mmWave").

The comment on line 11 is wrong too. It says Wikipedia differs from Apple for the 12, 12 mini, 13 and 13 mini and "Apple's are here". Wikipedia's 162, 133, 173 and 140 g ARE Apple's numbers, for the version without mmWave.

Fix: change the weights, change line 11 to say which page the weight is from, and change the same cells in `iphone-reading-b.json` after that reader opens the pages. The en-gb address is not enough for 111877, 111875, 111874, 111871 and 111870: it returns the US text with mmWave. Use fr-fr or de-de there. A pinned test of these weights would stop a return to the US page.

The weights of the iPhone 14 to 17, Air, Duo, 16e, 18 Pro and SE are the same on a page without mmWave, except the 17e (finding 2).

### 2. LOW - two differences between sources are not in the file comment
`lib/spec-lists/iphone-details.ts:4-12`.
- iPhone 13 battery: the Wikipedia pages "iPhone 13" and "List of iPhone models" say 3227 mAh, the "iPhone 14" page says 3240 mAh. 3227 is the right one to keep. Only the note in `iphone-reading-b.json` says it.
- iPhone 17e weight: Apple en-us and ja-jp say 169 g, Apple en-gb, de-de and fr-fr say 170 g. No page lists mmWave for it, so the rule does not choose.

Fix both in the same edit as finding 1.

## Items
1. done - `tests/unit/iphone-details.test.mjs:12-23`. Proved in a scratch copy: with iphone-16-plus taken out of the facts AND the reading, the script says 0 differences and the unit tests fail. An extra model and a doubled id fail too.
2. done - `tests/unit/iphone-details.test.mjs:17`. Proved: 6.1 changed to 6.3 on the iPhone 15 fails.
3. partly - all facts are there and the sources are named; weights: finding 1, comment: finding 2.
4. done - `lib/spec-lists/iphone-details.ts`, the four family lists, and `tests/unit/iphone-details.test.mjs:26-29`.
5. done - sizes, weights (204, 231, 211, 249 g), screen and water match the en-gb pages that say "Dual SIM (nano-SIM and eSIM)". Batteries 3988, 4823, 4056, 5391 are the ones Wikipedia marks "physical SIM".
6. done - 420 cells, 0 differences, exit 0. The cells of finding 1 must change in both files.
7. done - the "same HTML" test passes, and no file of the must-not-change list is in the diff.

Out of scope: nothing. The two changed date lines in the older tests are needed by the new checked date.

Verdict: BLOCK - 1 HIGH
Reviewed: .claude/worktrees/t003-iphone @ d71ba3e35d0877918459ab10504ae9f6aafb9fa5

## Coverage
Checked: all 30 models against pages I fetched again on 2027-01-02. Apple en-us for all 30 (en-gb for the 17 Pro, 17 Pro Max, 18 Pro, 18 Pro Max): width, height, weight, inches, resolution, 120 Hz, port, unlock, water, main camera, and the Pencil of the Duo. Wikipedia model pages and "List of iPhone models": first sale month, battery, 60 or 120 Hz. IOS_27: all 30 models are in its list of supported devices. Weight of every model also on at least one Apple page without mmWave. tsc --noEmit and eslint clean. iphone-details.ts has only an `import type`, and the title reader pattern is in dist/server and not in dist/client.
Points asked for: iPhone 13 is 3227 (two pages against one), iPhone 14 Pro 3200, the two-battery models right, 60 Hz on the iPhone 12 family, 16e and 17e, 120 Hz on the 17 and Air, 12 MP up to the iPhone 14 and 14 Plus and 48 MP from the 14 Pro, Lightning up to the 14 family and the SE, USB-C from the 15, SE IP67, all of them get iOS 27, 12 mini and 12 Pro Max 2020-11, 14 Plus 2022-10, 15 Plus and 16 Plus in September.
Not verified: batteries, first sale months and 60 Hz come from Wikipedia only, Apple does not give them on its spec pages.
Not verified: which iPhone 13 weight is right without mmWave, Apple's own pages say 173 g (en-gb, ja-jp) and 174 g (de-de, fr-fr).
Not verified: no browser look at the drawings of the 28 new models, no dark mode, no print, no live site.
Issue: T003 in the brief - 7 items: 6 done, 1 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a | leaver-keeps-access → n/a | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → n/a | Assumptions About Real Input → n/a (static data)
Real input: n/a - no record stream
Tests: run (npm test: 268 unit + 35 rendered pass, 0 fail)

```qri-v1
[{"severity":"HIGH","category":"data-integrity","abstract":"Saved iPhone 12 and 13 weights describe the US mmWave version, not the version the spec requires.","file":"lib/spec-lists/iphone-details.ts"},{"severity":"LOW","category":"data-integrity","abstract":"The file comment omits two known differences between sources for battery and weight.","file":"lib/spec-lists/iphone-details.ts"}]
```
