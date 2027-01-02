# T001 react-reviewer: one shape for all devices

Range: origin/main (9e5ccc2) ... 70a3859, two commits (19d3139 test, 70a3859 refactor).

## Findings

None. No CRITICAL, HIGH, MEDIUM or LOW finding.

## Items of the brief

1. done - lib/spec-lists/details.ts:23-44. `DeviceDetails` has group, family, inches, body, facts, os (name, version, newest), checked. `deviceDetails(modelId)` calls the only group there is, `ipadDetails`.
2. done - lib/spec-lists/ipad-details.ts:54-63 and 124-139. The 0.35 frame is in `body`. The drawing boxes have the same style text as before for all 46 models.
3. done - lib/compare-view.ts:15 and 70, app/components/device-drawing.tsx. No old name (`.ipad`, `IpadDrawing`, `IPAD_COLOR`, `IpadDetails`) is left in app, lib or tests.
4. done - app/components/compare-table.tsx:26-45 and 302. `GROUP_ROWS.ipad` lists the seven rows; a row shows when a product's group lists it. The order on the page comes from `ROWS`, and it is the old order.
5. done - see "Same HTML proof". Shops are "Shop A", "Shop 1" and so on, links are shop.example. `data-slot="ipad-drawing"` and the `bg-ipad-*` classes keep their names.
6. done - tests/unit/ipad-details.test.mjs and tests/unit/compare-view.test.mjs. Run against the old code: the two tests in compare-view that read `device` fail, and ipad-details.test.mjs fails as a whole file, because details.ts does not exist there.

Files that must not change: app/globals.css, lib/spec-lists/ipad.ts, lib/compare.ts, lib/matching.ts, app/api, worker, db, drizzle, package.json and package-lock.json have no diff.

## Same HTML proof

- 19d3139 changes only files under tests/. Its test and fixtures pass on a copy of 9e5ccc2 (the old code), on 19d3139 and on 70a3859.
- The test compares the full string that `CompareTable` renders (names strip, drawings, every row) with the fixture. Its only edit is a line break between two tags.
- It fails on each of 10 deliberate changes, tried one at a time in a scratch copy: corner radius class, frame 0.35 to 0.36, widest iPad, a label text, two badge classes, a row taken out of the group list, a family color, the newest iPadOS, no drawings.
- It passes with TZ = UTC, America/Los_Angeles, Asia/Ulaanbaatar and Pacific/Kiritimati, and with the clock moved to 2026-12-31, 2027-06-01 and 2031-02-28.
- Extra check, wider than the fixtures: 2302 compares rendered with the old and the new code (every pair of the 46 iPads, each iPad with a product that has no details, sets of four, odd ids: undefined, null, 5, {}, "", "constructor", "__proto__", "toString"). The output is byte for byte the same.
- The client CSS file of a build of the old code and of the new build is the same file (same name and hash).

## Platform rules

- No new request, migration or dependency.
- details.ts and ipad-details.ts do not import ipad.ts. ipad-details.ts imports details.ts for types only, so there is no import cycle at run time. In the new build, text that only ipad.ts has is in no client JavaScript file.
- Odd model ids give null, in the unit tests and in the old/new comparison.
- No max-sm or max-[..] class was added or changed.

## Coverage

Checked: the full diff; compare-table.tsx, device-drawing.tsx, compare-view.ts, details.ts, ipad-details.ts, the three changed test files and the new same-HTML test; the T001, T002 and T008 parts of spec.md; `npx tsc --noEmit` (clean), `npm run lint` (clean, react-hooks is configured), `npm test` in the worktree; the proofs above in scratch copies of 9e5ccc2, 19d3139 and 70a3859.
Not verified: no browser was opened (no look at the page at 320, 390 or 1100 px, no print). The open state of the "Бусад N санал" button is not in the fixtures; its code did not change. The live site and the real saved link were not read. The iPad facts were not read again from Wikipedia; they are only shown to be the same as before.
Issue: none named in the brief (the 6 spec items above: 6 done, 0 partly, 0 missing, 0 cannot tell; out of scope: 0)
Hunts: text-does-not-fit → clean (no text, class or width changed, the HTML is the same) · unverified-dependency-contract → n/a (no dependency call in the diff)
Tests: run (253 unit + 29 rendered pass, 0 fail)

Verdict: APPROVE
Reviewed: .claude/worktrees/t001-device-shape @ 70a3859eeef55a7678b29abedf2335f973c3e6f7

```qri-v1
[]
```
