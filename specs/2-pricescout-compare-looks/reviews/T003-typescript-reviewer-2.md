# T003 - typescript-reviewer, round 2

Range: `git -C .claude/worktrees/t003-iphone diff origin/main...HEAD`, HEAD 7ce8704, on top of main 966ae34. Scope: the last commit, the file comment and the rebase. Local branch, so no PR state or CI was checked.

## Findings

None. The HIGH and the LOW of round 1 are fixed.

## 1. The eight weights

I fetched each page again on 2027-01-02, in five languages. "With mmWave" means that the page itself says "5G (sub-6 GHz and mmWave)".

| Model | Page | Saved | fr-fr | de-de | ja-jp | en-gb | en-us (with mmWave) |
|---|---|---|---|---|---|---|---|
| iphone-12-mini | 111877 | 133 | 133 | 133 | 133 | 135, with mmWave | 135 |
| iphone-12 | 111876 | 162 | 162 | 162 | 162 | 162 | 164 |
| iphone-12-pro | 111875 | 187 | 187 | 187 | 187 | 189, with mmWave | 189 |
| iphone-12-pro-max | 111874 | 226 | 226 | 226 | 226 | 228, with mmWave | 228 |
| iphone-13-mini | 111873 | 140 | 140 | 140 | 140 | 140 | 141 |
| iphone-13 | 111872 | 173 | 174 | 174 | 173 | 173 | 174 |
| iphone-13-pro | 111871 | 203 | 203 | 203 | 203 | 204, with mmWave | 204 |
| iphone-13-pro-max | 111870 | 238 | 238 | 238 | 238 | 240, with mmWave | 240 |

All eight are right by the spec rule. The iPhone 13 follows the decision (173). The heading of each fr-fr page names the right model.

## 2. The file comment

Every changed sentence is true.
- "The US pages give the weight with mmWave": yes, all eight.
- "which only the US has": yes for these models. The Wikipedia pages of the 12 and 12 Pro and the list of iPhone models say it, and Apple's list (108044) has one separate US model number for each.
- "theirs is from .../fr-fr/": yes for seven. The next line gives the exception, the iPhone 13.
- iPhone 13: 174 in fr-fr, 173 in en-gb and ja-jp. Yes.
- iPhone 17e: 169 in en-us and ja-jp, 170 in en-gb, de-de and fr-fr. Yes.
- iPhone 13 battery: 3227 on its own page and in the list, 3240 on the iPhone 14 page. Yes.
- The unchanged line about the 17 Pro and 17 Pro Max is also true: en-us 206 and 233, en-gb 204 and 231.

The comment in the new test ("1 to 2 g more") is true too.

## 3. The rebase

No assertion was lost or made weaker. I compared the commits before and after the rebase with `git range-diff`, and the two test files with main.
- `tests/rendered-html.test.mjs`: 35 tests and 166 lines with an assert, the same as main. `MACBOOK_TODAY` became `NEXT_DAY` with the same value. Every iPhone cell now expects 2027-01-02. MacBook stays on 2027-01-02, iPad and Galaxy on 2027-01-01.
- `tests/unit/details.test.mjs`: 20 lines with an assert, the same as main. The date is still exact for each group.
- `tests/unit/macbook-details.test.mjs`, `tests/unit/ipad-details.test.mjs` and the MacBook and iPad facts are not in the diff.
- Proved in a scratch copy: a wrong checked date in the iPhone file fails 2 tests, in the MacBook file 1 test. Setting 133, 173 or 238 back to the US weight fails the new test each time.

## 4. The readings

- iphone: 30 models, 420 cells, 0 differences, exit 0.
- macbook: 40 models, 520 cells, 0 differences, exit 0.

The eight weights in `iphone-reading-b.json` were changed after round 1, and the notes there say so. For these cells the 0 differences is not an independent check. My own reading in part 1 is.

Verdict: APPROVE
Reviewed: .claude/worktrees/t003-iphone @ 7ce8704ae8c05f686db8d197b8bec86f104ca6d2

## Coverage
Checked: the diff of the last commit, the file comment, range-diff of the rebase, both conflict files against main. Apple pages 111870 to 111877 in en-us, en-gb, fr-fr, de-de and ja-jp; pages of the 17 Pro, 17 Pro Max and 17e; Apple 108044; Wikipedia pages of the iPhone 12, 12 Pro, 13, 14 and the list of models. Both reading scripts. npx tsc --noEmit: 0 errors. npm run lint: 0 problems. The worktree is clean after the runs.
Not verified: the other facts of the 30 models were not read again, round 1 did that and they did not change.
Not verified: which iPhone 13 weight is physically right, Apple's own pages say 173 g and 174 g; 173 is the decision from the brief.
Not verified: no browser look at the drawings, no dark mode, no print, no live site.
Issue: T003 in the brief - the one open item of round 1 (item 3, weights and comment) is done · the other 6 were done in round 1 · out of scope: 0
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a | leaver-keeps-access → n/a | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → n/a | Assumptions About Real Input → n/a (static data)
Real input: n/a - no record stream
Tests: run (npm test: 274 unit + 35 rendered = 309 pass, 0 fail, 0 skipped)

```qri-v1
[]
```
