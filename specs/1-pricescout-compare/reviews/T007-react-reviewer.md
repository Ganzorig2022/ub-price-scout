# T007 react-reviewer (commit 8d2114a042bf8cc19f3d09c6c35066b9a08f93e3, diff origin/main...HEAD)

No CRITICAL or HIGH finding. 2 MEDIUM, 3 LOW.

## MEDIUM

### 1. [MEDIUM] UNCONFIRMED - text-does-not-fit: at 320 px the seller name and the "cheapest" badge run into the price
File: app/components/listing-row.tsx:8 (rowClass), :42 (the 48 px checkbox column), :21-22 (seller + badge)
Issue: The checkbox column takes width from the seller column, which is now narrower than "Computers" and the badge.
Numbers (320 px): row = 320 - 32 - 2 = 286; minus label 48, pr-4 16, number 20, price about 96, icon 16, three gaps 30 = about 60 px for the seller. "Computers" (15 px bold) needs about 81 px; the "Хамгийн хямд" badge (nowrap, shrink-0) needs about 100 px. Before this diff the column was about 78 px.
User sees: on an iPhone SE (1st gen) or a phone with Display Zoom, "Best Computers" and the badge are drawn under "3,499,900₮". The worker's screenshot scratchpad 519311073203/t007/18-width-320.png shows exactly this (it may be from an earlier build; the classes at head give the same widths). At 360 px it just fits (about 100 px), at 390 px it fits.
Why the smoke missed it: overlap inside a grid cell gives no sideways page scroll.
Check: at 320 px, on the seller cell `el.scrollWidth > el.clientWidth`.
Fix: below about 360 px let the price go to its own line (or narrow the label to w-10 and drop the rank number there), and let the badge text wrap.

### 2. [MEDIUM] A second search by name that is refused or fails throws away the results already paid for
File: app/components/compare-add-panel.tsx:30, :32, :37-38
Issue: `search` holds both the status and the results, so a name under 3 characters (line 30), the loading state (line 32) and a 429 / timeout / offline answer (lines 37-38) all replace the earlier `found`.
User sees: searches "Galaxy Tab S10" (1 of 20), then searches something else and gets the hourly-limit text or a lost connection: the first list is gone and cannot be ticked any more without paying for the same search again (at the limit: not for an hour). Also: clearing the field to 2 letters and pressing "Хайх" wipes the list with no request at all. The comment at line 20 says results are kept because each search costs one.
Fix: keep the last `found` in its own state, replace it only on success, and show the error above it.

## LOW

### 3. [LOW] The same listing from a second search shows as not ticked and can be ticked twice
File: app/components/report-view.tsx:44-49, app/components/compare-add-panel.tsx:55, lib/compare-picks.ts:35
`pickKey` contains `reportId`. Search the same product again (or add by a name that returns an already ticked listing): the row is unticked; ticking it makes the bar say "2 бараа" for one product, and only "Харьцуулах" then answers 409 "same product" (which also costs 1 of the 30 compares). The error path marks both, so the user can recover.
Fix: for the checked state and toggle, also match on url + price.

### 4. [LOW] UNCONFIRMED - text-does-not-fit: the wrong-pick warning line clips the price on a computer; the name placeholder is clipped at 320 px
File: app/components/compare-bar.tsx:74-75; app/components/compare-add-panel.tsx:125
- `lg:grid-cols-4`: text width per pick = 189 px (1024 px window) to 208 px (1100 px and up). "Энэ барааг шалгана уу · " (about 173 px) + "2,799,900₮" (about 72 px) = 245 px in a `truncate` line: the price is cut and the seller is gone, just when the user has to decide which pick to remove.
- Placeholder "Samsung Galaxy Tab S10" needs about 176 px, the input has about 162 px at 320 px.
Check: `scrollWidth > clientWidth`.
Fix: put the warning on its own line; use a shorter placeholder.

### 5. [LOW] Keyboard focus can still go behind the sticky bar outside the listing rows
File: app/components/listing-row.tsx:8, :44 (the only `scroll-mb-36`), app/components/compare-bar.tsx:133 (sticky container)
The "Төстэй бараа" toggle, the source list links, lead links and the footer button have no scroll margin, so tabbing with picks ticked can leave the focused element under the bar (WCAG 2.4.11). With the add panel open the bar is also far taller than the 144 px margin of the rows.
Fix: `scroll-padding-bottom` on `html` while the bar shows.

