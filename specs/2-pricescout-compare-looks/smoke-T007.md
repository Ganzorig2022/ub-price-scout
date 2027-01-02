## Local build

Commit `8b29b02` (branch `docs/t007-readme-smoke`), production build from `npm test`, served by `wrangler dev` on port 5217 with a local D1. Headless Chrome on a Mac, 2027-01-02. Saved compares were seeded with made-up shops and prices, except the old live link, which is the saved answer of one read-only request to the live API. Screenshot names are in the smoke scratch folder `t007/`.

| Step | Result | What was seen |
|------|--------|---------------|
| 1 checks | PASS | `npm test`: 279 pass, 0 fail, then 38 pass, 0 fail. `tsc --noEmit` exit 0. `npm run lint` exit 0. |
| 2 local server | PASS | Tables created, server answered on 5217. |
| 3 saved compares | PASS | Phones 2 and 4, MacBooks 2 (two sets), mixed MacBook + iPad + iPhone, iPad + iPhone, iPads 2 and 4, Galaxy S22 + S23, old link `9b2bbd3def93`. The local API answer for the old link is the same JSON as the live one. |
| 4 three widths | PASS | 390, 320 and 1100 px. Every column with a model has a drawing of the right shape (phone, Duo unfolded, laptop, tablet). One scale per compare: the 16-inch MacBook is widest, a phone beside it is 26 x 53 px with its size under it. Yellow, blue, purple and red seen. Expected rows per group. Mixed: "Системийн хувилбар" with "macOS 27", "iPadOS 27", "iOS 27" badges, and the iPad weight. iPads only: no weight row. Galaxy badges: green 17, yellow "16 дээр зогссон", grey "15 дээр зогссон". No "undefined", "null" or "NaN", no sideways page scroll, no cut Mongolian text. |
| 5 old link | PASS | Compared with live at 390 and 1100 px. The only visible text difference is the line "Шил ба дэлгэцийн хооронд зайгүй" under the two "LCD, laminated" values. Drawing sizes, colours, corners and size text are equal. |
| 6 swipe | PASS | Touch swipe at 390 and 320 px with 3 and 4 products: the names strip and the columns had the same scroll position and the same left edges, also after scrolling down the page. |
| 7 print | PASS | A4 PDF, with and without background graphics: phones 4 (3 pages), MacBooks 2 (2 pages), mixed (3 pages). Product names are at the top of every page. |
| 8 page flow | PASS | Searched "iPhone 16", ticked two results, opened "Нэрээр нэмэх", searched "MacBook Air", ticked the M4 one, pressed "Харьцуулах". The compare opened with two phone drawings and one laptop, and real RAM and chip values. 2 product searches in total. |
| 9 console and log | PASS | No console message on home or on the compares. No error line and no failed request in the server log. |
| 10 stop | PASS | The server on 5217 and the headless browsers of this smoke are stopped. |

### Could confuse a real user

- MacBook Neo, 256 GB column: "Түгжээ тайлах" says "Touch ID (512 GB)". A quick reader can think this 256 GB one has Touch ID. It does not. `neo2-390.png`
- In a mixed compare many cells say "Мэдээлэл алга" where a person knows the answer is "it has one" or "it has none": MacBook camera and water protection, iPad camera and battery. The iPad part is as decided in the spec. `mixed3-1100.png`
- With a MacBook in the compare a phone drawing is very small (26 x 53 px), and at 390 and 320 px the third column is off screen until you swipe. `mixed3-390.png`, `swipe-mixed3-320-a.png`
- Printing 4 phones gives a third page with only the last row (water protection). `pdf/phones4.pdf`

### Not tested

- A real iPhone or Safari. Width and touch were emulated in Chrome.
- A real printer and Safari printing.
- The live deploy and live new compares.
- Old `?report=` links and the share button.
- Colours of iPhone Plus, iPhone Air, iPhone mini, Galaxy S+ and S25 Edge.
- The grey "Хуучирсан, шинэчлэлт авахгүй" text of an old Apple model.
- In the page flow, the first press of the search button through the browser tool sent no request. The second press, with a fresh element reference, worked. The cause was not checked.

