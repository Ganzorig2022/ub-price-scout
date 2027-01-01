## Goal Verification: PASS
PASS for what can be checked without a phone or browser. It excludes: the on-phone done-condition (I cannot repeat it), the screen layout, and the 21 rendered-page tests (they need a build). No blocking problem found.

Goal: search any product, tick 2-4 results or add one by name, see them side by side on a phone (price range, shops, specs), share as a link.
The user said on 2027-01-01 that the done-condition works on their phone (phone and browser not named). I did not and cannot repeat that.

| Requirement (spec.md) | Verdict | Evidence |
|---|---|---|
| Search any product | met | Live POST /api/scan "iPad Air": 200 in 4.5 s, id 81f12cb98360, 13 exact + 25 near, 17 sources |
| Tick 2-4 | met (code, not clicked) | listing-row.tsx checkbox beside the link; compare-picks.ts MIN 2, MAX 4; compare-bar.tsx button off below 2 |
| Add by name, earlier picks kept | met (code, not clicked) | compare-add-panel.tsx uses /api/scan; picks in their own store (compare-store.ts) |
| Side by side: price range, shops, specs | met (data and code; layout not seen) | GET /api/compare?id=9b2bbd3def93: 3 products (third is Tab S10+) with price, offers, specs; compare-table.tsx has those rows |
| Share as link | met (share sheet not seen) | compare/page.tsx ShareButton (navigator.share, clipboard fallback); both saved ids answer 200 to a plain curl |
| Done-condition on the user's phone | cannot tell | User's statement only (progress.md T008 line) |
| Specs from title + search answer; list wins; else per shop | met | Live scan values from title and shop; compare.ts compareSpecs; compare of the live scan gives list + stated |
| Missing spec says "Заагаагүй", no guess | met | compare-table.tsx SpecCell "missing"; Tab S10+ ram = missing |
| Used prices dated, no sellers/phones/links | met | lib/used-prices/ipad.ts: checkedAt 2027-01-01, ids and numbers only |
| MUST NOT: old ?report= links | met (API and code) | /api/scan?id=b30a59159968 200 (6 exact, 11 near); /?report= 200; app/page.tsx diff leaves the load path alone |
| MUST NOT: report screen | met, with approved changes | report-view.tsx, listing-row.tsx diffs add checkboxes, a hint line and the bar; narrower phone columns |
| MUST NOT: 20 scans an hour | met (code; refusal not tried live) | app/api/scan/route.ts: consumeHourlyBudget(request,"scan",20,400); unit tests pass |
| MUST NOT: Facebook text never saved | met | See below |
| Exception: accessories leave the range | met | accessoryVerdictFor says "yes" for "Apple Magic Keyboard, iPad Air 11-inch"; live exact list has no accessory |
| Free Workers + D1, no new shop requests, no migration | met | cody.ts adds fields to the same request; no db/ or drizzle/ change since a3cabe6; tables: scans, scan_limits |
| Blocked shop data = not stated, not an error | cannot tell live | specs.ts/cody.ts tolerate missing fields (read in part); no blocked case forced |
| Public repo, nothing private | partly checked | No phone-like number in specs-cody.json or used-prices; rest of repo not scanned |
| T001 no accessories, no Plus; tests dir; own file | met | "Samsung Galaxy S25+ 256GB" is "near" for "Galaxy S25"; lib/accessories.ts; package.json "tests/unit/*.test.mjs" |
| T002 specs, raw text never stored | met | D1: no description/fields/text/raw key in any saved row |
| T003 iPad list, 36 generations | met | Loaded: 46 models, 36 generations; "iPad Air 10.9 256GB" gives null |
| T009 phone lists; T010 MacBook list | met (values not re-read) | 30 iPhone, 24 Galaxy S, 40 MacBook models; source URLs in the files |
| T004 compare logic | met | Run on the live scan + old report: ok, 3 products; unit tests pass |
| T005 save/open API, both 404s, README lines | met | /api/compare?id=b30a59159968 404; /api/scan?id=9b2bbd3def93 404; wrong id 404; no id 400; README.md:65-66 |
| T006 compare page, phone first | cannot tell visually | /compare and /compare?id= 200; sticky names and column widths in code |
| T007, T014 tick and add by name | met (code + unit tests) | compare-picks.ts: no id means not tickable, errors keep results, silent shops named |
| T011 MacBooks in range and memory | met by tests only | unit tests pass; no live MacBook search |
| T012 refused requests do not use site limit | met (code + tests) | rate-limit.ts COUNT_GLOBAL condition, IPv6 /64 |
| T013 selling shops first, names differ | met (code + tests) | offersInOrder, nameNotes in compare-table.tsx |
| T008 README, deploy | met; commit of live code cannot tell | 50b0ce8c at 100%, secret LIMIT_SALT listed, README.md:27. Wrangler shows no commit hash |

### Facebook text
- D1 SELECT on keys and lengths only: 30 reports, 8 compares. facebookLeads holds only pageUrl, searchUrl, seller, status (240 items, longest 153 chars).
- The only strings over 200 chars are 10 values under "url" (max 203).
- The only DB inserts of content are app/api/scan/route.ts:38 and app/api/compare/route.ts:54. /api/intake and /share write no report.
- listingUrl is empty in all 30 reports. The query column can come from a pasted post's extracted name (old behaviour; longest saved 33 chars).

### Problems found
None that breaks the goal. Two notes:
- The price range also changed beyond "accessories leave": Plus models leave (T001), unsure keyboard/bag titles go to "near" (T001), MacBooks join (T011). All are written tasks of this spec, but the "must not change" line names only accessories.
- PRs: #3 to #16 are all MERGED, and the merge commits match progress.md.

## Coverage
- Read spec.md, progress.md, tasks.md, smoke-T008.md, and the main new code files and diffs.
- curl GET on /, /compare, /compare?id=, /?report=, /api/compare (2 good ids, wrong id, no id, report id), /api/scan (old id, wrong id, compare id). One real POST /api/scan (saved one row, used one of the 20 searches). No POST to /api/compare.
- wrangler deployments status, secret list, D1 SELECTs (no row text printed). gh pr view #3 to #16.
- npm run test:unit 244/244; npx tsc --noEmit exit 0; npm run lint no findings.
- Local run of compareProducts on the live scan + old report; list counts loaded from lib/spec-lists.
- git status after: only the untracked specs/ folder, as before. No build, no deploy, no file changed in the repo (temp files in the scratchpad only).

## Not verified
- The user's phone test; any real phone, Safari or browser; any click, tick, layout, scroll, sticky names, share sheet, dark mode, print.
- The 21 rendered-page tests (need a build).
- That the live Worker code is exactly main 1322ba4.
- A compare made by me on live (no POST allowed); 4 products live; shop links opening.
- Rate limit refusal live; CPU time and error 1102 on Workers (smoke-T008.md records 16 ms and 39 ms against a named 10 ms).
- Spec list values against their sources, and used prices against the poster.
- A live MacBook or phone search; blocked or changed shop data; local D1 setup lines in README.
- Accepted open findings in progress.md were not re-tested.
