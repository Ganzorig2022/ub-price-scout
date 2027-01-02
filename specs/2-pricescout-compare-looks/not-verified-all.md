# All "Not verified" parts of the reviews, spec 2

Copied word for word from the review files. Some were checked later by the T007 smoke (smoke-T007.md).

## reviews/T001-react-reviewer.md
Not verified: no browser was opened (no look at the page at 320, 390 or 1100 px, no print). The open state of the "Бусад N санал" button is not in the fixtures; its code did not change. The live site and the real saved link were not read. The iPad facts were not read again from Wikipedia; they are only shown to be the same as before.
## reviews/T002-react-reviewer.md
Not verified: I opened no browser myself. The screenshots were taken 1 to 2 minutes before the commit; what they show agrees with the committed code, but no build id proves it.
Not verified: print, real iPhone Safari, dark mode or enlarged system text, and the live site.
Not verified: the sizes in my 94-model fill test are approximate and typed in by me. They prove that the files can be filled and the text fits, not the facts of T003-T005.
## reviews/T003-typescript-reviewer-2.md
Not verified: the other facts of the 30 models were not read again, round 1 did that and they did not change.
Not verified: which iPhone 13 weight is physically right, Apple's own pages say 173 g and 174 g; 173 is the decision from the brief.
Not verified: no browser look at the drawings, no dark mode, no print, no live site.
## reviews/T003-typescript-reviewer.md
Not verified: batteries, first sale months and 60 Hz come from Wikipedia only, Apple does not give them on its spec pages.
Not verified: which iPhone 13 weight is right without mmWave, Apple's own pages say 173 g (en-gb, ja-jp) and 174 g (de-de, fr-fr).
Not verified: no browser look at the drawings of the 28 new models, no dark mode, no print, no live site.
## reviews/T004-typescript-reviewer.md
Not verified: the weight of the S23 FE (209 g) on a page of one non-US country: no such page was found, only the press kit, the global newsroom and Wikipedia
Not verified: the androidheadlines.com page named for the S23 FE beta: it answered 403 to me, so its text was not read
Not verified: that the weights on the Samsung UAE page (S23, S23+, S23 Ultra) are without mmWave: the page does not say it
Not verified: how the page looks in a browser; port and fingerprint reader were read on Wikipedia per series, not for each model
## reviews/T005-typescript-reviewer.md
Not verified: how the 36 new models look in a browser (only the HTML tests ran, no look at 320, 390 or 1100 px)
Not verified: release months, fans and newest macOS have one source, Wikipedia; not compared with Apple's press releases or Apple's own macOS 27 list
Not verified: merge with the iPhone and Galaxy branches, which change the same test lines
Not verified: that the second reading was really blind; I see only its result
## reviews/T006-react-reviewer.md
Not verified: print in Safari and Firefox (Safari not tried, Firefox is not installed) and on a real phone or printer; a real screen reader (I read the code only); the live page in a browser by me (I used static HTML and the worker's pictures); the add panel width at 320 px measured by me (estimate and picture only); old ?report= links opened by me (no code for them is in the diff)
## reviews/T008-react-reviewer.md
Not verified: no browser opened by me, only 5 of the 15 screenshots read; print, dark mode, enlarged text and a real iPhone not looked at; the live link 9b2bbd3def93 not opened; the fan count not tied to the exact 16-inch M5 Max; facts of models outside the six samples checked only where a finding or item 7 names them.
## reviews/T009-typescript-reviewer.md
Not verified: the page in a real browser (no server was started); the full npm test and a build on top of the newest main e31212e (the Mac was too busy, only 5 test files ran there); CI, because there is no PR yet; the live site.
## reviews/T010-react-reviewer.md
Not verified: no browser or phone was used, so the look of the badge, the narrow columns and the print page were not seen. No build was made, so the page's JavaScript was not opened to check that title readers stay out; only the imports were read. The full rendered-html file was not run, only 11 tests chosen by name. No live search and no real saved compare from D1 was opened. How often real used titles leave out storage or RAM (finding 1) is not known.
## reviews/T011-react-reviewer.md
Not verified: no browser or phone was used, so pressing the block, a new search after it, and opening a report by link were only read in the code; no test covers the state in app/page.tsx. No build was made: the dist folder is 3 minutes older than the commit. lib/matching.ts was already in the search page's script before this change, through lib/facebook-collect.ts; this diff does not change that. No real saved report from D1 was opened and no live search was made.
