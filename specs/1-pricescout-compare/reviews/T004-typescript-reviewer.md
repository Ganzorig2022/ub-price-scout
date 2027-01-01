# T004 Compare logic - typescript re-review (64dcf13)

Scope: `git diff origin/main...HEAD` and `git diff 1c72ce9..HEAD` in `.claude/worktrees/t004-compare-logic`. No CRITICAL, HIGH or MEDIUM. Named hunts: clean or n/a.

## Round 1 MEDIUMs

| Finding | State |
|---|---|
| typescript 1: same listing from two searches with a changed price | Fixed (`lib/compare.ts:307-313`, test) |
| typescript 2: cheap real used device loses model, specs, used price | Fixed for the report rule (`lib/compare.ts:160-161`, test). A narrow rest is finding 3 |
| silent-failure 1: suspected accessory not marked | Fixed (`maybeAccessory`, `lib/compare.ts:301`, test). Showing it is T006 work |

## Findings

### 1. LOW - the product name depends on which listing of one group was ticked
`lib/compare.ts:280-285` (`modelName` reads only `ticked.specs.ram`).
When every stated RAM agrees, silent listings join the group. Ticking a stated one gives "... 8 GB / 256 GB", ticking a silent one gives "... 256 GB", with the same offers and specs.
Seen on the real sample `outputs/spec-samples/macbook.json`: both the MacBook Air M1 256 GB group and the 512 GB group do this.
Fix: take the RAM for the name from the members (the one stated value), not from the ticked listing.

### 2. LOW - across two searches one listing can show in two columns
`lib/compare.ts:334` against `:337`.
The same-product check reads both reports, but each column is built from its own report only.
Reproduced: report 1 has a silent listing S and an 8 GB listing A. Report 2 has A again and a 16 GB listing B. Tick S (report 1) and A (report 2): no error, column 1 offers S and A ("256 GB"), column 2 offers A ("8 GB / 256 GB").
Needs two searches, a MacBook-like model sold with several RAM sizes, and a title or shop data with no RAM. Each column follows the written rule for its own report.

### 3. LOW - the used-price exemption does not reach the rule for one name
`lib/compare.ts:241-243` (`outliers(named)`) has no `usedPrice` exemption, unlike `:161`.
Reproduced: "iPad 8th gen 32GB" at 490,000 (its recorded used price) with two listings of the same model at 1,300,000 and 1,400,000 gives `modelId: null`, `used: null`, `maybeAccessory: true`. With one dearer listing it keeps the model.
Plausibility is low: only a used price under 500,000 can be hit (iPad 8), and it needs the same model listed at about 1,230,000 or more.

## Looked at, no finding
- `isSameListing` (`:307-313`) compares storage only, so two listings that share one address and title and state 8 GB and 16 GB, picked from two searches, give `same_product`. It needs a shop without product pages that shows both under the same final address in two searches. The usual fallback address is the search address, which differs by query. Not counted as a finding.
- Samples (laptop 35, macbook 38, phone 39, tablet 40 listings): every ordered pair gives the same answer in both orders, and `same_product` matches group membership in all of them. No two different groups share a name.
- SIM regex: bounded, titles cut at 180. "no cellular", "non-cellular", "without LTE", "SIM карт ... байхгүй" make `saysCellular` true, but `matchModel` gives no model for those titles, so no product is split by it.
- RAM split: `freeRam` covers only models with several sizes for the storage. One-size models and `ramByStorage` rules are not split. Galaxy models with no rule (S24, S21 FE) are split, which is what the rule says.

## Checks
- `npm run test:unit`: 200 pass, 0 fail. `npx tsc --noEmit`: exit 0. `npm run lint`: clean. Worktree unchanged.

Verdict: WARNING - 3 LOW
Reviewed: .claude/worktrees/t004-compare-logic @ 64dcf1326a89d16d4283688b8ce48eda8c703e6c

## Coverage
Checked: lib/compare.ts in full; diff 1c72ce9..HEAD (compare.ts, compare.test.mjs); lib/spec-lists/index.ts, types.ts, macbook.ts model table, RAM ranges of ipad, iphone and galaxy-s lists; lib/accessories.ts verdict entry; url building in lib/sources; both round 1 reports; spec.md section T004; four listing samples; own scripts in <scratchpad>/t004-review2/; test:unit, tsc, lint.
Not verified: CPU time on a real Worker (not measured again in this round)
Not verified: no real saved report from D1; reports were built from the samples with summarize()
Not verified: no caller yet (T005), so pick validation and report loading were not reviewed
Not verified: used prices against the poster (unchanged since round 1)
Not verified: no PR, so CI and merge state were not checked; npm run build not run
Issue: spec 1 T004 - 14 items: 14 done, 0 partly, 0 missing, 0 cannot tell · out of scope: 0
Hunts: discarded-result-field → clean | unrecorded-failure-outcome → n/a (pure, no rows) | leaver-keeps-access → n/a (no off-path) | unverified-dependency-contract → n/a | pattern-scan-over-bytes → n/a | outside-service-rule → n/a (no outside call)
Real input: a product's RAM and range · a listing silent about RAM beside stated ones, and one 16 GB listing added by a second search · the silent one stays alone when RAM differs; across two searches one listing can show twice (finding 2)
Tests: run (200 pass)

```qri-v1
[
{"severity":"LOW","category":"ui-correctness","abstract":"The product name changes with which listing of one group was ticked.","file":"lib/compare.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Across two searches one listing can appear in two compare columns.","file":"lib/compare.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"The rule for one name can still strip a cheap used iPad of its model.","file":"lib/compare.ts"}
]
```
