# T012 typescript-reviewer, round 1

Diff: `origin/main...b01fefd` (2 files: `lib/rate-limit.ts`, `tests/unit/rate-limit.test.mjs`). One commit, not pushed, so no PR and no CI state to read.

## Issue check

1. **done** - `lib/rate-limit.ts:70-74`: client count, then `COUNT_GLOBAL` with a `WHERE` on the client count just written (`:57-59`), all in one `env.DB.batch` of 3 statements as before. Test 1 counts 601 batches for 601 requests.
2. **done** - `lib/rate-limit.ts:79-82`. Test 6 covers missing client row, missing both, missing global row inside the limit (`unavailable`) and over the limit (`limited`, no log line).
3. **done** - signature, the three outcomes, `<scope>:client:<hash>` and `<scope>:global`, and the localhost branch are the same. No change in `drizzle/` or `db/`.
4. **done** - `lib/rate-limit.ts:22-36`. 77,845 written forms of 6,000 random IPv6 addresses (compressed, full, upper case, dotted tail, IPv4-mapped) gave the same key as Python's `ipaddress`: 0 differences. 200,000 random texts: 0 throws.
5. **done** - the test runs the exported function with its real SQL on `node:sqlite` and every file in `drizzle/`. With the old `lib/rate-limit.ts`, tests 1, 2, 5, 6 and 7 fail.

Out of scope changes: none.

## Findings

### MEDIUM

1. **One home connection with a /56 can still use up the site-wide limit** - `lib/rate-limit.ts:5-10` (rule at `:35`)
   - Many providers give one connection a /56 (256 blocks of /64), some a /48. Each /64 gets its own allowance.
   - Run on the new code: 600 requests from 20 /64 blocks of one /56 were all `allowed`, and the next other visitor got `limited`. For `scan` it is also 20 blocks (20 x 20 = 400).
   - It needs somebody who does it on purpose; a normal browser stays in one /64. The code does what item 4 asks, so this is a choice for the user, not a missed item. But the comments "one visitor cannot lock everyone out" and "one home connection has all of them" say more than the code gives.
   - Options: keep /64 and make the comment exact, or add a second, wider counter per /56 or /48 in the same batch.

### LOW

2. **No test fails when the low byte of a mapped IPv4 is computed wrong** - `tests/unit/rate-limit.test.mjs:130-131`
   - Changing `group & 255` to `group & 127` in `lib/rate-limit.ts:32` leaves all 7 tests green, because every mapped address in the tests has low bytes under 128.
   - Adding `::ffff:203.0.113.200` against `203.0.113.200` makes that mutant fail (tried in the scratchpad).

## Mutants tried on the new tests

- Caught: `<=` to `<` in the SQL, `>` to `>=` on the client count, `<=` to `<` on the site-wide count, `slice(0, 3)`, `slice(0, 5)`, no IPv4-mapped branch, prune `bucket + 1`.
- Not caught: `group & 127` (finding 2).
- Not caught, no change in the answers: the `AND bucket = ?` in the subquery (the client row always has this bucket at that point) and pruning one hour earlier.

Verdict: WARNING - 1 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t012-site-limit @ b01fefdd48de70b6e87be4d12972526c412037b4

## Coverage
Checked: the full diff; `lib/rate-limit.ts`; the 4 call sites (`app/api/scan/route.ts:30`, `app/api/intake/route.ts:111`, `app/api/compare/route.ts:36`, `app/share/route.ts:33`); `scan_limits` in `drizzle/`; the limit parts of `tests/rendered-html.test.mjs` and `tests/facebook-collect.test.mjs`. Ran `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test` (exit 0), the new tests on the old code, 10 mutants, the IPv6 comparison, the /56 run. The worktree has no changed file after the runs.
Not verified: the new SQL on a real D1 or in workerd (only node:sqlite with a hand-made batch); requests that run at the same time; the URL parser of workerd for IPv6 (only Node 22.23.5; the built compatibility date is 2026-08-13); which IPv6 block size Mongolian providers give one home; the live site (nothing deployed).
Issue: T012 - 5 items: 5 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean (the DELETE result is dropped on purpose) | unrecorded-failure-outcome → clean (a refused visitor still writes the client row) | leaver-keeps-access → n/a | unverified-dependency-contract → clean (D1 batch as one transaction is given in the brief) | pattern-scan-over-bytes → n/a | outside-service-rule → clean (bucket comes from the clock, no stored start)
Real input: one visitor's requests against the limit of the whole site · the same visitor from 20 /64 blocks of one /56 · the next other visitor is refused (finding 1)
Tests: run (218 unit + 14 rendered pass, 0 fail)

```qri-v1
[{"severity":"MEDIUM","category":"race-idempotency","abstract":"One connection with a /56 network can still use up the site-wide hourly limit from twenty /64 blocks.","file":"lib/rate-limit.ts"},{"severity":"LOW","category":"test-eval","abstract":"No test catches a wrong low byte above 127 in an IPv4-mapped address.","file":"tests/unit/rate-limit.test.mjs"}]
```