## Live site

https://ub-price-scout.ganzo.workers.dev, version `a838022c-ad5c-4cd0-aa6b-a78e4f539e41` (main `ae7fd49`), read back with `wrangler deployments status` at 100%. Headless Chrome on a Mac, 2027-01-02, width and touch emulated. Screenshot names are in the scratch folder `t007-live/`.

| Step | Result | What was seen |
|------|--------|---------------|
| 1 three compares | PASS | Made with the real buttons (search, tick, "Нэрээр нэмэх", "Харьцуулах"). For the mixed one the iPhone and the MacBook were ticked on the reports saved by the earlier searches. |
| 1 first search press | PASS | Pressed once right after the page opened (about 1.7 s after the start of loading): one `POST /api/scan`, 200. Pressed once after a 3 s wait (about 4.5 s): one `POST /api/scan`, 200. The failed first press of the local smoke did not happen again. A press before the page scripts load was not tried. |
| 2 three widths | PASS | 390, 320 and 1100 px, each link in a new browser with empty storage. A drawing in every column, one scale, size text, colours (yellow, blue, purple), rows of each group, names and facts agree. Prices and shop names shown. No "undefined", "null" or "NaN", no cut text in the screenshots, no sideways page scroll (the table scrolls inside itself at 390 and 320 px with 3 products). |
| 3 old link `9b2bbd3def93` | PASS | 390 and 1100 px against the screenshots from before the deploy. The only text difference is "Шил ба дэлгэцийн хооронд зайгүй" under the two "LCD, laminated" values. Drawings, colours and rows look the same. `old-390.png`, `old-1100.png` |
| 4 old report `b30a59159968` | PASS | Opens as a report ("агаар чийгшүүлэгч", prices and verdict card). `report-390.png` |
| 5 share button | PASS | On the mixed compare the share sheet call got `/compare?id=ccd4e860dca6`. With the share sheet taken away, the same link went to the clipboard call and the button said "Холбоос хууллаа ✓". Both calls were replaced by a recorder, so no real share sheet was opened. |
| 6 console | PASS | No message on home, on the three compares, on the old link or on the old report. |
| 7 close | PASS | Only the browser sessions of this smoke were stopped. |

### The three links

- Phones: https://ub-price-scout.ganzo.workers.dev/compare?id=4a4e51d98458 : iPhone 16 128 GB, Galaxy S25 256 GB, Galaxy S25 Ultra 256 GB
- MacBooks: https://ub-price-scout.ganzo.workers.dev/compare?id=6a36d9781aa2 : MacBook Air 13-inch (M4) 16/256 GB, MacBook Pro 14-inch (M4) 16/512 GB
- Mixed: https://ub-price-scout.ganzo.workers.dev/compare?id=ccd4e860dca6 : iPad Air 11-inch (M3) 128 GB, iPhone 16 128 GB, MacBook Air 15-inch (M4) 16/256 GB

Searches used: 5 of the 8 allowed.

### Could confuse a real user

- MacBook Air 13 column: the price range starts at 3,790,000₮ and the two TurboTech rows at that price are used machines ("Used" in the shop title). The compare page does not say "used" there. `b-390.png`
- In the mixed compare many cells say "Мэдээлэл алга" (iPad and MacBook camera, water protection, cores). The iPhone drawing is very small (26 x 53 px), and at 390 and 320 px the MacBook column is off screen until you swipe. `c-390.png`, `c-320.png`

### Not tested

- A real iPhone or Safari, and the real share sheet.
- Swipe and print on the live site.
- Red colour (mini, SE, e, FE, Neo), Galaxy badges for old Android, iPhone Duo.
- A second reading of the facts against the maker's pages. Only a few values were read by eye for sense.
