# T002 react-reviewer: phone and laptop drawings, one scale per compare

Range: origin/main (a522f78) ... fbd4973, one commit.

## Findings

None. No CRITICAL, HIGH, MEDIUM or LOW finding.

## Items of the brief

1. done - app/components/device-drawing.tsx. Phone: body from its outer size, corners and frame in %. Laptop: lid, screen, thin base line. Tablet: as today, with smaller corners when a MacBook sets the scale. The tablet and laptop corners are fixed rem values, not %; the smallest laptop drawing is over 80% of a column, so this does not show.
2. done - lib/spec-lists/details.ts, `WIDEST` and `columnInches`. The group sets the scale, not the models present: iPhone 16 with Galaxy S24 uses the open Duo, MacBook Air with iPhone uses 14.01 inches.
3. done - device-drawing.tsx, `ROOM_FOR_TEXT` 0.4 and `BIG_TEXT` 0.6, decided from the share of the column. Sums are under Hunts.
4. done - three new files, registered in details.ts, with the six samples. A scratch copy with all 30 iPhones, 24 Galaxy S and 40 MacBooks, changed only in those three files, passes tsc and all 289 tests.
5. done - tests/unit/compare-view.test.mjs uses `iphone-99`.
6. done for the six samples - iphone-16 and galaxy-s24 yellow; iphone-duo, galaxy-s26-ultra and macbook-pro-16-m5-max purple; macbook-air-13-m4 blue. The other models come in T003-T005.
7. done - tests/fixtures has no diff and the "same HTML" test is green.

Files that must not change: no diff in ipad-details.ts, globals.css, tests/fixtures, the saved lists, compare.ts, matching.ts, app/api, worker, db, drizzle, package.json, package-lock.json.

## Proofs by running

- New tests on the old code (origin/main with the new tests): the three drawing tests fail, and details.test.mjs fails as a file. The fourth new rendered test, "the size text has room", passes on the old code, because there only iPads are drawn. It does fail on wrong values in the new code (next point).
- 11 deliberate changes, one at a time in a scratch copy, each caught by at least one test: text threshold 0.35 and 0.45, big text from 0.4, phone frame 0.35, Galaxy drawn as a tablet, scale from the models present, no group guard in ownText, iPhone 16 purple, a wrong Galaxy width, a title reader imported, an iPad corner changed. (One unrelated test also fails in that copy without any change, because the copy has not all files of the repo. It is not counted.)
- iPads only: 2232 compares rendered with the old and the new code have the same hash (all pairs of the 46 iPads, each with a product without details, sets with a 13 inch, a mini and an unknown id, and odd ids: undefined, null, 5, {}, [], "", "constructor", "__proto__", "toString", "hasOwnProperty", a text of 100 000 characters). No odd id gives an error.
- Client JavaScript of the new build: the details are in the page chunk; texts that only the title readers have ("Exynos 2500", "Exynos 2400e", "Snapdragon 8 Elite Gen 5", "A20 Pro") are in no client file.
- The new Tailwind classes are in the built CSS. No max-sm or max-[..] class was added.

## Numbers against the sources (all opened with curl on 2027-01-01)

- iphone-16: 71.6 x 147.6 mm, support.apple.com 121029 - same
- iphone-duo: open 164.6 x 117.8 mm, apple.com/iphone-duo/specs - same
- galaxy-s26-ultra: 78.1 x 163.6 mm, samsungmobilepress.com and Wikipedia - same
- galaxy-s24: 70.6 x 147 mm, samsungmobilepress.com and Wikipedia - same
- macbook-air-13-m4: 11.97 x 8.46 in, 122209 - same
- macbook-pro-16-m5-max: 14.01 x 9.77 in, 126319 - same
- Widest MacBook: 14.01 in on 111901, 111838, 117737, 121554 and 126319, 14.0 on 148302 - the comment is right
- `inches` of the six samples agree with the saved lists. Android 17 is the current system of the S24 and the S26 on Wikipedia. iOS 27 lists the iPhone 16 and the Duo. macOS Golden Gate runs on every MacBook Air and Pro from the M1 on.

## Coverage

Checked: the full diff; device-drawing.tsx, compare-table.tsx, details.ts, the four details files, compare-view.ts, the saved lists; `npx tsc --noEmit` and `npm run lint` (clean, react-hooks configured); `npm test` in the worktree; the scratch-copy proofs above; the screenshots at 320, 390 and 1100 px as contact sheets, and mac-phone-320 and mixed4-640 in full size. The worktree git state is clean.
Not verified: I opened no browser myself. The screenshots were taken 1 to 2 minutes before the commit; what they show agrees with the committed code, but no build id proves it.
Not verified: print, real iPhone Safari, dark mode or enlarged system text, and the live site.
Not verified: the sizes in my 94-model fill test are approximate and typed in by me. They prove that the files can be filled and the text fits, not the facts of T003-T005.
Issue: none named in the brief (7 spec items: 7 done, 0 partly, 0 missing, 0 cannot tell; out of scope: 0)
Hunts: text-does-not-fit → clean (column 119 px, text estimated at 0.6 em a character: iPhone 16 among phones has 46 px and needs 38; iPad 10.9 next to a MacBook has 53 px and needs 48, and at 128 px it has 57 and needs 54) · unverified-dependency-contract → n/a (no dependency call in the diff)
Tests: run (256 unit + 33 rendered pass, 0 fail)

Verdict: APPROVE
Reviewed: .claude/worktrees/t002-drawings @ fbd49734c41df98ed688bba536ffae4c97675e83

```qri-v1
[]
```
