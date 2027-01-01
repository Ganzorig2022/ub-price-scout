# Not verified: all parts, copied word for word from the review files

## T001-code-reviewer-round1.md

Not verified: no live shop search and no run on Cloudflare Workers, timing is from this Mac only
Not verified: how often shops really write the titles in findings 1-4; the saved samples hold none of them
Not verified: npm test, tsc and lint not run by me (passed at this head according to the brief); tests/facebook-collect, tests/price-scale and tests/rendered-html not run
Not verified: opening an old saved report; the diff changes no stored field and no report code, but I opened none

## T001-code-reviewer-round2.md

Not verified: no live shop search and no run on Cloudflare Workers; timing is from this busy Mac only, and single first runs were much slower (up to 732 ms for the tokenizer)
Not verified: how often shops write the titles in findings 1-3; the saved samples hold none of them
Not verified: npm test, tsc and lint not run by me (passed at this head according to the brief); tests/facebook-collect, tests/price-scale and tests/rendered-html not run
Not verified: opening an old saved report; the diff changes no stored field and no report code, but I opened none
Not verified: the suggested fixes were not tried in code

## T001-code-reviewer.md

Not verified: no live shop search and no run on Cloudflare Workers; timing is from this Mac only
Not verified: how often shops write the titles in findings 1 and 2; the saved samples hold none of them
Not verified: npm test, tsc and lint not run by me (they run in the shared queue, I have no result); tests/facebook-collect, tests/price-scale and tests/rendered-html not run
Not verified: opening an old saved report; the diff changes no stored field and no report code, but I opened none
Not verified: the two suggested fixes ran only in a scratch copy, on 15 titles and the 44 tests, not on the real samples and not timed

## T002-typescript-reviewer-rebuild1.md

Not verified: CPU time on a real Cloudflare Worker (only measured on this Mac, best of 3 runs); the live shops (no request sent); how often the texts of findings 1 to 5 occur in the shops (none in the 335 different saved titles, Unegui free text is the least covered); whether the MacBooks of iTStore and Next have filled RAM and storage fields (macbook.json holds titles only); the Compare page and T004 with these values; PR merge state and CI (no PR exists for this branch); npm run build and tests/rendered-html.test.mjs were not run.

## T002-typescript-reviewer-round1.md

Not verified: CPU time on a real Cloudflare Worker (only measured on the Mac); the live shops (no request sent, the live iTStore search is from the brief); how often the texts of findings 1 to 11 occur in the shops (none of them gave a wrong value in the 189 saved hits); descriptions of PC Mall products beyond the first 650 characters were not read by eye; whether the Compare page and T004 handle these values (not built yet); PR merge state and CI (not asked, no PR named).

## T002-typescript-reviewer-round2.md

Not verified: CPU time on a real Cloudflare Worker (only measured on the Mac, warm); the live shops (no request sent); how often the texts of findings 1 to 10 occur in the shops (a search of the saved samples found no doubled drive, no "memory card" size beside a storage size and no "Core m3"); the Compare page and T004 with these values (not built yet); PR merge state and CI (no PR named); npm test, tsc and lint were not run again, as asked.

## T002-typescript-reviewer-round3.md

Not verified: CPU time on a real Cloudflare Worker (only measured on this Mac); the live shops (no request sent); how often the texts of findings 1 to 6 occur in the shops (the saved samples have none of them; no shop field in the samples lists two variants); the Compare page and T004 with these values (not built yet); PR merge state and CI (no PR named, not looked up); npm run build and the other test files were not run; the scratch fix was not run against the unit tests.

## T002-typescript-reviewer.md

Not verified: CPU time on a real Cloudflare Worker (only measured on this Mac, best of 3 runs); the live shops (no request sent); how often the texts of findings 1 to 5 occur in the shops (none in the 335 different saved titles, Unegui free text is the least covered); whether the MacBooks of iTStore and Next have filled RAM and storage fields (macbook.json holds titles only); the Compare page and T004 with these values; PR merge state and CI (no PR exists for this branch); npm run build and tests/rendered-html.test.mjs were not run.

## T002-worker-rebuild.md

- Not verified: CPU on a real Worker, live shops, the Compare page, `npm run build`, how often the "can still be wrong" texts occur.

## T002-worker-redesign.md

Not verified: CPU time on a real Cloudflare Worker · live shops (no request sent) · the Compare page with these values.

## T003-typescript-reviewer-round1.md

Not verified: tsc, lint and the full test:unit run (not run, as the brief asked; reported as passed at this head).
Not verified: how often the titles of findings 1 to 4 occur at real UB shops; the saved samples hold none, and Facebook or Unegui titles were not in the samples.
Not verified: speed on a real Cloudflare Worker, only on this Mac with Node.
Not verified: the callers of matchModel, none exist yet (T004, T006).

