# T011 typescript re-review (round 2): MacBook matching and specs

Scope: `git diff origin/main...HEAD` and `600d577..HEAD` in the t011-macbook-matching worktree (lib/matching.ts, lib/specs.ts, two test files).
Merge readiness: no PR metadata was read, so CI and conflicts are not verified.

## Named hunts first

No hit from the six named hunts. The real input check gives no finding.

## Round 1 findings

1. Part title with a core count or laptop word: FIXED. All the reported titles are "near" again; an unknown word refuses the relaxation (lib/matching.ts:119).
2. Another laptop or a clone exact: FIXED. MSI, Chuwi, Teclast, Infinix, ThinkPad, "clone", "хуулбар", "style" titles are "near".
3. Part search gets a whole laptop: FIXED. isMacBookSearch (lib/matching.ts:111) refuses SSD, дэлгэц and GPU searches.
4. Intel titles with an "M2 SSD": FIXED for the reported titles, in matching and specs. A very unlikely rest is finding 2.
5. "New", "Шинэ", "Ноутбук Apple" prefixes lose RAM and storage: FIXED (lib/specs.ts:134).

## Findings (new)

### 1. MEDIUM: two guards of the new rule have no test that fails without them (lib/matching.ts:123-124, tests/unit/matching.test.mjs)

On a scratch copy, each of these changes left all 11 tests of matching.test.mjs passing:

- `sizes.size >= 2` changed to `sizes.size >= 0`
- `tokens[index + 1] !== "ssd"` changed to `true`

The part titles in the new test are refused by an unknown word first, and the "M2 SSD" titles also hold an unknown word ("a1466", "duo") or have only one size. A later edit can drop either guard unseen. Titles that would cover them, expected "near": "MacBook Air M1 8-core laptop", "MacBook Air 13 8GB 128GB M2 SSD notebook".

### 2. LOW: an Intel title that writes the drive as "SSD M2", or puts a size between "M2" and "SSD", is read as an M2 chip (lib/matching.ts:123)

- "MacBook Air 13 8GB SSD M2 128GB notebook": near -> exact
- "MacBook Air 13 8GB M2 128GB SSD notebook": near -> exact
- "MacBook Pro 16 8-core GPU 8GB 1TB SSD M2": near -> exact for "MacBook Pro", and specs now give RAM 8 GB, storage 1 TB (none before)

Plausibility: very low. It needs an Intel title with no year, no "intel" or i5, no model code, and "M2" used for the drive. Made-up titles. Not a reason for another round.

### 3. LOW: some real-looking MacBook titles stay "near" or without specs, as on origin/main (lib/matching.ts:107, lib/specs.ts:134)

- "MacBook Air M4 16GB 256GB 13.6 Liquid Retina ( Зөөврийн Компьютер )": "retina" and "liquid" are not on the list, so it stays "near". Plausibility: moderate, none in the samples.
- "MacBook Air M4 10-core CPU ( Зөөврийн Компьютер )": one or no memory size, stays "near". This is the intended rule.
- "Зөөврийн компьютер MacBook Air M2 8-core GPU 8GB 256GB": matching accepts it, but MACBOOK_TITLE does not, so RAM and storage stay empty.

All are the safe result (a miss, not a wrong value). Nothing to fix unless a real shop writes them.

## Items

1. done: lib/matching.ts:155-157; all MacBook Air titles in macbook.json are now exact for "MacBook Air" (finding 3 for titles outside the samples).
2. done: lib/matching.ts:10 unchanged, and "i5" is not on the allow-list.
3. done: any maker, copy or desktop word is unknown, so the title behaves as on origin/main.
4. done: lib/matching.ts:111; "RTX 4060" and "MacBook Air SSD" give no new exact.
5. done for realistic titles: lib/matching.ts:123, lib/specs.ts:222 (finding 2 for the unlikely rest).
6. done: lib/specs.ts:133-136 and 223-226; an Intel year or "intel" keeps RAM and storage empty.
7. done: 0 non-MacBook titles changed in 341 listings.

Extra changes no item asks for: none.

## Author's numbers

- 341 listings: confirmed (152 in the four list files, 189 in the cody file).
- "MacBook Air" on macbook.json exact 29 -> 37: confirmed.
- 13 titles with new RAM or storage: confirmed.
- 0 non-MacBook titles changed: confirmed.

Verdict: WARNING
Reviewed: .claude/worktrees/t011-macbook-matching @ fc2e0663f7e62b08451e586c42848820365a65ff

## Coverage
Checked: both diffs; lib/matching.ts whole, the memory-reading part of lib/specs.ts through the diff; callers of compareProductTitle and readSpecs (grep); old (origin/main) and new side by side on made-up titles and on all 341 sample listings; three mutations of lib/matching.ts on a scratch copy; npm run test:unit; npx tsc --noEmit (exit 0); npm run lint (exit 0).
Not verified: PR state, CI and merge conflicts; live shop searches, so how often a shop writes "Retina" or "SSD M2" is unknown; CPU time on Cloudflare Workers (the patterns are bounded per word, not timed); lib/facebook-collect.ts was not run (it only tests the match for null).
Issue: T011 - 7 items: 7 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean · unrecorded-failure-outcome → n/a · leaver-keeps-access → n/a · unverified-dependency-contract → n/a · pattern-scan-over-bytes → n/a · outside-service-rule → n/a
Real input: the price range of one "MacBook Air" search · added "MacBook Air M1 8-core logic board" at 950,000 · it stays "near", as on origin/main, so the range does not move
Tests: run (168 pass)

```qri-v1
[
{"severity":"MEDIUM","category":"test-eval","abstract":"No test fails when the size rule or drive guard is removed.","file":"tests/unit/matching.test.mjs"},
{"severity":"LOW","category":"matching-correctness","abstract":"Unlikely Intel titles writing the drive as M2 are read as M2 chips.","file":"lib/matching.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Some plausible MacBook titles still stay near or lack memory specs.","file":"lib/matching.ts"}
]
```
