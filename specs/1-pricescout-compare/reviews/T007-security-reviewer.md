# T007 security review

Diff: origin/main...8d2114a042bf8cc19f3d09c6c35066b9a08f93e3 (9 files)

## Findings

None in this diff (CRITICAL 0, HIGH 0, MEDIUM 0, LOW 0).

What was checked and why it holds:

- sessionStorage read-back (lib/compare-picks.ts:73-80): shape, id form, url length, price, count (max 4) and duplicates are checked; `toPick` keeps five named keys only. `title` and `seller` are rendered as React text.
- `window.location.assign` (app/components/compare-bar.tsx:44): the id passes `^[0-9a-f]{12}$` (lib/compare-picks.ts:97, no `m` flag) and goes into a fixed same-origin path. No open redirect or script URL.
- Shop text and links: the bar and the panel render no shop url as a link and use no raw HTML. The report row still links https only (app/components/listing-row.tsx:15).
- Requests: `/api/compare` gets `reportId`, `url`, `price` only (lib/compare-picks.ts:70). `/api/scan` gets the typed name, with `targetPrice` and `listingUrl` null (app/components/compare-add-panel.tsx:39).
- Limits: the server refuses fewer than 2 or more than 4 picks (lib/compare-request.ts) and counts both routes itself (lib/rate-limit.ts). The client locks are convenience only; removing them gains nothing.
- Facebook text: picks come only from shop listings (report rows and scan results). The name field has its own state and is not filled from the pasted post. A person can type or paste anything into it, as into the main query field today; it is then saved as the query.
- Public repo: the new test data is made up (shop.example); no secret seen in the diff.

## Security Review Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0     | pass   |
| HIGH     | 0     | pass   |
| MEDIUM   | 0     | pass   |
| LOW      | 0     | pass   |

## Outside this diff (not counted, not tested)

app/api/scan/route.ts does not check the content type or origin. From reading the code, another website could send a `text/plain` POST from a visitor's browser and use up that visitor's 20 searches for the hour. This change does not alter the route.

Verdict: APPROVE
Reviewed: .claude/worktrees/t007-compare-picks @ 8d2114a042bf8cc19f3d09c6c35066b9a08f93e3

## Coverage
Checked: the full new files lib/compare-picks.ts, compare-bar.tsx, compare-add-panel.tsx, compare-store.ts; the diff of listing-row.tsx, report-view.tsx, page.tsx, rendered-html.test.mjs; app/api/compare/route.ts, app/api/scan/route.ts, app/share/route.ts, lib/compare-request.ts, lib/rate-limit.ts, lib/request-body.ts, public/sw.js; parts of lib/compare.ts; a search for storage, raw HTML and href use in app and lib.
Not verified: nothing was run in a browser or on a phone (back-button unlock, storage blocked, real requests); the rest of lib/compare.ts and app/components/compare-table.tsx were not reviewed (only the https test name and the link line were seen); the part of tests/unit/compare-picks.test.mjs cut off in the output was not read; no dependency audit (the diff changes no dependency file); the cross-site scan POST above was not tried.
Tests: run (tests/unit/compare-picks.test.mjs only; full suite, tsc and lint were run by the caller, not by me)

```qri-v1
[]
```
