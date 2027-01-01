# T012 security review - refused requests and the site-wide limit

Diff: origin/main...b01fefd (`lib/rate-limit.ts`, `tests/unit/rate-limit.test.mjs`). Reviewed by reading the code and by running the real function with the real migrations on SQLite in memory.

The task goal holds in the code: refused requests of one visitor no longer add to the site-wide counter, and all addresses of one IPv6 /64 share one allowance. No CRITICAL, HIGH or MEDIUM finding. One LOW finding, in an old line that this diff does not change.

## Findings

### LOW

**1. Each call reads the whole limits table, so a visitor with many /64 networks can stop the database for the day, not only for the hour (old line)**
File: `lib/rate-limit.ts:71`

Issue: `DELETE FROM scan_limits WHERE bucket < ?` has no index on `bucket`. The query plan is `SCAN scan_limits`, so each call, refused ones too, reads every row of the table. Rows stay for up to two hours.

Attack scenario: a visitor with a /56 (256 networks) fills 256 x 4 scopes = 1,024 rows, then repeats requests. By calculation about 5,400 requests read 5 million rows. With a new /64 for each call it is about 3,200 requests. 5 million rows a day is the free D1 limit as I remember it; I did not check it. After that the limiter answers `unavailable` (503) in all four scopes, and saved reports do not open, until the daily limit starts again.

Why LOW: it needs many /64 networks. One /64 makes only 4 rows, so this path is not practical for one normal visitor. This diff makes it harder: before, 3,200 addresses of a single /64 were enough. It is listed because the accepted risk "one allowance per /64" sounds like a one-hour problem, and this makes it a one-day problem.

Fix, no migration needed: do not run the DELETE on every call, for example on about 1 of 50 calls. Old rows do no harm, because both statements already start again at 1 when the bucket differs.

## Accepted risk: one person with many /64 networks (not a finding)

Measured with the real function, number of networks that fill the site-wide limit for the hour:

| Scope | Per visitor / site | /64 networks needed | Requests |
|-------|--------------------|---------------------|----------|
| scan | 20 / 400 | 20 | 400 |
| compare | 30 / 600 | 20 | 600 |
| facebook-intake | 40 / 400 | 10 | 400 |
| share | 60 / 600 | 10 | 600 |

A /56 has 256 such networks and a /48 has 65,536. So a person with a /56 can block every scope, every hour, with about 2,000 requests an hour. A person with one /64 and one IPv4 address gets two allowances, and cannot.

One more limit that this code cannot fix: each refused request is still one Worker request and one database write. The free plan allows about 100,000 of each a day (from memory, not checked). So one visitor who sends that many requests in a day can still stop the site. This was so before the diff. Only a rule in front of the Worker can stop it.

## Checked and found in order

- **Order of the counts:** the client row is written first. The site-wide row is written only when the client count is within the limit, in the same batch.
- **Parallel requests:** 1,000 requests at once from one address gave 30 allowed, 970 limited, site-wide count 30. This is on SQLite; on D1 it rests on "a batch is one transaction".
- **Written forms of IPv6:** 229,274 forms of random addresses (short, long, upper case, every place of `::`, IPv4 ending) in 16,094 networks: one key for each network, no two networks with the same key.
- **IPv4-mapped addresses:** same key as the plain IPv4 address, so no second allowance. The hex form and the dotted form agree.
- **IPv6 key against IPv4 key:** the IPv6 text always ends in `::/64`, which an IPv4 address never contains. No collision.
- **Text that is no address:** is hashed as it is. Cloudflare writes this header, so a client cannot choose such a text.
- **`anonymous`:** used only when the header is missing or empty. It cannot equal a hash (24 hex characters). Through Cloudflare the header is always there.
- **One scope against another:** the scope is a fixed text in each of the four routes and is part of both keys. A visitor at the limit in `compare` still had the full allowance in `scan`.
- **Hour change:** an old row starts again at 1 in both statements. 30 requests just before and 30 just after the hour are possible, as with any fixed hour.
- **Missing counts:** no client count, or no site-wide count for a client within the limit, gives `unavailable`, never `allowed`. The pass on localhost is unchanged.
- **Privacy:** the raw address is not stored or logged. For IPv6 the key now holds less than before (the network, not the device). The default salt is in the public repository, so without the `LIMIT_SALT` secret a person who can read the table can find IPv4 addresses by trying them all. The file says this already, and the diff does not change it.
- **SQL:** all values are bound; the joined text parts are constants. Five binds for five places, in the right order.
- **Regular expressions:** simple character classes, no slow case.
- **Public repository:** the test uses documentation addresses only. No secret in the diff.
- **URL parser:** the built Worker config has compatibility date 2026-08-13, so it uses the standard URL parser, as Node does.

## Security Review Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0     | pass   |
| HIGH     | 0     | pass   |
| MEDIUM   | 0     | pass   |
| LOW      | 1     | note   |

Verdict: WARNING - 1 LOW in an old line, it does not block the merge
Reviewed: .claude/worktrees/t012-site-limit @ b01fefdd48de70b6e87be4d12972526c412037b4

## Coverage
Checked: the full diff; lib/rate-limit.ts, app/api/scan/route.ts, app/api/intake/route.ts, app/api/compare/route.ts, app/share/route.ts, db/schema.ts, drizzle/0001_past_psynapse.sql, worker/index.ts, vite.config.ts, the compatibility date in dist/server/wrangler.json. Scripts: 229,274 written forms of IPv6 addresses, 1,000 parallel requests, networks needed to fill each scope, query plan of the DELETE, calculated row reads.
Not verified: the limiter on a real D1 or a real Worker (only SQLite in memory and Node); the free plan numbers (5 million rows read, 100,000 writes and 100,000 requests a day are from memory); whether LIMIT_SALT is set on the live site; whether a Cloudflare rule in front of the Worker limits requests; the built routes over HTTP (npm test not run, as asked); dependency audit not run (no dependency changed in this diff).
Tests: run (218 pass, `npm run test:unit` only)

```qri-v1
[
  {"severity":"LOW","category":"performance","abstract":"The prune statement scans the whole limits table on every call and can exhaust the daily database read quota","file":"lib/rate-limit.ts"}
]
```
