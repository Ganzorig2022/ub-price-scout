# T005 silent-failure review (commit 6c3844b)

No CRITICAL or HIGH. The new routes do what the task asks: a failed save is a 503 with its reason in the log, never a 200. One MEDIUM is in unchanged code (known item a).

## MEDIUM

### [MEDIUM] 1. Log the reason, not the whole report, when a scan is not saved (known item a)
- Location: `app/api/scan/route.ts:40`
- Issue: the catch logs Drizzle's `error.message`. In drizzle-orm 0.45.2 that is `Failed query: ...` plus every parameter, and the D1 error is only in `cause`, which is not logged. Confirmed with the real `DrizzleQueryError`: for a "disk full" cause the logged text holds the full report JSON and not the words "disk full".
- Impact: when scans stop being saved, the visitor gets a report with no link and the log does not say why. The log also gets the visitor's `query` and Facebook `listingUrl`, which are inside the report. The build config has `observability.enabled: true`. Facebook post text is not in the report.
- Fix: use `databaseReason(error)`, already imported in this file. One line. T007 depends on saved ids, so this log line matters more from now on.

## LOW

### [LOW] 2. Read an oversized body to its end before the 413 (known item b)
- Location: `lib/request-body.ts:3` and `:14`; callers `app/api/compare/route.ts:24`, `app/api/intake/route.ts`, `app/share/route.ts:36`
- Reproduced on a copy of the existing build under `wrangler dev` 4.123.0, with a 200 KB body, 3 rounds of "413, then a normal GET":

| `readLimitedText` in the copied build | GET after the 413 | wrangler |
|---|---|---|
| as it is now (returns without reading) | 500, 500, no answer | stops answering by round 3 |
| early exit removed, `reader.cancel()` at the limit | 500, 500, no answer | stops answering by round 3 |
| body read to its end and thrown away, then 413 | 404, 404, 404 (correct) | alive |

- So the worker's cause is right but not complete: `reader.cancel()` on line 14 does the same harm. Adding a `cancel()` before the early throw will NOT fix it. In a tiny worker without vinext, the early return alone did no harm and `cancel()` did, so the framework has a part in it that I did not trace.
- Impact: proven for local work only: the next smoke step after a 413 fails for a reason that is not in the code under test. The 500 is thrown in miniflare's own `entry.worker.js:4733`, a local layer in front of the worker. UNCONFIRMED - whether the live site does the same. Check in T008: one 20 KB POST to `/api/compare`, then a few GETs. If a GET fails there, this is HIGH, because one visitor could break requests of others.
- Fix: keep reading and drop the chunks, then throw, with a second ceiling so that a huge upload does not keep the worker busy. `lib/request-body.ts` is shared, so a separate change is fine.

### [LOW] 3. Log a saved row that exists but cannot be read
- Location: `lib/compare-request.ts:22-25` and `:47-51`, used at `app/api/compare/route.ts:39` and `:57`
- Issue: `parse()` turns a broken row into `null`. The 404 is the intended answer, but nothing is logged, so a damaged row looks the same as an id that never existed. Confirmed on the copied build: row `{trunc` gives 404 on GET and `report_missing` on POST, with no log line.
- Impact: damaged saved data is never noticed. The visitor does get the right advice ("search and pick again").
- Fix: in the route, when a row was found but `readSaved` returns neither key, `console.error` with the id only.

### [LOW] 4. A broken row on the scan route says "try later" for ever
- Location: `app/api/scan/route.ts:53-59`
- Issue: `JSON.parse` is in the same `try` as the database call, so a row that can never be read answers 503 "temporarily not available". A stored `null` or `[]` answers 200 with `report: null` or `[]`. Both confirmed on the copied build. Old behaviour; new is only that the 503 is now logged, which is good.
- Impact: the same row is "pick again" (404) on the compare route and "try later" (503) here. With `report: null` the page shows nothing and no error.
- Fix: use `readSaved(row.report).report`; missing means 404 plus the log line of finding 3.

