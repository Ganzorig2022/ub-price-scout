# T011 typescript review: MacBook matching and specs

Scope: `git diff origin/main...HEAD` in the t011-macbook-matching worktree (lib/matching.ts, lib/specs.ts, two test files).
Merge readiness: no PR metadata was read, so CI and conflicts are not verified.
Probes: old (origin/main) and new files run side by side from the session scratchpad.

## Named hunts first

No hit from the six named hunts. The real input check gives finding 1.

## Findings

### 1. HIGH: a part title with a core count or a trailing laptop word is now exact (lib/matching.ts:123, used at lib/matching.ts:154)

The two things that kept these titles "near" (the word "core", the shop's laptop word) are now removed for any title that starts "MacBook Air/Pro" and names an M chip. Nothing checks that the title is a computer and not a part. For the search "MacBook Air", old -> new:

- "MacBook Air M1 8-core logic board": near -> exact
- "Apple MacBook Air M1 8-core эх хавтан": near -> exact
- "MacBook Air M1 8-core дэлгэц" / "зай" / "гар" / "батарей" / "battery" / "display" / "keyboard": near -> exact
- "MacBook Air M1 battery for laptop", "MacBook Air M1 гар laptop", "MacBook Air M1 зай зөөврийн компьютер", "MacBook Air M1 дэлгэц ( Зөөврийн Компьютер )": near -> exact

lib/accessories.ts does not stop them: verdict "no" for all of the above. It does stop цэнэглэгч (verdict "yes", dropped before matching).

Effect: splitListings drops a cheap outlier only when it is under 500,000 and there are 3 or more candidates. With four real prices, a 950,000 or 1,600,000 part stays in `exact` and becomes `low`. A 250,000 part stays too when there are fewer than 3 candidates.

Old, not new: the same part titles without a core count or laptop word ("MacBook Air M1 logic board", "... дэлгэц") were already exact on origin/main. The diff widens that hole to the titles above. The samples hold no such part title; these are made-up titles.

Possible direction: relax only when the title also states a memory size (all 8 newly exact real titles do), and refuse on part words.

### 2. HIGH: issue item 3 not done: another laptop can be exact (lib/matching.ts:110-119)

"Names no other maker" rests on MANUFACTURER_TOKEN, which has no MSI, Chuwi, Teclast, Infinix or ThinkPad, and no word for a copy. The prefix test only guards the words before "MacBook". Search "MacBook Air", near -> exact:

- "MacBook Air M1 Chuwi 8-core laptop"
- "MacBook Air M1 MSI 8-core laptop"
- "MacBook Air M1 style Teclast 12-core notebook"
- "MacBook Air design Infinix M4 laptop"
- "MacBook Air M3 ThinkPad 8-core"
- "MacBook Air M1 clone laptop", "MacBook Air M4 хуулбар laptop", "MacBook Air M1 style notebook"

The test at tests/unit/matching.test.mjs covers "Chuwi ... MacBook Air M1 style" only with the other name first. Made-up titles; none seen in the samples. Desktop words (desktop, суурин) still give near.

### 3. HIGH: issue item 4 not done: a part search that names MacBook now gets a whole laptop as exact (lib/matching.ts:154)

`macbookWanted` is only `wantedSet.has("macbook")`, so a search for a part of a MacBook also switches the laptop words off. Old -> new:

- "MacBook Air SSD" vs "Apple MacBook Air 13.6 M4 16GB 256GB SSD ( Зөөврийн Компьютер )": near -> exact
- "MacBook Air дэлгэц" vs "Apple MacBook Air M2 13.6 Retina дэлгэц, 8-core CPU": near -> exact
- "MacBook Air M1 GPU" vs "Apple MacBook Air M1 8-core GPU notebook": near -> exact

"RTX 4060" and "Apple M4" searches are unchanged (near).

### 4. HIGH: issue item 5 not done: some Intel MacBook titles behave differently (lib/matching.ts:114-117, lib/specs.ts:221)

An "M2 SSD" (a drive slot) counts as an M2 chip when the title has no "intel", year or i5. Matching, search "MacBook Air", near -> exact:

- "MacBook Air A1466 8GB 128GB M2 SSD ( Зөөврийн Компьютер )"
- "Apple MacBook Air 13 8GB M2 SSD notebook"
- "MacBook Air 13 Core 2 Duo M2 SSD" (the "13 Core" is removed as a core count)

Specs: "MacBook Pro 16 2019 8-core GPU 8GB 1TB M2" gave no RAM and storage before and now gives RAM 8 GB, storage 1 TB. On that machine 8 GB next to "GPU" can be the card's memory, so this can be a wrong value. `ownGpu` does not look at the year or INTEL_MACBOOK; the test only has the "M2 SSD" spelling, which appleChips skips. All are made-up and unlikely titles.

### 5. HIGH: issue item 6 not done: a MacBook title that does not start with "MacBook" or "Apple MacBook" still loses RAM and storage (lib/specs.ts:134)

MACBOOK_TITLE is `^(?:apple\s)?macbook\s`. "New MacBook Air M1 8-core GPU 8GB 256GB", "Шинэ MacBook Air M2 8-core GPU 8GB 256GB" and "Ноутбук Apple MacBook Air M2 8-core GPU 8GB 256GB" give only the chip. lib/matching.ts accepts the same prefixes (its test uses "New MacBook Air M1 8 core CPU"), so the two files disagree on what a MacBook title is. The result is a missing value, not a wrong one, and no sample title starts this way.

Outside the item's wording, also still without RAM and storage: "8-core integrated GPU", "GPU 8-core", "8-core graphics".

## Items

1. done: lib/matching.ts:111-112 and 122-124; all MacBook Air titles in macbook.json that were near are now exact.
2. done: lib/matching.ts:12 unchanged, "i5" stays after the removal.
3. partly: finding 2.
4. partly: finding 3 ("RTX 4060" itself holds).
5. partly: finding 4.
6. partly: finding 5. The 13 real titles with GPU cores now read correct RAM and storage.
7. done: both changes need a MacBook title; 341 sample listings show no change for a non-MacBook title.

Extra changes no item asks for: none.

## Author's claims

- 341 real listings: confirmed (341 counted).
- 0 non-MacBook titles changed: confirmed on those, for 7 queries and readSpecs.
- "MacBook Air" exact 29 -> 37 on macbook.json: confirmed (38 listings).
- A part title with a core count may now be exact: confirmed, see finding 1. Trailing laptop words do the same.

Verdict: BLOCK
Reviewed: .claude/worktrees/t011-macbook-matching @ 600d57752dc02f45c168250ab180a6dc11e42b00

## Coverage
Checked: the diff; lib/matching.ts, lib/accessories.ts, lib/specs.ts, splitListings in lib/report.ts, toListings in lib/sources/index.ts; old and new side by side on made-up titles and on outputs/spec-samples/*.json; npm run test:unit; npx tsc --noEmit (exit 0); npm run lint (no errors printed).
Not verified: PR state, CI and merge conflicts; live shop searches, so how often a part or clone title really appears is unknown; CPU time on Cloudflare Workers (new patterns are bounded, not timed); lib/facebook-collect.ts behaviour with the new match result.
Issue: T011 - 7 items: 3 done, 4 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean · unrecorded-failure-outcome → n/a · leaver-keeps-access → n/a · unverified-dependency-contract → n/a · pattern-scan-over-bytes → n/a · outside-service-rule → n/a
Real input: the price range of one "MacBook Air" search · added "MacBook Air M1 8-core logic board" at 950,000 to four real prices · `low` drops from 2,299,900 to 950,000 (finding 1)
Tests: run (165 pass)

```qri-v1
[
{"severity":"HIGH","category":"matching-correctness","abstract":"MacBook part titles with a core count or laptop word are now exact matches.","file":"lib/matching.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"Other laptops and clones that name MacBook first can now match exactly.","file":"lib/matching.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"A MacBook part search now treats a whole laptop as an exact match.","file":"lib/matching.ts"},
{"severity":"HIGH","category":"matching-correctness","abstract":"Intel MacBook titles mentioning an M2 drive now change match and specs.","file":"lib/matching.ts"},
{"severity":"HIGH","category":"data-integrity","abstract":"MacBook titles with a leading word still lose RAM and storage values.","file":"lib/specs.ts"}
]
```
