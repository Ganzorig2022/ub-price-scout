# T005 - facts of 40 MacBooks - typescript-reviewer

Scope: `git -C .claude/worktrees/t005-macbook diff origin/main...HEAD` (5 files, 2 commits). Local branch, no PR was named, so there is no merge state or CI to read.

## Findings

No CRITICAL, HIGH or MEDIUM finding. No wrong cell was found.

### LOW

1. **The battery hours of six Max models were measured by Apple on the Pro, and the file does not say so.** `lib/spec-lists/macbook-details.ts:8`
   The M1, M2 and M3 generation pages (111902, 111901, 111340, 111838, 117736, 117737) print one number for both chips. Their footnotes name only Pro machines in the test. From the M4 on, Apple prints a number for each chip. So the page shows "22" hours for the 16-inch M3 Max and "21" for the 16-inch M4 Max, and the older one looks better only because Apple measured another chip. The cells are what Apple prints and should stay. The comment already has such a note for the weight on 111902; the same half sentence for the hours is missing.

2. **Two source notes are missing in the file comment.** `lib/spec-lists/macbook-details.ts:5`
   - "mini-LED": the Apple pages only say "Liquid Retina XDR"; the word is in the display rows of the Wikipedia MacBook Pro page. The old comment named that source, the new one dropped it. The value is right for all the M1 to M6 models.
   - Weight of the 16-inch M1 Max: Apple (111901) gives 4.8 pounds, 2.2 kg. Wikipedia has one cell of 4.7 lb for every 16-inch M1 model. The file correctly keeps Apple. The spec asks for a note where two sources differ. I keep this at LOW because the file never names Wikipedia as a source of the weight.

## Issue check (items of the brief)

1. Done. `tests/unit/macbook-details.test.mjs:13-17`. Proof in a scratch copy: I took `macbook-pro-14-m6` out of the facts AND the reading. The script still passed (39 models, 507 cells, 0 differences, exit 0); the unit test failed and named the model.
2. Done. `tests/unit/macbook-details.test.mjs:19-25` compares inches, year, CPU and GPU cores and colour for every model.
3. Done. All facts are there for 40 models, no `null`. Sources are named at `lib/spec-lists/macbook-details.ts:3-10`. Two notes could be added (finding 2).
4. Done. Air = air, Pro and PROLED = pro, Neo = mini; held by the same test.
5. Done. 40 models in both files, 520 cells compared, 0 differences, exit 0.
6. Done. `WIDEST_MACBOOK` is computed from the list: 14.01. Held by `tests/unit/macbook-details.test.mjs:50-52`.
7. Done. The protected files have no diff. "a saved compare with iPads gives the same HTML as before" passes.

Out of scope: nothing. The changed dates in the two shared tests are needed by the new checked date.

## Facts read by me

I downloaded all 28 Apple pages again on 2027-01-02, turned them into text with my own script, and compared them with the facts file by a second script of mine, not with the workers' tools. 9 cells for each of the 40 models: inches, width, depth, weight, video hours, resolution, ports, screen type, Touch ID. Result: 360 cells, 0 different. Limits of that script: for screen type it reads "Liquid Retina XDR" as mini-LED, and for Touch ID it checks only that the page names it.

Read by eye, for all 40: cores per chip (Apple), month of first sale and fan (Wikipedia), macOS 27 (Wikipedia).

The likely shared mistakes, one by one:
- Pro against Max weight: 16-inch M1 2.1 / 2.2, 14-inch M2 1.60 / 1.63, 16-inch M2 2.15 / 2.16, 14-inch M3 1.61 / 1.62, 16-inch M3 2.14 / 2.16, 14-inch M4 and M5 1.60 / 1.62, 16-inch M4 and M5 2.14 / 2.15, PROLED 1.38 / 1.40 and 1.82 / 1.84. All agree. The 14-inch M1 page has one weight, 1.6, for both.
- Hours where Apple gives two: 14-inch M4 22 / 18, 16-inch M4 24 / 21, 14-inch M5 22 / 20, 16-inch M5 24 / 22, PROLED the same as M5. All agree.
- 13-inch Pro M1 and M2: fan yes, 2 Thunderbolt / USB 4 ports, no MagSafe, 20 hours, 1.4 kg. Both have the Touch Bar. All agree; the page has no row for the Touch Bar.
- Thunderbolt: 3 for Air M1 to M3, 13-inch Pro and the 14-inch M3 (two ports, with HDMI, SDXC and MagSafe); 4 for Air M4 and M5, Pro M1 to M3 with Pro or Max, and the 14-inch M4, M5 and M6; 5 for M4 and M5 with Pro or Max, also PROLED. All agree.
- macOS 27 on the M1 models: the Wikipedia page lists "MacBook Air (M1, 2020 or later)", "MacBook Pro (M1, 2020 or later)" and "MacBook Neo". Agrees.
- PROLED: 3024 x 1986 and 3472 x 2266, 14.2 and 16.3 inches, tandem OLED, up to 120 Hz, on sale 6 November 2026. M6: 12 / 12 cores, 24 hours, 3 x Thunderbolt 4, one fan, 6 November 2026. All agree.
- Neo: one USB 3 and one USB 2 port, both USB-C, no MagSafe; no Touch ID with 256 GB, Touch ID with 512 GB; no fan; 11 March 2026. Agrees.
- The 14-inch M3 has a second date on Wikipedia, 8 March 2024, for a later configuration. First sale is 7 November 2023, as in the file.

Verdict: WARNING - 2 LOW, nothing that must change before merge
Reviewed: .claude/worktrees/t005-macbook @ 43abb03b8436990d13908d33342b2f6b04ea7a58

## Coverage
Checked: full diff; macbook-details.ts, macbook.ts, details.ts, compare-readings.mjs; the 28 Apple pages, apple.com/macbook-neo/specs and 4 Wikipedia pages, downloaded again; `npx tsc --noEmit` and `npm run lint` clean; compare-readings 520 cells, 0 differences; one mutation in a scratch copy; macbook-details.ts has only a type import, and the built client JavaScript does not hold the words of the MacBook title reader that I searched for; protected files unchanged; the reading holds no local path or e-mail
Not verified: how the 36 new models look in a browser (only the HTML tests ran, no look at 320, 390 or 1100 px)
Not verified: release months, fans and newest macOS have one source, Wikipedia; not compared with Apple's press releases or Apple's own macOS 27 list
Not verified: merge with the iPhone and Galaxy branches, which change the same test lines
Not verified: that the second reading was really blind; I see only its result
Issue: none (brief items) - 7 items: 7 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a | leaver-keeps-access → n/a (no off-path) | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → n/a | Assumptions About Real Input → n/a
Real input: n/a - no record stream, a fixed table
Tests: run (`npm test`: 268 unit pass, 35 rendered pass, 0 fail)

```qri-v1
[{"severity":"LOW","category":"observability","abstract":"Battery hours of six older Max models were measured on the Pro and the comment omits this","file":"lib/spec-lists/macbook-details.ts"},{"severity":"LOW","category":"observability","abstract":"File comment omits the mini-LED source and one weight difference between Apple and Wikipedia","file":"lib/spec-lists/macbook-details.ts"}]
```
