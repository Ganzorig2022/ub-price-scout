# T005 review - typescript-reviewer

Scope: `git diff origin/main...HEAD` in `.claude/worktrees/t005-compare-api` (6 files, 263 added, 2 removed). No PR exists yet, so merge readiness and CI could not be read.

## Findings

### HIGH

**1. issue item 4 not done (partly): the 413 answer has no `code` and no `picks`** - `app/api/compare/route.ts:21`
Item 4 lists "body too large 413" among the codes and gives one body for them, `{ error, code, picks }`. The oversized answer is built by hand as `{ error }` only. Seen on both local servers: `{"error":"Сонгосон барааны мэдээлэл хэт урт байна."} [413]`. All the other listed refusals (400, 404, 404, 409) do have the three keys.
Why HIGH: only because the brief says a partly done item is HIGH. By effect alone it is LOW: a client that shows `error` works, one that reads `picks` or switches on `code` gets `undefined`, and four picks with Cyrillic addresses of 1,950 letters (15,884 bytes) still fit the 16,384 limit, so the page should hardly ever meet it. If item 4 was not meant to cover 413, drop this finding and the verdict is WARNING.
Fix: a `too_large` entry (413) in `COMPARE_ERRORS` and `return refused({ code: "too_large", picks: [] })`, with the body asserted in the test next to the status.

### LOW

**2. `GET /api/compare` returns any row with `kind: "compare"`, without looking at `version` or `products`** - `lib/compare-request.ts:50`
`saved as SavedCompare` is an unchecked cast. Run: `readSaved('{"kind":"compare","version":2}')` gives a `compare` with no `products`, which the route would answer as 200. Only this server writes these rows, so nothing is wrong today; it matters when a version 2 exists or when T006 maps over `products`. Fix: accept only `version === 1` with an array in `products`.

**3. The scan POST still logs Drizzle's full message** - `app/api/scan/route.ts:41` (line not changed by this diff)
The new `databaseReason` exists because that message holds the query with all its values, "here a whole report" (`lib/compare-request.ts:53`). The scan insert, which has a whole report as a value, still logs `error.message`. `DrizzleQueryError` in `node_modules/drizzle-orm/errors.js` confirms the text contains the params. The helper is already imported in this file. Old defect, not caused here.

**4. On the local `wrangler dev` that the README now recommends, a 413 breaks the next request** - `lib/request-body.ts:3,14` (file not changed by this diff)
Seen on fresh servers: each oversized POST answers 413, the following GET answers 500 ("Network connection lost"), and in the runs with a Content-Length the server stopped answering at the fourth pair. The same happens on the old `/api/intake`, so it comes from answering before the body is read, not from the new route. Not seen with `vinext dev`. Whether the real Worker does anything similar is UNCONFIRMED: after the T008 deploy, send one oversized POST and then a GET.

## Issue check

1. done - `lib/compare-request.ts:26-44` keeps only the three fields; the products come from the saved rows, `app/api/compare/route.ts:31,37`. Test sends a forged title and seller.
2. done - order in `app/api/compare/route.ts:20-31`; scope `compare`, 30 and 600, at line 25. The test proves no budget row after refused shapes, only `compare:*` counters after a success, and a 429 while the `scans` table is missing (so the budget comes first).
3. done - `app/api/compare/route.ts:28,31` (distinct ids, one `inArray` query), line 37 for compare and unreadable rows. By reading the code: no test counts the queries.
4. partly - finding 1. The other codes are done, `lib/compare-request.ts:8-14`.
5. done - `app/api/compare/route.ts:40-48`. The joined names are cut at 180 characters, as the scan route cuts its query.
6. done - `app/api/compare/route.ts:52-64`, `app/api/scan/route.ts:53-56`. The answer shape `{ id, report }` is the same, and `app/page.tsx:92` is the only reader of `?report=`.
7. done - I ran the README build and both D1 lines in a copy; `vinext dev` and `wrangler dev` then read the same tables. The line about `npm run start` (500) is true too.
Out of scope: none counted. The new log line in the scan GET catch (`app/api/scan/route.ts:57-58`) belongs to the block that item 6 changes.

Verdict: BLOCK - 1 HIGH, only by the brief's "partly = HIGH" rule
Reviewed: .claude/worktrees/t005-compare-api @ 6c3844b2e1650e28dc2cf48d47e77322ffb5583b

## Coverage
Checked: the full diff; whole files app/api/compare/route.ts, app/api/scan/route.ts, lib/compare-request.ts, lib/compare.ts, lib/report.ts, lib/request-body.ts, lib/rate-limit.ts, db/, drizzle/*.sql, vite.config.ts, worker/index.ts; the `?report=` reader in app/page.tsx; spec T004-T006. Ran `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test` in the worktree. In a scratch copy: README build and D1 lines, then POST, GET, both cross-route 404s, 409, report_missing, 400, 413 on `wrangler dev` and on `vinext dev`, and `vinext start`. The worktree has no changed file.
Not verified: the real Cloudflare Worker and the real D1 (CPU time per request, behaviour after a 413); I did not repeat the worker's CPU measurement.
Not verified: merge readiness and CI - no PR yet, and the repo has no workflow folder.
Not verified: real saved reports - my smoke used small made-up reports, not a real 15-shop report or an old one without specs.
Not verified: the `?report=` link in a browser - only the API answer and the code that reads it.
Not verified: lifecycle - nothing deletes or expires compare rows (nor scan rows); no item asks for it.
Issue: T005 - 7 items: 6 done, 1 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean (`readSaved(...).report` drops `compare` on purpose, with a comment) · unrecorded-failure-outcome → clean (a failed save is a 503 and a log line) · leaver-keeps-access → n/a (no identities) · unverified-dependency-contract → clean (Drizzle error source read) · pattern-scan-over-bytes → n/a · outside-service-rule → clean (no outside call) · Assumptions About Real Input → clean
Real input: whether a compare is saved or refused hangs on finding each pick in its report · the same pick sent twice · 409 same_product with places 0 and 1, nothing saved
Tests: run (215 pass: 205 unit, 10 on the build)

```qri-v1
[{"severity":"HIGH","category":"validation","abstract":"The oversized body answer lacks the code and picks keys required by item four","file":"app/api/compare/route.ts"},{"severity":"LOW","category":"type-safety","abstract":"A saved compare row is cast without checking its version or products","file":"lib/compare-request.ts"},{"severity":"LOW","category":"observability","abstract":"The scan insert failure still logs the full query with the whole report","file":"app/api/scan/route.ts"},{"severity":"LOW","category":"error-handling","abstract":"On local wrangler an oversized request makes the following request fail with 500","file":"lib/request-body.ts"}]
```
