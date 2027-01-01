# T014 silent-failure review

Tree: .claude/worktrees/t014-add-by-name @ 4c61a1053a441b8430738c6985ef3d0973028ab5
Range: origin/main...HEAD

No CRITICAL, HIGH or MEDIUM. 2 LOW. T007 findings 1, 2 and 3 are fixed on their main paths. The two LOW items are edges of findings 2 and 3, both needing a search where every shop was silent.

## T007 findings, path by path

| Path | What the person sees now | Earlier results |
|---|---|---|
| Rejected fetch or 60 s timeout | connection text | kept |
| ok status, not JSON | connection text | kept |
| not-ok status, not JSON | service failed, status logged | kept |
| JSON with `error` (400, 429, 503) | the API text | kept |
| ok status, wrong shape | service failed, status logged | kept |
| Name too short | the length text, no request | kept |
| Second search while results show | spinner over the old list, header names the old query | kept |
| New answer with items | new list, "show all" reset | replaced |
| Some shops silent, no items | name text plus silent count | replaced |
| All shops silent, no items | "could not get data from shops" | replaced (finding 1) |

The compare button path (`readCompareAnswer`) uses the same `errorText` rule.

## LOW

### 1. [LOW] Keep the earlier list when every shop was silent on the new search
- Location: `lib/compare-picks.ts:143` (`searchStep`, the `found` branch), reached from `app/components/compare-add-panel.tsx:34`
- Issue: `/api/scan` answers 200 when all shops are blocked, timed out or unreadable. `readFound` accepts it, so the reducer treats it as a good answer and replaces the earlier results with an empty one. `nothingFoundLines` itself calls this case a failure to get data.
- What the person sees: they have a list from a search that cost 1 of 20. A second search meets a moment when no shop answers. The list is gone, and only another paid search can bring it back. Ticked picks stay in the bar.
- Check run: `found` with items, then `busy`, then an all-silent `found`, gives `items: []`.
- Severity: LOW because it needs every shop to fail in one scan. How often that happens was not measured.
- Fix: when `shops > 0 && silent === shops` and there are no items, keep the old `found` and put that text in `error`.

### 2. [LOW] Name the search in the "shops did not answer" line, so it cannot read as the reason of a later error
- Location: `lib/compare-picks.ts:133` (`nothingFoundLines`), shown at `app/components/compare-add-panel.tsx:147`
- Issue: this line carries no query. Every other kept result does. The kept line now stays under the spinner and under the error of the next attempt.
- What the person sees: search "iPad", all shops silent. Then search "Galaxy" and hit the hourly limit. The red limit text shows, and under it "could not get data from the shops, wait and search again", which reads as part of the Galaxy attempt. The same happens with the too-short and connection texts.
- Check run: `found` all silent, then `error`, keeps both texts, and the kept one has no query.
- Fix: put the query in that line. The fix of finding 1 covers only the case where older results exist, not this one.

## Looked at, no finding
- `console.error` logs only the HTTP status, as decided. A rejected fetch and an ok non-JSON answer are not logged.
- `errorText` on a not-ok answer with a body that fails to read gives "service failed"; on an ok answer it gives the connection text. Both fit.
- A `sources` value that is missing or broken counts 0 shops and blames the name as before. The route always sends `sources` (`lib/report.ts`).
- Silent shops are named only when no items were found, as decided.
- A short name typed while a search runs does nothing (`running` is checked first). This is as before.
- T007 findings 4 to 6 stay open on purpose and are not repeated.

## Coverage
Checked: the full diff (4 files); the full compare-add-panel.tsx, compare-bar.tsx, lib/compare-picks.ts, lib/sources/index.ts, lib/report.ts, lib/rate-limit.ts, lib/request-body.ts, app/api/scan/route.ts; a grep for other callers of errorText, readFound and NO_ANSWER; the T007 report. One node script in <scratchpad>/t014-silent/ that ran searchStep, readFound, nothingFoundLines and errorText for the two LOW cases. git status of the worktree was clean afterwards.
Not verified: no browser, phone or screen reader run (no dev server, no live site, no real search); the component wiring has no test that I saw or ran, so it was judged by reading; how often all shops are silent in one scan; what a Cloudflare free-plan error page looks like for this Worker; app/api/compare/route.ts was not re-read.
Tests: not run by me (the author reports npm test 235 + 19 pass, tsc and lint clean at this head)

```qri-v1
[
  {"severity":"LOW","category":"error-handling","abstract":"A search where every shop stays silent replaces the earlier results with an empty answer.","file":"lib/compare-picks.ts"},
  {"severity":"LOW","category":"ui-correctness","abstract":"The kept silent shops line has no query and reads as the reason of a later error.","file":"lib/compare-picks.ts"}
]
```
