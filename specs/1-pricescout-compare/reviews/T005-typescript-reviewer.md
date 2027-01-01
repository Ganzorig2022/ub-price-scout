# T005 review, round 2 - typescript-reviewer

Scope: `git diff 6c3844b..894c649` in `.claude/worktrees/t005-compare-api` (5 files, 40 added, 10 removed), and the 7 items again on the full task diff `origin/main...HEAD`. No PR exists yet, so merge readiness and CI could not be read.

## Round 1 findings

- 1 (HIGH, 413 body): fixed. `lib/compare-request.ts:10`, `app/api/compare/route.ts:28-29`. Seen on the local server: `{"error":"...","code":"too_large","picks":[]} [413]`. The test asserts the body.
- 2 (LOW, unchecked compare row): fixed. `lib/compare-request.ts:51-52` accepts only version 1 with an array in `products`. A version 2 row answered 404 on both GET routes and `report_missing` as a pick.
- 3 (LOW, whole report in the scan POST log): fixed. `app/api/scan/route.ts:41` uses `databaseReason`; the test forces a failed insert and reads the logged reason.
- 4 (LOW, request after a 413 on local `wrangler dev`): open on purpose, checked on the live site in T008.

## New findings

### LOW

**5. A damaged row can still put a few letters of its text in the log of the scan GET** - `app/api/scan/route.ts:53,58`
This GET parses the row itself, so for a damaged row the logged reason is the `JSON.parse` message, and Node puts a short piece of the text in some of those messages. Run in Node 22: `Unexpected token 'o', ..."ords","x":oops, "mor"... is not valid JSON`. The compare route logs only the id for the same row. It is about 20 characters of a saved report, only when a row is damaged, so no user is hurt; it only makes "never its text" untrue on this route. Not introduced by the fix pass: the line is from 6c3844b. Small fix if the file is opened again: log only the id when the parse fails.

Nothing else found in the new lines. An aborted or unreadable body now answers 400 with a log line and is no longer called too long.

## Issue check

1. done - not touched by the fix; `lib/compare-request.ts:27-45`, `app/api/compare/route.ts:42,48`
2. done - the order is the same; the test still proves no budget row after refused bodies, and a 429 while the `scans` table is missing
3. done - one `inArray` query over distinct ids; compare, version 2 and broken rows all gave `report_missing` on the local server. By reading the code: no test counts the queries
4. done - all listed refusals, with 413, answer `{ error, code, picks }`
5. done - not touched by the fix; a failed save is still 503 in the test
6. done - both cross-route 404s and the unchanged `{ id, report }` answer seen on the local server
7. done - README not touched by the fix; its build line, D1 lines and `wrangler dev` line were run in round 1, and the build and `wrangler dev` again now
Out of scope: none.

Verdict: WARNING - LOW findings only, nothing blocks the merge
Reviewed: .claude/worktrees/t005-compare-api @ 894c6496cb1cea7611abd7b259742bfbee5f300a

## Coverage
Checked: the full fix diff with its surrounding code. In the worktree: `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test`. In a scratch copy of 894c649: build, then `wrangler dev` with local D1: POST 200, GET 200, both cross-route 404s, 409, report_missing for a compare, a version 2 and a broken row, 400, 413, and the log lines for the damaged rows (id only on the compare route). The worktree has no changed file.
Not verified: the real Cloudflare Worker and the real D1 (CPU time per request, behaviour after a 413 = finding 4, for T008).
Not verified: merge readiness and CI - no PR yet, and the repo has no workflow folder.
Not verified: real saved reports - my smoke used small made-up reports, not a real 15-shop report or an old one without specs.
Not verified: the `?report=` link in a browser - only the API answer and the code that reads it.
Not verified: a body whose connection breaks halfway (the new 400 branch) - read in the code only, no test and no run.
Not verified: lifecycle - nothing deletes or expires compare rows (nor scan rows); no item asks for it.
Issue: T005 - 7 items: 7 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean (`readRow(...).report` drops `compare` on purpose, with a comment) · unrecorded-failure-outcome → clean · leaver-keeps-access → n/a (no identities) · unverified-dependency-contract → clean (Drizzle error source read in round 1) · pattern-scan-over-bytes → n/a · outside-service-rule → clean (no outside call in the new lines) · Assumptions About Real Input → clean
Real input: whether a compare is saved or refused hangs on finding each pick in its report · the same pick sent twice · 409 same_product with places 0 and 1, nothing saved
Tests: run (215 pass: 205 unit, 10 on the build)

```qri-v1
[{"severity":"LOW","category":"observability","abstract":"A damaged row can put a short piece of its text in the scan log","file":"app/api/scan/route.ts"}]
```
