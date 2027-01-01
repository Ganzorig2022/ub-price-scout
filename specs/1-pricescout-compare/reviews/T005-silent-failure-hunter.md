# T005 silent-failure review, round 2 (commit 894c649, diff 6c3844b..894c649)

No CRITICAL, HIGH or MEDIUM. Findings 1, 3, 5 and 6 of round 1 are fixed. One new LOW, not worth another round.

## Round 1 findings

| # | Status | Proof |
|---|---|---|
| 1 scan save logs the report, not the reason | fixed | `app/api/scan/route.ts:41` uses `databaseReason(error)`. The new test expects "disk full"; I read the test and did not run it (it needs the build) |
| 3 damaged row has no log line | fixed on the compare route | `{SECRET` gives 404 and one line with the id only, on GET and on POST |
| 5 compare row without products answers 200 | fixed | `version: 2` gives 404 and a log line; the new unit cases pass |
| 6 413 catch hides other read errors | fixed | a failed body stream gives 400 and the reason in the log; only `too_large` gives 413 |
| 2 and 4 | not repeated | 2 is checked in T008, 4 is listed as not fixed |

## LOW

### [LOW] 1. A failed body read tells the visitor to pick again, not to try later
- Location: `app/api/compare/route.ts:31`
- Issue: a read error that is not `too_large` is a transport fault, but the answer is `bad_request` (400): "the data of the chosen products is wrong, refresh the page and choose again". The picks can be correct. Confirmed on the built route with a body stream that fails. My round 1 text allowed "400 or 503"; 503 fits the task's rule better.
- Impact: small. Most such errors mean that the visitor's connection is gone, so nobody reads the answer. When somebody does, they refresh and lose correct picks instead of pressing the button again.
- Fix: answer 503 with a "try again" text. No test covers this branch; a request whose `ReadableStream` body calls `controller.error()` does it in a few lines, in the existing test.

## Checked and found clean
- New catch, run on a copy of the build: an `Error` and a thrown string both give 400 with the reason in the log. A stream that is too long without content-length still gives 413 with no log line. An empty body gives 400. None of them spends the budget.
- `readRow`: called only for a row that exists. An unknown id and a normal report write no log line. Two damaged rows in one POST write two lines. The log holds the id and none of the row's text. In GET it is inside the `try`, and it cannot throw.
- `readSaved`: a compare of another version is neither compare nor report, so it can never be used as a report.
- `too_large` has a code, so all refusals of the picks have one shape. The text match `"too_large"` fits both throws in `lib/request-body.ts`.
- Changed test: the old "no log lines" check is now an exact list of the expected lines, which is stronger.
- pipefail: no shell scripts in the diff.

## Coverage
Checked: the whole diff 6c3844b..894c649; `app/api/compare/route.ts` and `lib/compare-request.ts` in full, `app/api/scan/route.ts` POST and GET. Ran `r2.mjs` in the scratchpad `t005-sfh/` on a copy of the worktree's `dist` (it holds the new log texts) in Node with an in-memory SQLite: 5 kinds of request body, 4 kinds of row, one POST with two damaged rows.
Not verified: a real dropped upload in workerd or on the live site, only a simulated stream error in Node; the live site after a 413 (T008); whether the copied `dist` was built from exactly 894c649; real D1 failures; CPU time of a POST on the free plan; `npm test` with the changed rendered-html test, tsc and lint; deletion or expiry of saved rows (no such path exists in the files I read).
Tests: run (205 pass, `npm run test:unit`)

Verdict: WARNING
Reviewed: .claude/worktrees/t005-compare-api @ 894c6496cb1cea7611abd7b259742bfbee5f300a

```qri-v1
[
{"severity":"LOW","category":"error-handling","abstract":"Failed body read tells the visitor to pick again instead of retrying","file":"app/api/compare/route.ts"}
]
```
