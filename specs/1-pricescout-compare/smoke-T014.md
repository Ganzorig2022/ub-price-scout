# Smoke T014: add by name, kept results and true reasons

- Date: 2027-01-01
- Tested head: `4c61a10` (branch `feat/t014-add-by-name-fixes`), worktree clean before and after
- How: `npm run dev -- --port 5291` (local only), headless Chrome by chrome-devtools-axi, 390 x 844 (and 320 x 844 for step 9)
- `/api/scan` and `/api/compare` were faked in the page. No real shop search ran.
- Screenshots: `<scratchpad>/t014/`

| Step | Result | What was seen |
|------|--------|---------------|
| 1 | PASS | "iPad": 8 found, 5 shown with "Бусад 3 барааг харах". After the press all 8 show. One ticked. |
| 2 | PASS | Red 3-letter text, scan count stayed 1, 8 rows still open, tick kept, a second item could be ticked. `step2.png` |
| 3 | PASS | Spinner with the old "iPad" line and list below it. An item could be ticked and unticked during the request. After the rejected fetch: the internet text, old list kept. The fake delay was 15 s, not 3 s, to have time for the screenshot and the ticks. `step3-spinner.png` |
| 4 | PASS | 500 with HTML: service text, old list kept. One console line: `POST /api/scan failed with status 500`, arguments are only that text and 500. `step4.png` |
| 5 | PASS | 429: exactly "Хязгаар дууслаа". 200 with HTML: internet text. Old list kept both times. |
| 6 | PASS | "Samsung": 2 found replaced the old list, red text gone, the 3 picks in the bar kept. |
| 7a | PASS | All `no_match`: only the "nothing found" text. |
| 7b | PASS | 3 `no_match` + 2 `timed_out`: that text and, on its own line, "Мэдээлэл авч чадаагүй дэлгүүр: 2 / 5." `step7b.png` |
| 7c | PASS | All `blocked` or `timed_out`: only "Дэлгүүрүүдээс мэдээлэл авч чадсангүй. Түр хүлээгээд дахин хайна уу." `step7c.png` |
| 8 | PASS | 3 picks, 500 with HTML: service text, 3 picks kept, spinner gone, button usable (a second press sent a second request). One console line per request, path and status only. `step8.png` |
| 9 | PASS | 390 and 320 px: page width equals viewport (no sideways scroll of the page), nothing cut or overlapping, the error is in view after the search, also with Enter from the bottom of the long list and with the compare error shown too. `step9-390.png`, `step9-320.png`, `step9-320-both-errors.png` |

## Odd

- The add panel itself can scroll 8 px sideways (390 and 320 px). Cause: the close button has `-mr-2` inside a section with `overflow-y-auto`. Nothing looks cut. `main` has the same classes (read in the code, not run on `main`), so this change did not bring it.

## Request check

- The server log had 0 `POST` request lines and 0 `POST /api/scan`. Control: one hand-made `POST /api/compare` with `{}` after the run did show as `POST /api/compare 400`, so the log does record POSTs.
- The browser network list of the last page load had no `/api/` request.

## Not run

- Real `/api/scan` and `/api/compare` answers (faked on purpose), so also the real 60 s and 20 s timeouts.
- A real phone, a real on-screen keyboard, other browsers than Chrome.
