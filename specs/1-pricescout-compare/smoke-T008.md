# T008 live checks

Live version: 04e6f64c-bef0-4758-95e3-e6beb1535676 (main 1322ba4), 2027-01-01 09:54 UTC, https://ub-price-scout.ganzo.workers.dev. The version id of each request was read from `wrangler tail`. Rollback: e7ded089-96a1-481c-82c3-e756b50312a3.

## API, run by the brain with curl
| Check | Result |
|---|---|
| Pages `/`, `/compare`, `/compare?id=<wrong>` | 200 |
| Wrong id on both APIs, no id | 404, 404, 400 |
| 3 old saved reports (`/api/scan?id=`) | 200 |
| Real search "iPad Air" | 200 in 4.3 s, 38 listings, saved |
| Compare saved 3 times, opened 15+ times | 200 |
| Compare id asked as a report | 404 |
| 20 KB POST, then GETs (3 rounds, chunked, and one shared connection) | 413, then every GET 200. The local wrangler problem is not on the live site |
| New rate-limit SQL on the real D1 | right counts: scan 1 and 1, compare 3 and 3. A refused request was not tried live |
| LIMIT_SALT | NOT set (`wrangler secret list` is empty), the public default is used |
| CPU time | first compare POST 16 ms, then 7 and 5; search 39; GET 1-5. All "ok", none stopped. The free plan names 10 ms |

## Browser, live site

Live version 04e6f64c, headless Chrome through `chrome-devtools-axi`, 390x844, touch, iPhone user agent, 2027-01-01. Buttons were pressed in the page; no API call was made by hand. Compare id: `9b2bbd3def93` (https://ub-price-scout.ganzo.workers.dev/compare?id=9b2bbd3def93). Product searches used: 2 of the 5 allowed ("iPad Air", "Samsung Galaxy Tab S10").

| Step | Result | What was seen |
|---|---|---|
| 1. Search "iPad Air" | PASS | Results in about 4 to 6 s: 13 same-product offers with prices and shop names. No sideways page scroll |
| 2. Tick 2 results | PASS | 64 GB (M1) and 256 GB (M2). Bottom bar: "2 бараа", "Нэрээр нэмэх", "Харьцуулах" (on). The names show after a tap on "2 бараа" |
| 3. Add by name | PASS | 8 found. Ticked "Samsung Galaxy Tab S10+ Gray 256GB" (PC Mall). Bar shows 3 picks, the first 2 kept |
| 4. Compare | PASS | 3 columns, third one by sideways scroll of the table. Price, shops, screen, RAM, storage, chip, used price. Names stay at the top while scrolling down and move with the table. Offers with unknown stock come before "Дууссан" ones (64 GB column, all 8 offers) |
| 5. Fresh browser, no storage | PASS | Same 3 products at 390 px and 1100 px. localStorage, sessionStorage and cookies were empty. All 3 columns fit at 1100 px |
| 6. Share | PASS, sheet not seen | The button calls `navigator.share` with the right title and link; headless Chrome shows no sheet. With `navigator.share` removed by script (a simulated browser without it) the button showed "Холбоос хууллаа ✓" and the clipboard write resolved |
| 7. Old report `?report=b30a59159968` | PASS | Opens as a report ("агаар чийгшүүлэгч"), no error |
| 8. `/compare?id=doesnotexist` | PASS | "Харьцуулалт олдсонгүй" with a "Бараа хайх" button, no spinner |
| 9. Compare at 320 px | PASS | No sideways page scroll. Names and the listing name under them are readable; the third header name is cut with "…", the full name is in the line below |
| 10. Console | PASS, 1 expected line | No messages on home, report, compare (320, 390, 1100) and old report. The wrong-id page logs "Failed to load resource: 404" for its own 404 answer |

Seen, could confuse a real user (not fixed, not checked against older versions):
- Report page: "Нэмэлт мэдээлэл хэрэгтэй ... үнийн хүрээ олдсонгүй" stands right above a price range and "Яг ижил 13 бодит санал". Those 13 mix M1 to M4, 64 to 256 GB and Cellular. The old report shows the same text above its range.
- Add by name: the list is by price, so a search for "Tab S10" starts with two sold-out A-series tablets. The S10 models are lower, some behind "Бусад 3 барааг харах", and every one is tagged "Төстэй".
- Old report age reads "31882 минутын өмнө" (about 22 days, shown in minutes).
- The 3 tablet picks stay in the bottom bar on an unrelated old report (air humidifier).
- Compare, 64 GB column: two "Best Computers 2,299,900₮" rows look identical (the search showed them as two colours).

Not tested: a real iPhone or Safari; the native share sheet itself; the small note under names that start the same (these 3 names differ); 4 products; opening the shop links; dark mode; the rate limit refusal; the print button.

## After the browser test
- User's phone, 2027-01-01, version 04e6f64c: done-condition passed (said by the user; which phone and browser was not said).
- LIMIT_SALT set at 10:14 UTC, live version is now 50b0ce8c-471e-4d1f-ba66-b105afcdcf69 (same code). Same visitor: the compare key in `scan_limits` changed from 59dfcea to bc3d6ec. After it: home 200, compare POST 200, two saved compares 200, an old report 200.
- After LIMIT_SALT (50b0ce8c), run again: search "iPad Air" and a compare made from it, saved and opened: see the brain's report, compare id bf9ae7fd12fa.
