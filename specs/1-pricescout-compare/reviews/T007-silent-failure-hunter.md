# T007 silent-failure review

Tree: .claude/worktrees/t007-compare-picks @ 8d2114a042bf8cc19f3d09c6c35066b9a08f93e3
Range: origin/main...HEAD

No CRITICAL or HIGH. 3 MEDIUM, 3 LOW. No money path. API errors with a JSON `error` text (429, 503, 404, 409) reach the person unchanged, and picks stay after every failed request.

## MEDIUM

### 1. [MEDIUM] Do not tell the person to check the internet when the server answered
- Location: `lib/compare-picks.ts:101` (`errorText`), used at `app/components/compare-add-panel.tsx:36` and through `readCompareAnswer` at `lib/compare-picks.ts:108`
- Issue: every answer without a JSON `error` text becomes `NO_ANSWER` ("cannot connect to the server, check your internet"). That covers a Worker error page (HTML 500/503), a 200 whose report shape `readFound` refuses, and a proxy. The status code is dropped, and both catch blocks (`compare-add-panel.tsx:37`, `compare-bar.tsx:41`) keep nothing of the cause.
- What the person sees: the scan Worker dies after the budget was spent (`app/api/scan/route.ts` counts before `scanAll`). The phone says the internet is broken. The internet is fine, so they tap search again, and each tap can cost another of the 20.
- Check run: `errorText(null)` returns the connection text. How often the free plan returns an error page here was not tested.
- Fix: keep `NO_ANSWER` for a rejected `fetch` only. When a response arrived without a usable body, say that the server failed (with the status), and log status and error name with `console.error`.

### 2. [MEDIUM] Do not report "no product with this name" when shops did not answer
- Location: `lib/compare-picks.ts:112-117` (`readFound`), `app/components/compare-add-panel.tsx:139-141`
- Issue: `readFound` drops `report.sources`, so `timed_out`, `blocked` and `unreadable` vanish. An empty list always reads "nothing found by this name, shorten the model name". A list with items never says that shops are missing from it.
- What the person sees: many or all shops time out or fail in one scan. The panel blames the name. They shorten it and spend another search, and can decide that no shop in the city sells the product. The main report shows reached/blocked/unreadable counts for the same answer; the panel shows nothing.
- Check run: `readFound` on a report with one `timed_out` and one `blocked` source and no items returns `{ items: [] }` with no trace of either.
- Fix: carry the counts of shops that did not answer in `Found`, show them under the result, and when no shop answered say that instead of "shorten the name".

### 3. [MEDIUM] Keep the earlier results when a second search fails or the name is too short
- Location: `app/components/compare-add-panel.tsx:31` and `:32`
- Issue: one `search` state holds both the request status and the results. A short or emptied name sets `failed` (line 31, no request at all), and a new search sets `loading` (line 32). Both throw away the `done` results, and a failed request does not bring them back.
- What the person sees: they have a list that cost 1 of 20. They clear the field and tap search, or a second search meets a lost connection. The list is gone and only another paid search brings it back. Picks already ticked stay. This also goes against the comment at line 20.
- Fix: keep the last `found` apart from the request status and replace it only with a new successful answer.

## LOW

### 4. [LOW] Handle a browser without AbortSignal.timeout
- Location: `app/components/compare-add-panel.tsx:34`, `app/components/compare-bar.tsx:33`
- Issue: on a browser without `AbortSignal.timeout` (iOS Safari before 16) the call throws before `fetch`, the bare catch takes it, and the text says to check the internet. No request is ever sent, so name search and compare never work there. The merged compare page (`app/compare/page.tsx`) uses the same call. Not tested on a device.
- Fix: use an `AbortController` with `setTimeout`, or name the true cause.

### 5. [LOW] Clear the compare error when the picks are cleared
- Location: `app/components/compare-bar.tsx:26` and `:46`, `lib/compare-picks.ts:111` region (`stillWrong`)
- Issue: with no picks `stillWrong` only hides the error; the state keeps it. An error with no `wrong` picks (no connection, 429, 503) comes back as soon as the next pick is ticked, before any request.
- What the person sees: "Remove all", tick a new product, and an old red error is there again.
- Check run: `stillWrong(error, [])` is null, and with a new pick it returns the old error.
- Fix: reset the error in `useCompare` when the picks become empty.

### 6. [LOW] UNCONFIRMED - the button may stay locked when the page load after a saved compare is stopped
- Location: `app/components/compare-bar.tsx:35-38`
- Issue: after `window.location.assign` the lock and spinner stay, and only a persisted `pageshow` frees them. If the load is stopped or never commits (very slow network, Stop tapped), the bar can spin with no text. A reload frees it and the picks are kept.
- Check: on a phone, throttle the network after the POST answers, tap Stop, and look at the button.

## Looked at, no finding
- `persisted: false`: checkboxes are off and the reason is shown, in the report and in the panel.
- `lib/compare-picks.ts` `createPickStore`: blocked or full storage keeps the picks in memory, with a comment. `readPicks` empties the list on one broken value; only this code writes the key.
- A JSON error from `/api/compare` with `picks` marks the rows and opens the list.

## Coverage
Checked: the diff stat and the full new files compare-add-panel.tsx, compare-bar.tsx, compare-store.ts, lib/compare-picks.ts; diffs of page.tsx, report-view.tsx, listing-row.tsx; app/api/compare/route.ts, app/api/scan/route.ts, lib/compare-request.ts, lib/rate-limit.ts, lib/request-body.ts, lib/report.ts, parts of lib/compare.ts and lib/sources/index.ts; loadCompare in app/compare/page.tsx; public/sw.js; T007 in spec.md, tasks.md and smoke-T007.md. One read-only node run of readFound, errorText and stillWrong from the worktree.
Not verified: no browser or phone run (no dev server, no live site, no real search); how the free Workers plan answers when a scan exceeds its limits; behaviour on iOS Safari before 16; stopped navigation after a saved compare; the tests in tests/unit/compare-picks.test.mjs and tests/rendered-html.test.mjs were not read.
Tests: not run by me (the caller reports 231 + 19 pass, tsc and lint clean at this head)

```qri-v1
[
  {"severity":"MEDIUM","category":"error-handling","abstract":"Server failures without a JSON body are reported to the person as a lost internet connection.","file":"lib/compare-picks.ts"},
  {"severity":"MEDIUM","category":"ui-correctness","abstract":"Shops that failed to answer are dropped, so the panel blames the typed product name.","file":"lib/compare-picks.ts"},
  {"severity":"MEDIUM","category":"ui-correctness","abstract":"A failed or too short second search discards the earlier results that cost a search.","file":"app/components/compare-add-panel.tsx"},
  {"severity":"LOW","category":"compatibility","abstract":"Browsers without abort signal timeouts never send the request and blame the connection.","file":"app/components/compare-add-panel.tsx"},
  {"severity":"LOW","category":"ui-correctness","abstract":"An old compare error returns after all picks are removed and one is ticked.","file":"app/components/compare-bar.tsx"}
]
```
