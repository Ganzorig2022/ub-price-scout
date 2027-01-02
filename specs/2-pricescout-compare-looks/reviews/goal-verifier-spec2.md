## Goal Verification: spec 2, compare looks (cold check, 2027-01-02)

Goal: on the compare page an iPhone, a Galaxy S phone and a MacBook from the saved lists look like the iPads do: a drawing on top of the column, a colour for the family, extra rows with facts. One scale per compare, the biggest group sets it.

### Verdict: PASS for the goal on the live site - excludes UNVERIFIED: the look on the user's own iPhone
The done-condition itself is still open: only the user can run it (4 links on a real iPhone).

| # | Check | Verdict | Proof |
|---|-------|---------|-------|
| 1a | PRs merged | PASS | `gh pr view` #21 to #29: all MERGED. HEAD = origin/main = ae7fd49 |
| 1b | Live version | PASS | `wrangler deployments status`: a838022c-ad5c-4cd0-aa6b-a78e4f539e41 at 100%, message "main ae7fd49" |
| 1c | Live client files = main | PASS | Built ae7fd49 in a scratch copy. Of 54 files, 44 are byte-equal live. 4 chunks and the entry manifest are equal once the random build id and the chunk names that follow from it are made the same. The other 5: 2 sit in a folder named after the build id, 3 are config files that the site does not serve (404) |
| 2a | Every list model has details | PASS | Own script, expected/actual: iPhone 30/30, Galaxy S 24/24, MacBook 40/40, iPad 46/46. Ids unique, 0 missing. Inches agree with the lists |
| 2b | Decided rows filled | PASS | Facts checked: iPhone 270, Galaxy S 216, MacBook 360, iPad 322. 0 empty. The system row is there for all |
| 2c | Colours follow the decided rule | PASS | iPhone: 9 yellow, 1 blue, 15 purple, 5 red. Galaxy S: 12, 1, 6, 5. MacBook: 0 yellow, 9 blue, 30 purple, 1 red. 0 differences from the rule |
| 2d | Models no browser test looked at | PASS in code and HTML | I rendered all 94 phones and MacBooks with the real table component: 94 drawings, 0 bad. iPhone 16 Plus yellow, Air blue, 13 mini / SE / 17e red, Duo purple, S25+ yellow, S25 Edge blue, S24 FE red, MacBook Neo red. The live CSS has all 4 colours (red = #d2362f) |
| 3a | Phones link 4a4e51d98458 | PASS | Live, headless Chrome: 3 phone drawings (yellow, yellow, purple). Camera, mAh, weight and water rows filled |
| 3b | MacBooks link 6a36d9781aa2 | PASS | 2 laptops (blue, purple). Battery hours, weight, cores and fan rows filled. Row label "macOS хувилбар" |
| 3c | Mixed link ccd4e860dca6 | PASS | Tablet (blue), phone (yellow, size text below it), laptop (blue). Rows of all groups, iPad weight 460 г |
| 3d | One scale | PASS | Mixed at 1100 px: phone 35.4 px for 71.6 mm and laptop 168.3 px for 13.4 inch are both 12.56 px per inch. Two MacBooks: 150.4 and 154.6 px fit a 14.01 inch column |
| 3e | Phone widths | PASS | 390 and 320 px, all 4 links: same drawings and colours, the page does not scroll sideways, no "undefined", "null" or "NaN" |
| 3f | Old link 9b2bbd3def93 | PASS | Its live saved answer rendered with the code before the spec (9e5ccc2) and with main: same HTML except the "laminated" line and the print-only parts, both decided in T006. The Galaxy Tab has no drawing, as before |
| 4a | iPad-only compares unchanged | PASS | All 46 x 46 iPad pairs plus the old link, before and after: 2117 of 2117 the same with the T006 parts removed. Weight row in 0 of 2117 |
| 4b | Saved format | PASS | The live API answers of all 4 links say `version: 1`. `lib/compare.ts` and `app/api` have no diff |
| 4c | matching.ts, model ids, title readers | PASS | `git diff 9e5ccc2..origin/main`: no change in `lib/matching.ts`, the 4 list files, `phone-title.ts` or `index.ts` |
| 4d | No migration, no new shop request | PASS | No diff in `drizzle`, `db`, `worker`, `lib/sources`, `package.json` or the lockfile. No new `fetch` in the added lines |
| 4e | Title readers not in the page JavaScript | PASS | The pattern text of `phone-title.ts` is in no client file of the build |
| 4f | Old `?report=` link | PASS | `/?report=b30a59159968` opens as a report on the live site |
| 5a | Two-reading scripts | PASS | iphone 420 cells, galaxy-s 312, macbook 520, ipad 46: 0 differences, exit 0 each |
| 5b | Tests | PASS | `npm run test:unit`: 279 pass, 0 fail. In the scratch copy: rendered tests 38 pass, 0 fail, `tsc --noEmit` exit 0 |

### Findings by severity
CRITICAL: none. HIGH: none. MEDIUM: none new.

LOW (nothing here blocks the goal):
- `spec.md`, `tasks.md`, `progress.md`, `smoke-T007.md`, `not-verified-all.md` and `reviews/` are not committed. `origin/main` has only the script and the 4 reading files of this spec. `not-verified-all.md` appeared while I was working, I did not make it or read it.
- In the mixed link several cells say "Мэдээлэл алга" (iPad and MacBook camera, battery size, water; iPad cores). For the iPad camera, battery and cores this is as decided.
- With 3 products at 390 or 320 px, the same size can differ by about 1 px between columns (104.2 and 103.4 px for the two 10.9 inch iPads). It comes from the 1 px column line, and that table code is unchanged for iPads.

## Coverage
- Read in full: spec.md, tasks.md, progress.md, smoke-T007.md, `details.ts`, `device-drawing.tsx`, and the iPhone and MacBook facts files. Read in part: `compare-table.tsx` (the first 260 lines, with the row lists), the Galaxy S and iPad facts files.
- Run by me: the count and colour script, before/after rendering, a scratch build of main, the live file comparison, unit tests, rendered tests, tsc, the 4 reading scripts.
- Live, headless Chrome on a Mac: 4 compare links at 1100, 390 and 320 px, and 1 old report. I looked at 4 screenshots: phones, MacBooks and the old link at 390 px, mixed at 1100 px. The console was read once, at 1100 px, after the old link: no messages.
- Only GET requests from my commands. No product search, no deploy, no change in the repo. Only my own browser session (t007goal) was stopped.

## Not verified
- The done-condition: the 4 links on the user's own iPhone. Safari was not tested, phone width and touch were emulated in Chrome.
- The facts against the makers' pages. I only confirmed that the two saved readings agree with each other. I opened no source page.
- Red, iPhone Plus, iPhone Air, iPhone Duo, Galaxy S+ and S25 Edge on the live site in a browser. That needs new compares (POST). They are proven by the rendered HTML and the live CSS only.
- The live server code. I compared the client files, not the worker bundle. The live API and pages answered as expected.
- The old link against a live page from before the deploy. I compared rendered HTML of the two code versions, not two live pages.
- Print, swipe, the share button, dark mode and a screen reader: not repeated by me. Lint was not run.
- The review files in `reviews/` were listed, not read.