## T003-typescript-reviewer-round2.md

Not verified: tsc, lint and the full test run (not run, as the brief asked; reported as passed at this head).
Not verified: how often the titles of findings 1 to 5 occur; the saved samples hold none, and there are no Facebook or Unegui titles in them.
Not verified: speed on a real Cloudflare Worker, only on this Mac with Node.
Not verified: the callers of matchModel, none exist yet (T004, T006).

## T003-typescript-reviewer.md

Not verified: tsc, lint and the full test run (not run, as the brief asked).
Not verified: how often the titles of findings 1 to 4 occur; there are no Facebook or Unegui titles in the saved samples.
Not verified: speed on a real Cloudflare Worker, only on this Mac with Node.
Not verified: the callers of matchModel, none are in this diff (T004, T006).
Not verified: the list values and storage sizes, not checked again in this round, as the brief asked.

## T004-silent-failure-hunter-round1.md

Not verified: CPU time in workerd and with typical report sizes; any real saved report from D1; whether a live shop gives a product address with a stray "%"; the used prices against the poster; the spec lists' values. Outside my lane, not judged: the spec asks for `accessoryVerdictFor(query, ...)` and the code calls `accessoryVerdict` without the query (`lib/compare.ts:144`).

## T004-silent-failure-hunter.md

Not verified: any real saved report from D1; how often a live shop states a RAM size that the model does not have; CPU time in workerd; the `next build` and lint; the used prices against the poster; the spec lists' values.

## T004-typescript-reviewer-round1.md

Not verified: CPU time on a real Worker (cold first call measured 13-28 ms on this Mac for reports with no specs, above the 10 ms budget)
Not verified: no real saved report from D1; reports were built from the samples with summarize()
Not verified: no caller yet (T005), so pick validation and report loading were not reviewed
Not verified: used prices against the poster picture itself, only against the second reading
Not verified: no PR, so CI and merge state were not checked; npm run build not run

## T004-typescript-reviewer.md

Not verified: CPU time on a real Worker (not measured again in this round)
Not verified: no real saved report from D1; reports were built from the samples with summarize()
Not verified: no caller yet (T005), so pick validation and report loading were not reviewed
Not verified: used prices against the poster (unchanged since round 1)
Not verified: no PR, so CI and merge state were not checked; npm run build not run

## T005-security-reviewer-round1.md

Not verified: CPU time and the 10 ms limit on a real Worker; the D1 size limit and how a full D1 behaves; the built routes over HTTP (npm test not run, as asked); how large real saved reports are; dependency audit not run (no dependency changed in this diff); who can read the production logs; deleting or taking back a shared compare (no such path exists in the code).

## T005-security-reviewer.md

Not verified: the built routes over HTTP, so also the new checks in tests/rendered-html.test.mjs (npm test not run, as asked); the exact error texts of the real D1; who can read the production logs; round 1 items that stay open (CPU time on a real Worker, the D1 size limit and how a full D1 behaves, how large real saved reports are); dependency audit not run (no dependency changed in this diff); deleting or taking back a shared compare (no such path exists in the code).

## T005-silent-failure-hunter-round1.md

Not verified: the live Cloudflare site after a 413 (finding 2); real D1 failures (timeout, overload, full database), only simulated errors; whether the copied `dist` was built from exactly 6c3844b (it holds the new compare route); CPU time of a POST on the free plan (an over-limit request is ended by the platform, no catch sees it); a chunked upload without content-length through the unpatched build; `npm test`, tsc and lint; deletion or expiry of saved rows (no such path exists in the files I read).

## T005-silent-failure-hunter.md

Not verified: a real dropped upload in workerd or on the live site, only a simulated stream error in Node; the live site after a 413 (T008); whether the copied `dist` was built from exactly 894c649; real D1 failures; CPU time of a POST on the free plan; `npm test` with the changed rendered-html test, tsc and lint; deletion or expiry of saved rows (no such path exists in the files I read).

## T005-typescript-reviewer-round1.md

Not verified: the real Cloudflare Worker and the real D1 (CPU time per request, behaviour after a 413); I did not repeat the worker's CPU measurement.
Not verified: merge readiness and CI - no PR yet, and the repo has no workflow folder.
Not verified: real saved reports - my smoke used small made-up reports, not a real 15-shop report or an old one without specs.
Not verified: the `?report=` link in a browser - only the API answer and the code that reads it.
Not verified: lifecycle - nothing deletes or expires compare rows (nor scan rows); no item asks for it.

