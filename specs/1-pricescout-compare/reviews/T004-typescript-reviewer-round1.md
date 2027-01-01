# T004 Compare logic - typescript review (cef6c89)

Scope: `git diff origin/main...HEAD` in `.claude/worktrees/t004-compare-logic` (lib/compare.ts, lib/used-prices/ipad.ts, tests/unit/compare.test.mjs). No PR, so merge readiness and CI were not checked. Named hunts: all clean or n/a. No CRITICAL or HIGH.

## Findings

### 1. MEDIUM - the same listing from two searches is not seen as `same_product` when its price changed and the group is "unsure"
`lib/compare.ts:273` and `:294` (also `:219`).
`isSameListing` needs an equal price. Across two reports the other test is `sameProduct`, which returns the ticked listing alone when the saved model has no storage, and uses `[ticked]` when `name` is null (an unread pair such as "Redmi 12/256GB").
Reproduced: same seller, url and title, 2,800,000 in report r1 and 2,750,000 in r2. "iPad Air M4 11 inch", "MacBook Air 13 M2" and "Redmi 12/256GB" give two columns of one listing. "Xiaomi Redmi Note 13" and "iPad Air M4 11 inch 128GB" are caught.
This is reachable through T007 "add by name", which is a second search.
Fix: for picks from two different reports, treat equal seller + url + title as the same listing when that url is a product page (not the source's `searchUrl`, where one address can hold two listings).

### 2. MEDIUM - a real used device under 500,000 loses its saved model, specs and used price
`lib/compare.ts:138` and `:144` (`demoted`).
A listing below 40% of the whole report's median and below 500,000 is not shown to `matchModel`. A report of one search mixes many models, so a real old device falls under that.
Reproduced: "iPad 8th gen 32GB" at 490,000 alone gives `ipad-8`, used 490,000, list specs. The same listing in an "iPad" report with three iPads at 2-4 million gives `modelId: null`, `used: null`, all four specs `missing`. 490,000 is the used price this diff itself records for the iPad 8 (`lib/used-prices/ipad.ts`).
The range is still right (the listing is shown alone), and the report screen also moves it to "near", so this is the safe side of the trade. The loss is the identification.
Possible fix: do not demote for identification when the price is at or above the model's used `low`.

### 3. LOW - with exactly 2 listings of one name, an accessory priced above a quarter of the device becomes `low`
`lib/compare.ts:122-126`.
Tripling keeps the median unchanged, so it only removes the minimum of 3 samples. With 2 listings the median is their mean, so the cheap one is dropped only below 1/4 of the other (and under 500,000).
Measured, "iPad 9th gen 64GB", device 650,000: other listing at 150,000 is dropped; at 200,000 it gives `range 200,000 - 650,000`. With 3 listings (200,000 / 650,000 / 700,000) it is dropped. Two films at 200,000 plus one device at 650,000 also give low 200,000 (the median is a film).
The saved report's own rule shows the same low in these cases, so this is "same rule as the report". It needs an accessory titled with only the device name, a non-accessory address and a high price. The sample film (255,920) against a 2.3M laptop is dropped.

## Looked at, no finding
- Used prices: all 26 rows agree with `ipad-reading-b.json` key `used` (read by eye, both sizes of a generation); left-out rows are the "not checked", "no ad found", "no price" and new-only ones. Ids are in `lib/spec-lists/ipad.ts` (test). No links, sellers or phone numbers.
- Reading order `sources`, `exact`, `near`: a listing with `match` exact in `sources` and near in `near` gives one offer and the right model. `match` only feeds `demoted`.
- False merges: 13 near-identical pairs (watch 42/46mm, TV 55/65, AirPods Pro / Pro 2, swapped model and RAM numbers, Xperia 1 1TB / Xperia 1TB, LTE suffix) all stayed apart. Real samples: no wrong merge beyond the two the user already has.
- Accessory picks (дэлгэц, цүнх, Magic Keyboard for, гэр, дэлгэц хамгаалагч, шил): `modelId` null, not merged with the device.
- Broken stored data: 100,000 non-listings, `__proto__` title, chip "(": no throw. 1,000 listings and 4 picks: 29 ms.
- `accessoryVerdict` is used where the spec text names `accessoryVerdictFor(query, ...)`. The code is stricter (the query form only switches rules off), so it was counted as done.
- Cost: no change to name. Warm calls are 1-3 ms, so `sameProduct` running again per pair is not measurable. The first call is warm-up: `matchModel` alone costs 15-30 ms cold for 2 titles as for 40, `readSpecs` 12-15 ms. I tried reading `model`/`name` lazily plus a storage pre-filter in a scratch copy: no gain (first call 16.6 vs 16.9 ms tablet, 15.2 vs 12.8 phone, 15 runs each, noisy).
  Measured first call (median of 15, CPU): new reports 6-18 ms, reports with no specs 13-28 ms.

## Checks
- `npm run test:unit`: 184 pass, 0 fail. `npx tsc --noEmit`: exit 0. `npm run lint`: clean. Worktree unchanged.

Verdict: WARNING - 2 MEDIUM, 1 LOW
Reviewed: .claude/worktrees/t004-compare-logic @ cef6c896e8cb1365df73b873d174864a1f4315ca

## Coverage
Checked: lib/compare.ts, lib/used-prices/ipad.ts, tests/unit/compare.test.mjs in full; lib/report.ts, lib/accessories.ts, lib/matching.ts, lib/sources/index.ts and types.ts, lib/spec-lists/index.ts, ipad.ts, phone-title.ts, the reading part of lib/specs.ts; spec.md, ipad-reading-b.json, progress.md; the four listing samples in outputs/spec-samples; own scripts in <scratchpad>/t004-review/; test:unit, tsc, lint.
Not verified: CPU time on a real Worker (cold first call measured 13-28 ms on this Mac for reports with no specs, above the 10 ms budget)
Not verified: no real saved report from D1; reports were built from the samples with summarize()
Not verified: no caller yet (T005), so pick validation and report loading were not reviewed
Not verified: used prices against the poster picture itself, only against the second reading
Not verified: no PR, so CI and merge state were not checked; npm run build not run
Issue: spec 1 T004 - 12 items: 12 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
(1 pure functions, 2 pick shape, 3 grouping, 4 same pick error [edge: finding 1], 5 same search, 6 price range and sold out, 7 spec states + modelId + used, 8 used prices, 9 old reports, 10 T002 forms and chips, 11 T003 screen/chips/ramByStorage, 12 accessory check before the list)
Hunts: discarded-result-field → clean (splitListings `near` dropped on purpose) | unrecorded-failure-outcome → n/a (pure, no rows) | leaver-keeps-access → n/a (no off-path) | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → n/a (no outside call)
Real input: a product's `low` · one film titled with only the device name at 200,000 next to a 650,000 device · low becomes 200,000 (finding 3, LOW: same as the report screen)
Tests: run (184 pass)

```qri-v1
[
{"severity":"MEDIUM","category":"matching-correctness","abstract":"One listing picked from two searches with a changed price is not reported as the same product.","file":"lib/compare.ts"},
{"severity":"MEDIUM","category":"matching-correctness","abstract":"A real used device under the outlier cap loses its saved model, specs and used price.","file":"lib/compare.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"With two listings an accessory above a quarter of the device price becomes the low end.","file":"lib/compare.ts"}
]
```
