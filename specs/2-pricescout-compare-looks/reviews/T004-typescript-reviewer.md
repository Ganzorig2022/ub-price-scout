# T004 review: facts of the 24 Galaxy S phones

Range: `origin/main...HEAD` in `.claude/worktrees/t004-galaxy`, head `fd557908ba168e0cdd689b87744ab883947f568f`, merge base `3977e4e`. 5 files, +747 -13. There is no PR yet, so there was no CI result to read. The known rebase conflict is not reported.

## Findings

CRITICAL: none. HIGH: none. MEDIUM: none. LOW: none.

## Issue check

1. One row per model, all 24: **done**. `lib/spec-lists/galaxy-s-details.ts:45-77`, tests `tests/unit/galaxy-s-details.test.mjs:10` and `:19`.
   Proof in a scratch copy: S24 FE removed from the facts file AND from the reading. `compare-readings.mjs` still said 0 differences, exit 0 (23 models). The unit test failed (4 of 4 tests). An extra model `galaxy-s24-lite` made the second test fail.
2. Inches agree with the list: **done**. `tests/unit/galaxy-s-details.test.mjs:15`. With 6.6 in place of 6.7 for the S24 FE the test failed.
3. All facts, plus outer width and height: **done**. No cell is `null`; `PhoneFacts` makes a missing one a type error.
4. Sources named, differences written down: **done**. `galaxy-s-details.ts:5-24`. I opened the named pages again, except one (see Not verified). The S26+ typing mistake (775.8 mm), the 3088 pixels of the S23 Ultra and the three S24 weights of Wikipedia are as the comment says.
5. Weight without mmWave: **done** for 23 of 24 with a source that fits that version, see the table. S23 FE: see Not verified.
6. Newest Android: **done**. S21, S21+, S21 Ultra 15; S21 FE and the three S22 16; all others 17. Wikipedia agrees on each series page. S23 FE 17 is as decided.
7. Colour family: **done**, with a test (`galaxy-s-details.test.mjs:23`).
8. `compare-readings.mjs galaxy-s`: **done**. 24 and 24 models, 312 cells, 0 differences, exit 0.
9. Must not change: **done**. The diff has only the details file, the reading and 3 test files. The details file imports only a type. In the built client code 0 files hold the text of the title reader, 1 file holds the facts. The test "a saved compare with iPads gives the same HTML as before" passes.

Out of scope: nothing.

## Facts checked against sources I opened

Size, battery, main camera, 120 Hz and IP68 of all 24: Samsung Mobile Press. First sale month, newest Android and weight of all 24: Wikipedia. All agree with the file, apart from the differences the file names itself.

| Weight | Where the version without mmWave was seen |
|---|---|
| S21 169, S21+ 200, S21 Ultra 227 | press kit, marked "sub6" (mmWave: 171, 202, 229) |
| S21 FE 177 | press kit, which lists only Sub6 bands; also Samsung UK |
| S22 167, S22+ 195, S22 Ultra 228 | Samsung Canada, marked "sub6" |
| S23 168, S23+ 195, S23 Ultra 233 | Samsung UAE (no mmWave label on that page) |
| S23 FE 209 | press kit, Samsung global newsroom, Wikipedia; no page of one non-US country |
| S24 167, S24+ 196, S24 Ultra 232 | press kit, marked "Sub6" (mmWave: 168, 197, 233) |
| S24 FE 213 | Samsung Pakistan, SM-S721B |
| S25 162, S25+ 190 | press kit, marked "mmWave/Sub6": the same |
| S25 Ultra 218, S25 Edge 163 | Samsung India |
| S25 FE 190 | Samsung Indonesia, SM-S731B |
| S26 167 | press kit, marked "Sub6"; also Samsung UK |
| S26+ 190, S26 Ultra 214, S26 FE 193 | Samsung UK |

The iPhone mistake (both readers took the mmWave weight) was not found in any other model.

Verdict: APPROVE - no findings
Reviewed: .claude/worktrees/t004-galaxy @ fd557908ba168e0cdd689b87744ab883947f568f

## Coverage
Checked: the full diff; `details.ts`, `galaxy-s.ts`, `galaxy-s-details.ts`, `compare-readings.mjs`, the reading and the 3 test files; `npm test`, `npx tsc --noEmit`, `npm run lint`, `compare-readings.mjs galaxy-s`; 4 broken versions in a scratch copy; the built client code; the Samsung, Wikipedia and GSMArena pages above
Not verified: the weight of the S23 FE (209 g) on a page of one non-US country: no such page was found, only the press kit, the global newsroom and Wikipedia
Not verified: the androidheadlines.com page named for the S23 FE beta: it answered 403 to me, so its text was not read
Not verified: that the weights on the Samsung UAE page (S23, S23+, S23 Ultra) are without mmWave: the page does not say it
Not verified: how the page looks in a browser; port and fingerprint reader were read on Wikipedia per series, not for each model
Issue: T004 - 9 items: 9 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean · unrecorded-failure-outcome → n/a · leaver-keeps-access → n/a · unverified-dependency-contract → n/a · pattern-scan-over-bytes → n/a · outside-service-rule → n/a · Assumptions About Real Input → n/a
Real input: n/a - no record stream
Tests: run (267 unit + 35 rendered pass, 0 fail, 0 skipped) · tsc exit 0 · lint exit 0

```qri-v1
[]
```
