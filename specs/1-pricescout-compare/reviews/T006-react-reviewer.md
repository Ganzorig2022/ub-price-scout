# T006 compare page - react-reviewer

Diff: `origin/main...HEAD` at 93757e4, 5 files, +632. No CRITICAL or HIGH.

## MEDIUM

[MEDIUM] 1. The sticky names can be the same for two different products
File: app/components/compare-table.tsx:203
Issue: `line-clamp-3` cuts a name that is a long shop title before the part that tells two products apart.
Why: Two real laptops from the saved sample (POST /api/compare accepts the pair) both show "Lenovo IdeaPad Slim 3 15AMN8, AMD Ryzen 5 40, AMD Radeon..." at 390 px. The difference (256GB / 512GB, No OS / Win 11) is cut. The full title row scrolls away, so further down the strip no longer says which column is which. With 3-4 products the columns are narrower and also move sideways. Seen in the browser on one real pair, 1 pair of the 30 laptop titles in the sample. Names from the saved list are short and not affected.
Fix: When two cut names would look alike, add what differs to the strip (known storage / RAM on its own line), or leave out the words that all products share at the start.

[MEDIUM] 2. The shops that sell at the shown price can be hidden behind three sold-out ones
File: app/components/compare-table.tsx:103
Issue: `offers` come cheapest first with the sold-out ones included, and the cell shows only the first 3.
Why: Real sample, "iPad Air (5th gen) 64 GB": the price row says 2,299,900, and the three visible shops are all "Дууссан" at 1,590,000 to 1,990,000. The two shops with the shown price are behind "Бусад 5 санал". The person reads "sold out everywhere, and cheaper than the range". Checked with `compareProducts` over the four seeded sample reports: 39 of 152 ticked listings have more than 3 offers, 8 of them (all this one product) hide every offer that is not sold out.
Fix: In OffersCell put the offers that are not sold out first (keep the price order inside each part), then slice.

[MEDIUM] 3. UNCONFIRMED - in the app installed on an iPhone home screen the names can sit under the clock
File: app/components/compare-table.tsx:198 (with app/layout.tsx:28)
Issue: The strip sticks at `top-0`, and the layout sets `statusBarStyle: "black-translucent"`, which draws the page under the status bar in the installed app. The served viewport meta has no `viewport-fit=cover`, and the strip has no safe-area padding.
Why: The first line of each name would be covered by the clock and the notch while scrolling. In Safari it is fine (ios-2.png). It matters once T007 opens this page from inside the installed app. The top bar has the same old risk, but it scrolls away and the strip stays.
Check: Add the site to the home screen on an iPhone, open a compare inside it, scroll down. If covered: `viewport-fit=cover` and `env(safe-area-inset-top)` on the strip, or another status bar style.

## LOW

[LOW] 4. The failed state is silent for a screen reader, and retry loses the focus
File: app/compare/page.tsx:94
Issue: The "failed" and "missing" cards have no live role, and the retry button is removed when it is pressed.
Why: Measured with a 503 and then a good answer: no alert or status role on the failed card, and after Enter on "Дахин оролдох" the focus is on BODY, also after the table came. A keyboard or reader user starts again from the top of the page.
Fix: Give the message `role="alert"`, and move the focus to the heading (`tabIndex={-1}`) after a retry.

## Issue items

1. done - compare-table.tsx:29, 198-217. Measured: no sideways page scroll at 320, 390, 640, 667, 768, 1100 px; two fit at 320 and 390; four fit at 1100 (1066 of 1066 px). Strip follows the scroller (213). See finding 1 for names that look alike.
2. done - compare-table.tsx:229-235. See finding 2 for the order of the shops.
3. done - compare-table.tsx:39-65
4. done - compare-table.tsx:120-153, badge "Ялгаатай" and bold at 180, compare-view.ts:112
5. done - compare-table.tsx:51-66, page.tsx:105
6. done - compare-view.ts:83, compare-table.tsx:72-92
7. done - page.tsx:36-48
8. done - page.tsx:17-30, 83-98, compare-view.ts:73
9. done - compare-table.tsx:177-235. Shop links, "Бусад" and the share button are 40 px or more. Only the old shared top bar is smaller (32 and 36 px), not changed here.

Out of scope: nothing. `lib/compare-view.ts` and the TSX loader in the test are needed by items 4, 6, 8 and the tests.

## Security sweep (no separate reviewer)

- The id from the URL goes through `encodeURIComponent` into the API call and the shared link, is never rendered, and the API reads it with a bound query. Clean.
- Links: `javascript:` in mixed case and with a tab inside, and `http:`, gave no link. An https url with a quote and a script tag came out encoded. `rel="noreferrer"` also cuts the opener.
- Names, titles and sellers with HTML (`<img onerror>`, `<b onclick>`) were shown as text, no script ran. No `dangerouslySetInnerHTML`.
- Nothing private in the new code or tests.

Verdict: WARNING - 3 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t006-compare-page @ 93757e476b3acc2a7eb8eda9197deaa9e2714604

## Coverage
Checked: the full diff; lib/compare.ts, app/api/compare/route.ts, top-bar, styles, types, layout, globals.css, ui button/card/badge, public/sw.js, eslint config (react-hooks and jsx-a11y are on). `npm test`, `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0). A copy of the build on local wrangler with the worker's rows and own rows (same names, 8-digit prices, hostile text) in headless Chrome at 320, 390, 640, 667, 768 and 1100 px: overflow, tap heights, link focus under the strip, collapse of the shops, share refused then copied, broken data, 503 then retry. All 7 named screenshots.
Not verified: a real iPhone or Android phone, and the app installed on a home screen (finding 3) · a real screen reader (only the markup was read) · the real share sheet (share was faked in the browser; the closed-sheet case was read in the code and in the worker's script, not run by me) · the 15 second timeout and a lost network (read in the code, not run; 503 was run) · large text settings of the phone · Safari sideways scrolling by finger (only the worker's iOS screenshot) · the live Cloudflare site.
Issue: T006 - 9 items: 9 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: unverified-dependency-contract → finding 3 · text-does-not-fit → finding 1 (measured in the browser; no other text leaves its cell, 8-digit prices fit at every width)
Tests: run (225 pass: 211 unit, 14 rendered)

```qri-v1
[
  {"severity": "MEDIUM", "category": "ui-correctness", "abstract": "Sticky product names are cut so two different laptops can show the same name", "file": "app/components/compare-table.tsx"},
  {"severity": "MEDIUM", "category": "ui-correctness", "abstract": "Three cheaper sold-out offers can hide every shop that sells at the shown price", "file": "app/components/compare-table.tsx"},
  {"severity": "LOW", "category": "accessibility", "abstract": "Failed state is not announced and retry drops the keyboard focus", "file": "app/compare/page.tsx"}
]
```
