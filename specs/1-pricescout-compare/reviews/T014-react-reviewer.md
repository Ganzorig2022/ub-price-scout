# T014 react-reviewer (commit 4c61a1053a441b8430738c6985ef3d0973028ab5, diff origin/main...HEAD)

No CRITICAL, HIGH or MEDIUM finding. 2 LOW. All three T014 items are done.

## LOW

### 1. [LOW] The "no data from shops" text of an earlier search stays under a newer search, with no name on it
File: app/components/compare-add-panel.tsx:144-146, lib/compare-picks.ts:139
Issue: a retained empty answer in which every shop was silent renders a line without the query, next to the spinner or the error of the next search.
User sees: search A, all shops silent. Search B: the spinner "Дэлгүүрүүдийг шалгаж байна…" stands above "Дэлгүүрүүдээс мэдээлэл авч чадсангүй. Түр хүлээгээд дахин хайна уу.", as if B had already failed. If B is refused (hourly limit), the limit text and this "wait a little and search again" text show together. A screen reader reads the whole status, so it hears both.
The other retained texts carry the name ("“A” ..."), so only this one is ambiguous.
Fix: put the query in the all-silent text too, or hide the nothing-found lines while `busy` or `error` is set (there is no list to keep in that case).

### 2. [LOW] The earlier list is now swapped in place when the new answer arrives
File: app/components/compare-add-panel.tsx:61-66 (`key={index}` in `FoundList`), :149
Issue: the list stays mounted during loading (wanted), and rows are keyed by index, so the same DOM rows and any focus get the new products; `showAll` drops to false at the same moment.
User sees: the person opens all rows of the old list and scrolls down to tick while the new search loads (up to 60 s). The answer arrives: the list shrinks to 5 rows of another search, the scroll position is clamped to the new bottom, and the line with the new name is above the visible part. A tap aimed at an old row can tick a new one; a keyboard user on a checkbox stays on "row N", now another product, and Space ticks it. The tick shows in the bar and can be removed, so no data is lost.
Fix: key the list by answer (for example a counter set in `searchStep` on `found`, used as `<FoundList key=...>`) so old focus does not carry over, and scroll the status line into view when a new answer replaces a list.
Not run in a browser: from reading React keyed reconciliation and the classes.

## Items

| # | Item | Status | Where |
|---|------|--------|-------|
| 1 | Error text for POST /api/scan and /api/compare | done | lib/compare-picks.ts:101-104 (`errorText`), :107-112; compare-add-panel.tsx:34-39 (rejected or timed-out fetch gives NO_ANSWER at :39; only `response.status` logged at :37); compare-bar.tsx:33-42; test "an error text says what really went wrong". A timeout while an ok body is read also gives NO_ANSWER (the `.catch(() => null)` path) |
| 2 | Nothing found: old text / old text plus two counts / no-data text only; items unchanged | done | lib/compare-picks.ts:117-141; states match `SourceState` (lib/sources/types.ts:20); old text is byte-equal to origin/main; with items the screen line and `FoundList` are as before; tests "the shops that did not answer are counted" and "nothing found" |
| 3 | Short name, loading and failed search keep the earlier list, tickable, with its line; only a good answer replaces it, also an empty one; `showAll` resets only then | done | lib/compare-picks.ts:148-153 (`searchStep`); compare-add-panel.tsx:28, :30, :144-149; test "only a new good answer replaces the earlier results". See LOW 1 and 2 for edges |

Out of scope changes: none (`useReducer` and `setShowAll` wrapper serve item 3; the two `console.error` lines serve item 1).

## Hunts
- unverified-dependency-contract: clean. The diff adds no dependency call beyond React `useReducer` and `console.error`; `AbortSignal.timeout` is older code (known, T007 silent-failure 4).
- text-does-not-fit: clean. All new or newly shown strings (SERVICE_FAILED, the count line, the no-data text, the retained status line) sit in block or wrapping elements with no `nowrap`, `truncate` or fixed width, so they wrap at 390 px. The panel scrolls inside its max height.

## Also swept, clean
Hook order and rules; reducer purity and the discriminated union of steps; double-submit guard (`running`) with the short-name path behind it; `busy` clears the old error; state kept when the panel closes (it lives in the bar); no `any`, no new casts; no raw HTML; lint config has `react-hooks/rules-of-hooks` (error) and `exhaustive-deps` (warn).

## Coverage
Checked: full diff of the 4 files; compare-add-panel.tsx, compare-bar.tsx, lib/compare-picks.ts whole; app/api/scan/route.ts, app/api/compare/route.ts, lib/report.ts, the source states in lib/sources; the origin/main versions of the changed functions; T007 react, security and silent-failure reports. Ran in the worktree: node --test tests/unit/compare-picks.test.mjs (17 pass), tsc --noEmit --incremental false (clean), eslint on the 4 files (clean), git status (clean).
Not verified: no browser or phone run (phone keyboard and focus on the status line, scroll position when a new answer replaces the list, the panel at 390 px with an error plus a retained list); no screen reader; the full npm test was not re-run by me (the author reports 235 + 19 pass at this head); no test renders the add panel or the compare bar, so the component wiring (what is dispatched on each answer, the status log) is checked by reading only; silent failures are left to the second reviewer.
Issue: T014 - 3 items: 3 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → clean · text-does-not-fit → clean
Tests: run (17 pass, the compare-picks unit file only)

```qri-v1
[
{"severity":"LOW","category":"ui-correctness","abstract":"An unnamed no data message from an earlier search stays under a newer search.","file":"app/components/compare-add-panel.tsx"},
{"severity":"LOW","category":"ui-correctness","abstract":"A new answer swaps list rows in place under the person's focus and scroll position.","file":"app/components/compare-add-panel.tsx"}
]
```