## T005-typescript-reviewer.md

Not verified: the real Cloudflare Worker and the real D1 (CPU time per request, behaviour after a 413 = finding 4, for T008).
Not verified: merge readiness and CI - no PR yet, and the repo has no workflow folder.
Not verified: real saved reports - my smoke used small made-up reports, not a real 15-shop report or an old one without specs.
Not verified: the `?report=` link in a browser - only the API answer and the code that reads it.
Not verified: a body whose connection breaks halfway (the new 400 branch) - read in the code only, no test and no run.
Not verified: lifecycle - nothing deletes or expires compare rows (nor scan rows); no item asks for it.

## T006-react-reviewer.md

Not verified: a real iPhone or Android phone, and the app installed on a home screen (finding 3) · a real screen reader (only the markup was read) · the real share sheet (share was faked in the browser; the closed-sheet case was read in the code and in the worker's script, not run by me) · the 15 second timeout and a lost network (read in the code, not run; 503 was run) · large text settings of the phone · Safari sideways scrolling by finger (only the worker's iOS screenshot) · the live Cloudflare site.

## T006-silent-failure-hunter.md

Not verified: anything in a real browser or on a phone (share sheet, copy, retry button, a blocked script file, sticky names); the order of address and effect on a client-side link from T007; a second `/compare?id=` opened by a client-side link while the compare page is already open (the effect would not run again; no such link exists today); real D1 failures and the live site; `npm test`, the build and lint (the other reviewer); deletion or expiry of saved compares (no such path in the files I read).

## T007-react-reviewer.md

Not verified: a real iPhone or Android phone (keyboard over the add panel and over the sticky bar, including the keyboard opening when a panel with results is reopened; home-screen app; safe area without viewport-fit=cover); Safari; a screen reader; print; no browser run of my own, so widths in findings 1 and 4 are estimates plus the worker's screenshots; no interaction tests exist for the add panel or the send button (only the worker's smoke); silent-failure and security lanes are left to their reviewers.

## T007-security-reviewer.md

Not verified: nothing was run in a browser or on a phone (back-button unlock, storage blocked, real requests); the rest of lib/compare.ts and app/components/compare-table.tsx were not reviewed (only the https test name and the link line were seen); the part of tests/unit/compare-picks.test.mjs cut off in the output was not read; no dependency audit (the diff changes no dependency file); the cross-site scan POST above was not tried.

## T007-silent-failure-hunter.md

Not verified: no browser or phone run (no dev server, no live site, no real search); how the free Workers plan answers when a scan exceeds its limits; behaviour on iOS Safari before 16; stopped navigation after a saved compare; the tests in tests/unit/compare-picks.test.mjs and tests/rendered-html.test.mjs were not read.

## T009-typescript-reviewer.md

Not verified:
- Spec values: I opened no source page. The second reading was taken as given, and no cell looked wrong to me. I have no own knowledge of the iPhone 18 Pro, iPhone Duo and Galaxy S26 values.
- No real iPhone phone ads were available (the saved files hold three iPhone titles, two of them accessories), so how often sellers write the forms in findings 1 to 5 is not known.
- Speed on Cloudflare Workers was not measured, only on this Mac.
- `npm run build` and the rendered-html test were not run. There is no PR for this branch yet, so no CI result or merge state was seen.
- Nothing calls `matchModel` yet, so the accessory check by product address (finding 4) can only be checked in T004.
- None of the suggested fixes was tried.

## T010-typescript-reviewer.md

Not verified:
- Spec values: I opened no source page and checked no cell. The second reading was taken as given, and no cell looked wrong to me. I have no own knowledge of the M5 Pro / Max PROLED, M6 and MacBook Neo values.
- No real MacBook Pro title with a chip and no Facebook or Unegui ad was in the saved files, so how often sellers write the forms in findings 1 to 6 is not known.
- Speed on Cloudflare Workers was not measured, only on this Mac.
- `npm run build` and the rendered-html test were not run. There is no PR for this branch yet, so no CI result or merge state was seen.
- `matchModel` has no caller outside lib/spec-lists yet, so the accessory check by address and price (T004) could not be checked.

## T011-typescript-reviewer-round1.md

Merge readiness: no PR metadata was read, so CI and conflicts are not verified.
Not verified: PR state, CI and merge conflicts; live shop searches, so how often a part or clone title really appears is unknown; CPU time on Cloudflare Workers (new patterns are bounded, not timed); lib/facebook-collect.ts behaviour with the new match result.

## T011-typescript-reviewer.md

