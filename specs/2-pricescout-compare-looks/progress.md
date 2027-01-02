# Progress - spec 2 compare looks for phones and MacBooks

Rules for any session that writes this file: under 15 000 bytes (`wc -c`) · **Next step** is one line · each line at most 300 characters · detail goes to `progress-archive-<date>.md` · **Open decisions**: waiting questions only (decided → `Decided:` in Fields; none → no line).
Base `main` (spec started at 9e5ccc2). Merge rule: brain merges (global CLAUDE.md, his own GitHub repos). No CI in the repo: the gate is the task's `proves:` run locally.
PRs merged: #21 (a522f78) #22 (0574fc0) #23 (3977e4e) #24 (966ae34) #25 (e31212e) #26 (0b1ceab) #27 (5fed93f) #28 (27ab21b) #29 (ae7fd49) #30 (4a13b97) #31 (1839d0b)

## Fields
- Name: Pricescout-Compare-Looks
- Tracker: none - specs/2-pricescout-compare-looks/spec.md
- Goal: iPhone, Galaxy S and MacBook get the compare look of the iPads: drawing on one scale, family colour, extra rows
- Done-condition: 3 live links on the user's iPhone (phones only, MacBooks only, mixed with an iPad); the old iPad link looks as before
- Decided 2027-01-01: one scale per compare, biggest group sets it · same level = same colour (4 iPad colours) · phone rows + camera, mAh, weight, water · Mac rows + battery hours, weight, cores, fan
- Decided 2027-01-01: one deploy at the end, Claude deploys · the four small problems of PR #20 are T006
- Decided 2027-01-01: Plus and S+ yellow, S25 Edge blue · iPads get only the weight, shown in mixed compares (T009) · plan approved (start T001)
- Decided 2027-01-02 by the brain: iPhone 13 = 173 g (Apple en-gb and ja-jp; fr-fr and de-de say 174) · weights never from Apple's US page, it has mmWave
- Decided 2027-01-02 by the user: the laminated line is "Шил ба дэлгэцийн хооронд зайгүй"
- Done-condition passed: 4 links opened on the user's iPhone, "they look right" (user, 2027-01-02, live a838022c)
- Decided 2027-01-02 by the user: T010 starts. A shop offer with "Used" in its title does not set the new price range, and the page marks it as used
- Decided 2027-01-02 by the user (T010): fix the search page and the compare page · only used offers on sale → show the used price with the mark "Хуучин"
- Decided 2027-01-02 by the user: fix both texts (T011), deploy it · commit the spec 2 files via a docs PR
- Must not change: a compare of only iPads (except the "laminated" line), saved format and API, model ids, lib/matching.ts, old ?report= links, Facebook text never saved
- Plan review: 2027-01-01 · 14 gaps, 14 taken
- Platform rules: free Workers + D1, no new shop requests, no migration, repo is PUBLIC, facts looked up by saved modelId, title readers stay out of the page JavaScript, no rebuild while a server or smoke runs
- Live now: version 383d8580-e04c-4b7d-8644-85e4371f5262 (main 1839d0b, 2027-01-02 07:33 UTC) · rollback 8f4dd77a-2bfa-47f7-92b5-7820c5bdfa35
- Live before this spec: version 54d84ec1-a884-4f01-9ab3-be0cd54824e3 (2027-01-01 14:31 UTC) = the rollback · D1 id: `npx wrangler d1 list` · https://ub-price-scout.ganzo.workers.dev

## Done
- T001 one shape for all devices · PR #21 · local: 253 unit + 29 rendered pass, tsc + lint clean, 2302 compares same HTML · cost: 2 runs · 9m50s · out 71k · cache-w 478k
- T002 phone and laptop drawings, one scale · PR #22 · local: 256 unit + 33 rendered pass, tsc + lint clean, browser 320/390/1100 · cost: 2 runs · 24m01s · out 223k · cache-w 1164k
- T008 rows per group, system row, readings script · PR #23 · local: 263 unit + 35 rendered pass, tsc + lint clean, browser 320/390/1100 · cost: 2 runs · 45m52s · out 212k · cache-w 1274k
- T005 facts of 40 MacBooks · PR #24 · local: 268 unit + 35 rendered pass, two readings 520 cells 0 differences, tsc + lint clean · cost: 3 runs · 20m10s · out 133k · cache-w 1094k
- T003 facts of 30 iPhones · PR #25 · local: 274 unit + 35 rendered pass, two readings 420 cells 0 differences, tsc + lint clean · cost: 4 runs · 29m40s · out 174k · cache-w 1196k
- T004 facts of 24 Galaxy S · PR #26 · local: 278 unit + 35 rendered pass, two readings 312 cells 0 differences, tsc + lint clean · cost: 4 runs · 39m09s · out 180k · cache-w 1022k
- T009 weight of 46 iPads · PR #27 · local: 279 unit + 35 rendered pass, two readings 46 cells 0 differences, tsc + lint clean · cost: 3 runs · 25m21s · out 71k · cache-w 457k
- T006 four small page problems · PR #28 · local: 279 unit + 38 rendered pass, tsc + lint clean, browser 320/359/360/390/1100, A4 PDFs with names on each page · cost: 2 runs · 10m09s · out 114k · cache-w 809k
- T007 README, deploy, 3 live links · PR #29 · local: 279 unit + 38 rendered pass, browser smoke 10 steps + live smoke 7 steps PASS (smoke-T007.md) · live a838022c · cost: 2 runs · 34m09s · out 108k · cache-w 738k
- Goal check of T001-T009 on the live site (a838022c): PASS, 0 CRITICAL, HIGH or MEDIUM → reviews/goal-verifier-spec2.md; the iPhone part was then done by the user
- T010 used offers leave the new price range, mark "Хуучин" · PR #30 · local: 294 unit + 41 rendered pass, tsc + lint clean · live 8f4dd77a: link 6a36d9781aa2 and a real search "MacBook Air M4" start at 4,599,900, no used offer in the range · cost: 2 runs · 17m01s · out 128k · cache-w 1102k
- T011 two texts for used offers · PR #31 · local: 299 unit + 44 rendered pass, tsc + lint clean · live 383d8580: both new texts in the live files, the old one gone · cost: 2 runs · out 74k · cache-w 471k