## Acceptance items

| # | Item | Status | Where |
|---|------|--------|-------|
| 1 | Checkbox on each row (exact and near), outside the shop link | done | listing-row.tsx:40-55; report-view.tsx passes `pick` for both lists; test "each listing has a checkbox" |
| 2 | Bottom bar with count and "Харьцуулах", from 2, stops at 4 | done | compare-bar.tsx:147-170; `togglePick` refuses a fifth (compare-picks.ts:40); checkboxes off at 4 |
| 3 | "Нэрээр нэмэх" runs a normal POST /api/scan, shows first results, keeps earlier picks | done | compare-add-panel.tsx:27-40 (same body shape, double tap guarded by `running`), :54 first 5; picks live in the store, not the report |
| 4 | Unsaved report: checkboxes off with the reason | done | compare-picks.ts:29 (`toPick` null), report-view.tsx note; the add panel has its own note (compare-add-panel.tsx:52) |
| 5 | Old ?report= links, report screen apart from checkboxes, 20/hour, Facebook text never saved | done | no change under app/api or the ?report= effect; add-by-name sends `listingUrl: null` and no post text. The row got narrower to make room for the checkbox: see finding 1 (320 px only) |

Out of scope changes: none (row grid, `break-words`, main flex column and the note serve the items).

## Hunts
- unverified-dependency-contract: clean. React 19 ref-as-prop and `aria-disabled` through the Base UI wrappers show working behaviour in the worker's screenshots (focused input, sending state); `useSyncExternalStore` snapshots are stable (cached `picks`, constant server value).
- text-does-not-fit: findings 1 and 4. Bar bottom row, add-panel result rows and the report note fit or wrap.

## Also swept, clean
Hooks order and dependencies; the render-time `setOpen` reset; listener cleanup (`pageshow`, `keydown`); double-send lock; the error clearing rule (`stillWrong`); hydration of stored picks; storage blocked or broken; no `dangerouslySetInnerHTML`; shop links still https only; `/compare?id=` built from a validated 12-hex id; types and async in lib/compare-picks.ts.

## Coverage
Checked: full diff of the 9 files; app/page.tsx, report-view.tsx, listing-row.tsx whole; lib/compare-request.ts, app/api/compare/route.ts, app/api/scan/route.ts; app/compare/page.tsx (first part); components/ui/{button,input,badge}.tsx, globals.css, layout.tsx, top-bar.tsx; spec, tasks, worker smoke note; worker screenshots 10, 18-width-320, 18-width-360, 20.
Not verified: a real iPhone or Android phone (keyboard over the add panel and over the sticky bar, including the keyboard opening when a panel with results is reopened; home-screen app; safe area without viewport-fit=cover); Safari; a screen reader; print; no browser run of my own, so widths in findings 1 and 4 are estimates plus the worker's screenshots; no interaction tests exist for the add panel or the send button (only the worker's smoke); silent-failure and security lanes are left to their reviewers.
Issue: T007 - 5 items: 5 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → clean · text-does-not-fit → findings 1, 4
Tests: not re-run by me (caller at this head: 231 + 19 pass, tsc and lint pass)

```qri-v1
[
{"severity":"MEDIUM","category":"ui-correctness","abstract":"At 320 pixels the seller name and cheapest badge overlap the price.","file":"app/components/listing-row.tsx"},
{"severity":"MEDIUM","category":"error-handling","abstract":"A failed or refused second name search discards earlier paid results.","file":"app/components/compare-add-panel.tsx"},
{"severity":"LOW","category":"ui-correctness","abstract":"The same listing from another search can be ticked twice.","file":"app/components/report-view.tsx"},
{"severity":"LOW","category":"ui-correctness","abstract":"The wrong pick warning line clips the price on desktop.","file":"app/components/compare-bar.tsx"},
{"severity":"LOW","category":"accessibility","abstract":"Keyboard focus can hide behind the sticky compare bar.","file":"app/components/compare-bar.tsx"}
]
```