Merge readiness: no PR metadata was read, so CI and conflicts are not verified.
Not verified: PR state, CI and merge conflicts; live shop searches, so how often a shop writes "Retina" or "SSD M2" is unknown; CPU time on Cloudflare Workers (the patterns are bounded per word, not timed); lib/facebook-collect.ts was not run (it only tests the match for null).

## T012-security-reviewer.md

Not verified: the limiter on a real D1 or a real Worker (only SQLite in memory and Node); the free plan numbers (5 million rows read, 100,000 writes and 100,000 requests a day are from memory); whether LIMIT_SALT is set on the live site; whether a Cloudflare rule in front of the Worker limits requests; the built routes over HTTP (npm test not run, as asked); dependency audit not run (no dependency changed in this diff).

## T012-silent-failure-hunter.md

Not verified: the new SQL on real D1 (only node:sqlite was used, so the shape of an empty RETURNING result in a D1 batch is not tested); two requests at the same moment; whether LIMIT_SALT is set on the live Worker (without it the code uses the salt from the public repo and logs nothing); `npm test`, build, `tsc` and lint (another reviewer); live site and its logs.

## T012-typescript-reviewer.md

Not verified: the new SQL on a real D1 or in workerd (only node:sqlite with a hand-made batch); requests that run at the same time; the URL parser of workerd for IPv6 (only Node 22.23.5; the built compatibility date is 2026-08-13); which IPv6 block size Mongolian providers give one home; the live site (nothing deployed).

## T013-react-reviewer-round1.md

Not verified: the real page in a running server (none started; widths were copied from the screenshots into a static page) · that dist/ CSS was built from this exact head · a real iPhone or Android phone, Safari line breaking, large text settings · a real screen reader (only the code was read) · `npm test` rendered tests and build (author's run: 21 pass; not re-run because it writes dist/) · how often real shop titles hit findings 1 and 2 (no run over the saved samples).

## T013-react-reviewer-round2.md

Not verified: the real page in a running server (left to the browser check) · that dist/ CSS was built from this exact head · a real iPhone or Android phone, Safari line breaking, large text settings · a real screen reader · tsc, lint and `npm test` not re-run (caller's run at this head) · how often all-capital titles occur beyond the saved samples

## T013-react-reviewer-round3.md

Not verified: the real page in a running server (the strip was rebuilt as static HTML with the same classes) · that dist/ CSS was built from this exact head · iPhone Safari or a real Android phone: line breaking, ellipsis and font widths may differ, and the break characters were probed in Chrome only · large text settings, and the fallback font before Golos Text loads · 3-4 product widths and 390 px were not re-run in this round for the finding 1 pairs · `npm test` rendered tests and build (not run, it writes dist/) · a real screen reader

## T013-react-reviewer.md

Not verified: the real page in a running server (the strip was rebuilt as static HTML with the same classes; the browser check on 5199 runs apart) · that the dist/ CSS used by the probe was built from this exact head (the name box classes did not change) · iPhone Safari or a real Android phone: line breaking, ellipsis and font widths may differ · large text settings, and the fallback font before Golos Text loads (fewer letters show there) · look-alike letters from another alphabet (Latin C against Cyrillic С) also give different starts, not tested on screen, none seen in the 395 strings · a real screen reader

## T014-react-reviewer.md

Not verified: no browser or phone run (phone keyboard and focus on the status line, scroll position when a new answer replaces the list, the panel at 390 px with an error plus a retained list); no screen reader; the full npm test was not re-run by me (the author reports 235 + 19 pass at this head); no test renders the add panel or the compare bar, so the component wiring (what is dispatched on each answer, the status log) is checked by reading only; silent failures are left to the second reviewer.

## T014-silent-failure-hunter.md

Not verified: no browser, phone or screen reader run (no dev server, no live site, no real search); the component wiring has no test that I saw or ran, so it was judged by reading; how often all shops are silent in one scan; what a Cloudflare free-plan error page looks like for this Worker; app/api/compare/route.ts was not re-read.

## goal-verifier-compare.md

- The user's phone test; any real phone, Safari or browser; any click, tick, layout, scroll, sticky names, share sheet, dark mode, print.
- The 21 rendered-page tests (need a build).
- That the live Worker code is exactly main 1322ba4.
- A compare made by me on live (no POST allowed); 4 products live; shop links opening.
- Rate limit refusal live; CPU time and error 1102 on Workers (smoke-T008.md records 16 ms and 39 ms against a named 10 ms).
- Spec list values against their sources, and used prices against the poster.
- A live MacBook or phone search; blocked or changed shop data; local D1 setup lines in README.
- Accepted open findings in progress.md were not re-tested.