### [LOW] 5. A compare row without products answers 200
- Location: `lib/compare-request.ts:50`, `app/api/compare/route.ts:57-59`
- Issue: only `kind` is checked; the rest is a type cast. `{"kind":"compare"}` and `{"kind":"compare","version":2,"products":null}` both answer 200 on the copied build.
- Impact: none today, because only this route writes such rows. From T006 on, the page would fail on `products.map`, and a later version 2 would reach an old page with no error.
- Fix: accept it only when `version === 1` and `products` is an array.

### [LOW] 6. The 413 catch hides every other read error
- Location: `app/api/compare/route.ts:24-25` (copied from intake)
- Issue: any error of `readLimitedText` becomes "too long", with no log. Confirmed: a body stream that fails with "client disconnected" lands in the same catch.
- Impact: small. A dropped upload is told "too long" instead of "try again", and a real read fault leaves no trace.
- Fix: 413 only when the message is `too_large`; otherwise log and answer 400 or 503.

## Checked and found clean
- `databaseReason()`: a D1 error, a missing binding, a thrown string and an undefined value all give a usable text. It falls back to the full query only when the thrown cause is empty (`undefined` or `""`), which I do not expect from D1. For a broken row the reason is the JSON parser's message, which can hold a few characters of the row.
- Missing binding: `getDb()` throws inside each `try`, so it is a logged 503.
- Errors outside a `try`: `compareProducts` ran on 16,382 broken stored reports with 0 throws. If it ever throws, vinext logs it and answers 500 with an empty body.
- Order: body and pick checks, then budget, then database. Nothing is spent on a refused body. An unavailable budget is a logged 503.
- Save: one insert, no partial write. A retry after a lost answer makes a second row, which is harmless.
- "Pick again" and "try later" differ by status and text: 400/404/409 against 429/503.
- pipefail: no shell scripts in the diff.

## Coverage
Checked: the full diff; `app/api/compare/route.ts`, `app/api/scan/route.ts`, `app/api/intake/route.ts`, `app/share/route.ts` (body part), `lib/compare-request.ts`, `lib/compare.ts`, `lib/request-body.ts`, `lib/rate-limit.ts`, `lib/report.ts`, `db/index.ts`, `db/schema.ts`, `worker/index.ts`, callers in `app/page.tsx`; Drizzle's D1 session and error code; vinext's route error handling. Ran in the scratchpad `t005-sfh/`: a probe of broken rows, error reasons and 16,382 broken reports; `wrangler dev` on a copy of the `dist` folder that was in the worktree, with a local D1 (5 kinds of broken rows, oversized bodies, two patched copies).
Not verified: the live Cloudflare site after a 413 (finding 2); real D1 failures (timeout, overload, full database), only simulated errors; whether the copied `dist` was built from exactly 6c3844b (it holds the new compare route); CPU time of a POST on the free plan (an over-limit request is ended by the platform, no catch sees it); a chunked upload without content-length through the unpatched build; `npm test`, tsc and lint; deletion or expiry of saved rows (no such path exists in the files I read).
Tests: run (205 pass, `npm run test:unit`)

Verdict: WARNING
Reviewed: .claude/worktrees/t005-compare-api @ 6c3844b2e1650e28dc2cf48d47e77322ffb5583b

```qri-v1
[
{"severity":"MEDIUM","category":"observability","abstract":"Failed scan save logs the whole report and omits the database reason","file":"app/api/scan/route.ts"},
{"severity":"LOW","category":"error-handling","abstract":"Oversized body left unread breaks following requests in local wrangler dev","file":"lib/request-body.ts"},
{"severity":"LOW","category":"observability","abstract":"Unreadable saved row becomes not found without any log line","file":"lib/compare-request.ts"},
{"severity":"LOW","category":"error-handling","abstract":"Permanently broken scan row answers temporary failure or empty success","file":"app/api/scan/route.ts"},
{"severity":"LOW","category":"validation","abstract":"Saved compare row without products is returned as a success","file":"lib/compare-request.ts"},
{"severity":"LOW","category":"error-handling","abstract":"Every body read failure is reported as too long without logging","file":"app/api/compare/route.ts"}
]
```
