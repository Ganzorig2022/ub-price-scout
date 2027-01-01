# T005 security review - save and open a compare link

Diff: origin/main (f80ec8a) ... 6c3844b. Reviewed by reading the code and by running small scripts on this Mac.

The task goal holds in the code: the client sends only `reportId`, `url` and `price`, and these only find a listing. Titles, shops, prices and links in the saved compare come from the saved report. No CRITICAL or HIGH finding.

## Findings

### MEDIUM

**1. One visitor can use up the whole site's compare budget for the hour**
File: `lib/rate-limit.ts:51` (unchanged file, used by the new route at `app/api/compare/route.ts:25`)

Issue: each call adds 1 to the site-wide counter, also when the visitor is already over their own limit. So refused requests spend the budget of everybody else. The comment at the top of the file says that this lockout was fixed.

Attack: send 600 small POSTs with two well-formed picks. The report ids do not have to exist, because the budget is spent before the lookup. Everybody else then gets 429 until the next hour.

Run with the real function and the real migrations: visitor A sent 600 requests, 30 allowed and 570 limited. The first request of visitor B was `limited`.

The same flaw is in the `scan` (400), `facebook-intake` (400) and `share` (600) scopes, so this is an old fault that the new endpoint inherits. It is MEDIUM because it stops a feature for an hour and gives no access to data.

Second gap, same place (`lib/rate-limit.ts:21`): the visitor key is the full IPv6 address. 600 addresses of one /64 network were all `allowed`. One home connection normally has a whole /64, so the limit of 30 does not hold there.

Fix: count the visitor first, and add to the site-wide counter only when the visitor is within their limit. For IPv6, hash the first 64 bits. This is a change to `lib/rate-limit.ts`, which T005 leaves alone, so it fits its own task.

### LOW

**2. The scan route logs the whole report when a save fails** (the one the worker reported)
File: `app/api/scan/route.ts:41` (unchanged line)

Issue: the message of Drizzle's `DrizzleQueryError` is the query with all its values. Here that is the full report, with the Facebook link when one was given. Confirmed with the installed Drizzle class: the message holds the link.

Why LOW: it happens only when a save fails, the log is for the site owner, and the same link is already in the owner's database. No password or token is in it, and the link had its tracking parameters removed.

Fix: use `databaseReason(error)` on that line. The function is already imported in this file.

**3. Saved compares are never deleted, and each can be large**
File: `app/api/compare/route.ts:43`

Issue: nothing in the code deletes rows from `scans`. A compare of 4 products saved 14 KB (1 listing per shop), 39 KB (3 per shop) and 99 KB (8 per shop, the maximum) in made-up reports with 17 shops. At 600 an hour this is 8 to 58 MB an hour. With finding 1 (IPv6) one person can reach that rate.

Impact: when the database is full, saving fails. The limiter writes to the same database, so it can then answer `unavailable` and stop scans too. Scan reports grow in the same way today; compares add to it.

Fix: no change needed before merge. Later, delete old rows by `created_at` (the index exists), or save fewer offers per product.

**4. UNCONFIRMED - a compare of large reports can pass the free CPU limit**
File: `app/api/compare/route.ts:37`

Issue: if the Worker is stopped at about 10 ms, the visitor gets a platform error and has already spent one of the 30 compares. On this Mac, 4 reports with 8 listings in each of the 17 shops took 24-27 ms on the first call and 5-12 ms when warm. With 3 listings per shop the first call took 2-4 ms. Titles made to be slow took up to 34 ms, but titles come only from shops, not from the client.

Security effect: small. A client can only make its own request fail.

Check: after the deploy, save a compare of 4 large reports and read the CPU time of that request in the Worker's metrics.

## Checked and found in order

- **Input limits:** the body is cut at 16 KB while it is read. The number of picks, the id form, the URL length and the price are checked before the budget and before the database.
- **What a client can store:** nothing of its own text. Extra keys in the body are dropped. The search words of a report are not copied into the compare.
- **Facebook link:** a compare row does not have `listingUrl`, the search words, the target price or the ids of the reports. Checked in the output too: the link of the source report was not in it.
- **Share id:** 48 random bits (the fixed UUID digit is at place 13, after the cut). Guessing is not practical.
- **Separate routes:** a compare does not open in the scan route, a report does not open in the compare route, and a compare cannot be picked as a report.
- **SQL:** all values are bound by Drizzle.
- **Error answers:** fixed texts, a code and pick places. No database text goes to the client.
- **New log lines:** `databaseReason` logs the cause, not the values. They do log report ids, which are share links; the log is the owner's.
- **Broken saved reports:** 20,000 random report shapes, no exception from `compareProducts`.
- **CSRF:** there is no login or cookie, so nothing to protect.
- **Public repository:** no secret or private data in the diff.

Note for the page that will show a compare, not a finding: `compareProducts` passes on the link of the saved report without checking that it is `https:`. The shop adapters build https links today. The page should use the same `safeUrl` check as `app/components/listing-row.tsx:12`.

## Security Review Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0     | pass   |
| HIGH     | 0     | pass   |
| MEDIUM   | 1     | warn   |
| LOW      | 3     | note   |

Verdict: WARNING - 1 MEDIUM and 3 LOW, none blocks the merge
Reviewed: .claude/worktrees/t005-compare-api @ 6c3844b2e1650e28dc2cf48d47e77322ffb5583b

## Coverage
Checked: the full diff; app/api/compare/route.ts, app/api/scan/route.ts, app/api/intake/route.ts, lib/compare-request.ts, lib/compare.ts, lib/specs.ts, lib/accessories.ts, lib/matching.ts, lib/report.ts, lib/rate-limit.ts, lib/request-body.ts, lib/intake.ts, lib/sources/index.ts, lib/sources/shared.ts, lib/sources/cody.ts, the link lines of the other shop adapters, db/, worker/index.ts, the Drizzle error class. Scripts: CPU time and saved size, budget with one visitor and with one IPv6 /64, 20,000 random report shapes, text of a Drizzle error.
Not verified: CPU time and the 10 ms limit on a real Worker; the D1 size limit and how a full D1 behaves; the built routes over HTTP (npm test not run, as asked); how large real saved reports are; dependency audit not run (no dependency changed in this diff); who can read the production logs; deleting or taking back a shared compare (no such path exists in the code).
Tests: run (205 pass, `npm run test:unit` only)

```qri-v1
[
  {"severity":"MEDIUM","category":"uncategorized","abstract":"One visitor can exhaust the site-wide hourly budget because refused requests also count","file":"lib/rate-limit.ts"},
  {"severity":"LOW","category":"secret-exposure","abstract":"A failed scan save logs the whole report including the Facebook link","file":"app/api/scan/route.ts"},
  {"severity":"LOW","category":"lifecycle-cleanup","abstract":"Saved compares are never deleted and can fill the shared database","file":"app/api/compare/route.ts"}
]
```
