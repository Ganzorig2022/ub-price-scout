# T007 worker report (commit 0597009, 2027-01-01), for the reviewers' brief and the PR

- Files: app/page.tsx, app/components/{report-view,listing-row,compare-bar,compare-add-panel}.tsx, app/components/compare-store.ts, lib/compare-picks.ts, tests/unit/compare-picks.test.mjs, tests/rendered-html.test.mjs
- npm test 224 + 19 pass, tsc and lint clean (before the rebase on 41c23f2)
- Smoke at 390 px, dev server, real searches (2 used): "iPad Air", 2 ticked, Galaxy Tab S10+ added by name, double tap = 1 POST, all 3 on /compare, same in a second clean profile, back keeps the picks
- Smoke on the built app with saved reports: 4-pick limit, remove, clear, 409 marks the right two, 404 the right one, faked 429 / 503 / HTML / no network keep the picks, report with no id, ?report= link, broken storage, no sideways scroll at 320/360/390, keyboard, console empty
- Screenshots: <scratchpad>/t007/*.png (temporary); only 10, 20, 21 show the final build
- Worker's choices: the bar is `position: sticky` as the last item of the page, not `fixed` · "Дууссан" mark in the add-by-name results · one broken stored pick empties the whole list
- Open: app/layout.tsx has no `viewport-fit=cover`, so the iPhone safe area is probably 0 (layout.tsx was not in its files) · near results keep the price order, so cheap accessories can fill the first 5
- Not verified: a real iPhone or Android phone (keyboard over the panel, home-screen app, safe area), Safari, a screen reader, print while the bar shows
- Reviewers picked: react-reviewer (.tsx) + silent-failure-hunter (fetch errors, storage fallback) + security-reviewer (stored data and shop text, requests from the browser)
