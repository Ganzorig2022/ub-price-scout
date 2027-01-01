# T005 security review, round 2 - save and open a compare link

New diff: 6c3844b..894c649 (one commit, 5 files). Round 1 is in `T005-security-reviewer-round1.md`.

## Findings

No new findings.

## Round 1 findings

1. MEDIUM, site-wide budget (`lib/rate-limit.ts`): still open, parked as T012. Not reviewed again.
2. LOW, the whole report in the log (`app/api/scan/route.ts:41`): **fixed**. The line now logs `databaseReason(error)`. I made a real Drizzle insert fail with a Facebook link in the report: Drizzle's own message held the link, the logged text was only `D1_ERROR: disk full`. The search words (`query`) are still logged there, as before.
3. LOW, compares are never deleted (`app/api/compare/route.ts`): still open, listed as not fixed.
4. LOW, CPU time of large reports: still open, measured in T008.

## The new lines

- **`saved row not readable`:** logs only the id. The id is that of a row that exists, so a client cannot write its own text into the log. An unknown id, or the id of a normal report, writes no line.
- **`compare body not read`:** logs only the error message of the broken upload, not the body. A test with a broken stream gave `Network connection lost.`
- **Error bodies:** the 413 answer now has the same shape as the others (`error`, `code`, `picks`). A broken upload gets a fixed 400 text. No internal text goes to the client. Both still come before the budget and the database.
- **Stricter `readSaved`:** a row with `kind: "compare"` but another version, or with no list of products, is now neither a compare nor a report. So it opens nowhere and cannot be picked. A `__proto__` key in the JSON does not make a row a compare.
- **Single products are not checked** inside a saved compare. This is fine today, because only the server writes these rows.
- **Small note, not a finding:** when a saved report is damaged JSON, the scan GET (`app/api/scan/route.ts:58`) logs the JSON error, which can quote a few characters of the saved text. In my test it was about 20 characters. It happens only for a damaged row, and only the owner's log gets it.

## Security Review Summary

New findings in this round:

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0     | pass   |
| HIGH     | 0     | pass   |
| MEDIUM   | 0     | pass   |
| LOW      | 0     | pass   |

Verdict: APPROVE - no new findings; round 1 findings 1, 3 and 4 stay open and are tracked
Reviewed: .claude/worktrees/t005-compare-api @ 894c6496cb1cea7611abd7b259742bfbee5f300a

## Coverage
Checked: the diff 6c3844b..894c649 in full; app/api/compare/route.ts and lib/compare-request.ts in full; app/api/scan/route.ts from the POST to the end. Scripts: a failing Drizzle insert with a Facebook link in the report, damaged saved JSON, four shapes of a saved compare, a too long and a broken request body.
Not verified: the built routes over HTTP, so also the new checks in tests/rendered-html.test.mjs (npm test not run, as asked); the exact error texts of the real D1; who can read the production logs; round 1 items that stay open (CPU time on a real Worker, the D1 size limit and how a full D1 behaves, how large real saved reports are); dependency audit not run (no dependency changed in this diff); deleting or taking back a shared compare (no such path exists in the code).
Tests: run (205 pass, `npm run test:unit` only)

```qri-v1
[]
```