## Open findings
- T011 not fixed: LOW compare-table.tsx:112, "Энд зөвхөн хуучин санал байна" can stand above a sold-out new offer
- T011 not fixed: MEDIUM app/page.tsx:118, shop entries with no `listings` are left out of the list and counts, outside the spec, the reviewer calls it safe
- T011 Not verified: a live search with only used offers (none found), real iPhone, print → reviews/T011-react-reviewer.md
- T010 not fixed: MEDIUM unconfirmed compare-bar.tsx:78, the price of a used pick in the error state may be cut at 360 px
- T010 not fixed: LOW unconfirmed report.ts:36, "Used" after letter 180 of a title is not seen
- T010 react-reviewer Not verified (1 long line): no browser, page JavaScript not opened, no live search → reviews/T010-react-reviewer.md
- T007 smoke, not fixed: MacBook Neo 256 GB says "Touch ID (512 GB)" · many "Мэдээлэл алга" in a mixed compare · phone 26x53 px beside a MacBook · 4 phones print a last page with one row
- T007 smoke Not tested: real iPhone or Safari, real share sheet, live swipe and print, red colour on the live site → smoke-T007.md
- T003 reviews Not verified (6 lines): batteries + sale months + 60 Hz from Wikipedia only, iPhone 13 173 or 174 g, no browser look → reviews/T003-typescript-reviewer.md and -2.md
- T005 not fixed: LOW macbook-details.ts:8, video hours of the M1, M2 and M3 Max were measured on the Pro, the comment does not say so
- T005 not fixed: LOW macbook-details.ts:5, the comment does not name the mini-LED source and the 16-inch M1 Max weight of Wikipedia
- T005 typescript-reviewer Not verified (4 lines): browser look, months + fans + macOS from Wikipedia only → reviews/T005-typescript-reviewer.md
- T004 typescript-reviewer Not verified (4 lines): S23 FE weight and beta page, S23 weights without mmWave not said on the page, no browser look → reviews/T004-typescript-reviewer.md
- T009 typescript-reviewer Not verified (1 long line): no real browser, live site → reviews/T009-typescript-reviewer.md
- T009 not fixed: LOW rendered-html.test.mjs:430, the mixed compare test sets the iPad weight by hand, so no page test proves the saved weight
- T006 not fixed: LOW app/globals.css:139, an opened long shop list prints whole on page 2, about 40% of page 1 stays white, nothing is lost
- T006 react-reviewer Not verified (1 long line): print in Safari + Firefox + on a phone, real screen reader → reviews/T006-react-reviewer.md
- T006 worker Not verified: print from Safari, iPhone or Firefox, a real phone, a real screen reader; on A5 paper a thin coloured line at the bottom of pages 1 to 3
- T008 not fixed: MEDIUM compare-readings.mjs:54, a model missing in both files is not reported (the unit tests of T003-T005 catch it, see spec)
- T008 not fixed: MEDIUM compare-readings.mjs:26, no rule for two battery sizes in its header (the rule is in spec.md, T003)
- T008 not fixed: LOW compare-readings.mjs:107, cells that are null on both sides are not counted, a model written twice in the JSON is silent
- T008 react-reviewer Not verified (1 long line): print, dark mode, real iPhone, live link, fan count of the 16-inch M5 Max → reviews/T008-react-reviewer.md
- T008 notes for T003-T005, T009: raw facts, types PhoneFacts and MacBookFacts in details.ts, `null` = not found · allowed texts and the JSON form of a reading are at the top of compare-readings.mjs · IPHONE_IDS, GALAXY_S_IDS, MACBOOK_IDS are exported
- T008 decided by the source: iPhone Duo takes the USB-C Apple Pencil (own fact) · MacBook Neo has Touch ID only with 512 GB, so "Touch ID (512 GB)" · weight without mmWave · Mac ports without the headphone jack
- T002 react-reviewer Not verified (3 lines): print, real iPhone Safari, dark mode, enlarged text, live site → reviews/T002-react-reviewer.md
- T001 react-reviewer Not verified (4 lines): no browser or print look, live link not opened (T007 covers both) → reviews/T001-react-reviewer.md

## Open decisions (for the user)

## Next step
Spec closed 2027-01-02: T001-T011 merged and live, goal-verifier PASS for T001-T009, done-condition passed on the user's iPhone, spec files committed with a docs PR. New work starts from **Open findings**, as a new issue or spec
