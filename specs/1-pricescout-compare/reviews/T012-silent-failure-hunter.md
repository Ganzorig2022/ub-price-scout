# T012 silent-failure review, round 1

Diff: origin/main...b01fefd (lib/rate-limit.ts, tests/unit/rate-limit.test.mjs)

Result: no CRITICAL or HIGH. The goal holds: a visitor over their own limit adds nothing to the site-wide counter. No path in the diff gives "allowed" by mistake, and no broken table that I tried came back as "limited".

## MEDIUM

### [MEDIUM] Log the moment the site-wide limit is reached
- Location: `lib/rate-limit.ts:82` (old behaviour, the line was rewritten in this diff); texts at `app/api/scan/route.ts:31`, `app/api/compare/route.ts:37`
- Issue: "limited" means two different things: this visitor used their own allowance, or the whole site is closed for the rest of the hour. The second case writes no log line, and the caller cannot tell them apart.
- Impact: when the site-wide limit is used up, every new visitor gets a 429 until the next hour. The log shows only 429 answers, which look the same as one busy visitor. Scan and compare also tell a first-time visitor that "your" limit for this hour is used up, which is false. It can still be reached from one network: in the probe, 20 different /64 blocks of one /48 used all 600 compares, and the next visitor was "limited" with no log line.
- Fix: when `globalCount === globalMax + 1`, log once with the scope and the limit ("site-wide limit reached"). That is one line an hour for each scope, not one for each refusal. Making the two user texts neutral is optional and belongs to the routes.

## LOW

### [LOW] Give the two missing-row errors different texts
- Location: `lib/rate-limit.ts:79` and `:81`
- Issue: both throw "rate limit upsert returned no count". The catch logs only scope, local and the message, no stack. The probe printed two identical log lines for a missing visitor row and a missing site-wide row.
- Impact: the log does not say which statement failed. The second one is new and is the likelier to break, because its `WHERE` can leave out the row by design. The request itself is handled correctly ("unavailable", 503).
- Fix: "no count for the visitor" and "no count for the site".

### [LOW] Say on purpose what /share does with "unavailable"
- Location: `app/share/route.ts:33-34` (old, from 385b725, not in this diff)
- Issue: the route handles "limited" only. "unavailable" falls through and the share is served, so this caller fails open, while the other three answer 503. No comment says that this is intended.
- Impact: small. With a broken table /share has no limit, but it writes nothing to D1 and calls no outside service, and the limiter still logs each failure. The stated rule "fail closed" is not true for this caller.
- Fix: one comment that it is intended, or a 503 as in the other routes. T012 leaves app/ alone, so it can be a later change.

## The questions in the brief
- Catch in `visitorAddress`: correct, not a swallowed error. The text is hashed as it is, so the visitor still has a counter and is never "allowed" for free. In workerd (compatibility date 2026-08-13) the URL parser gives the expected form: different spellings of one /64 give one key, and mapped IPv4 equals plain IPv4. A log line there is not needed: the header comes from Cloudflare.
- Broken table, real SQL: no table → "unavailable" + log. Site-wide insert aborts → "unavailable" + log, and the visitor count is rolled back. Either row missing without an error → "unavailable" + log. Visitor over their own limit → "limited", no log, as intended.
- "allowed" in the catch: only for hostname exactly `localhost`, logged with `local: true`. `127.0.0.1` gives "unavailable".
- Callers: scan, compare and intake (url) answer 429 for "limited" and 503 for "unavailable", before any shop, Facebook or D1 work. Share: see above.

Verdict: WARNING - 1 MEDIUM, 2 LOW
Reviewed: .claude/worktrees/t012-site-limit @ b01fefdd48de70b6e87be4d12972526c412037b4

## Coverage
Checked: the full diff; lib/rate-limit.ts, app/api/scan/route.ts, app/api/compare/route.ts, app/api/intake/route.ts, app/share/route.ts, worker/index.ts, the scan_limits migration, vite.config.ts, the built dist/server/wrangler.json (date, flags, observability on). Ran `npm run test:unit`; a probe of the real limiter on in-memory SQLite with missing table, failing and ignored inserts, both limits, no address header, 20 /64 blocks; the visitor key in local workerd (`workerd test`, no server). Probes: <scratchpad>/t012-sfh/
Not verified: the new SQL on real D1 (only node:sqlite was used, so the shape of an empty RETURNING result in a D1 batch is not tested); two requests at the same moment; whether LIMIT_SALT is set on the live Worker (without it the code uses the salt from the public repo and logs nothing); `npm test`, build, `tsc` and lint (another reviewer); live site and its logs.
Lifecycle: the new hour and the delete of old rows were read, and the unit test covers the new hour. At deploy, IPv6 visitors get a new key once, so their count starts again in that hour; harmless.
Tests: run (218 pass, unit only)

```qri-v1
[
  {"severity":"MEDIUM","category":"observability","abstract":"Reaching the site-wide limit refuses every visitor without any log line","file":"lib/rate-limit.ts"},
  {"severity":"LOW","category":"observability","abstract":"Two different missing-row errors write the same text to the log","file":"lib/rate-limit.ts"},
  {"severity":"LOW","category":"error-handling","abstract":"The share route serves requests when the limiter is unavailable without saying so","file":"app/share/route.ts"}
]
```
