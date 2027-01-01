# T004 silent-failure review (commit cef6c89)

Scope: places where the compare result goes wrong and nobody can see it. No CRITICAL or HIGH.

## MEDIUM

### [MEDIUM] Mark a ticked listing that the code itself suspects is a part or accessory
- Location: `lib/compare.ts:217` (also `:144-145`, `:259-267`)
- Issue: when the ticked listing is a cheap outlier, `sameProduct` returns it alone with `model: null`. The suspicion is then thrown away: `CompareProduct` has no field for it, and `readListing` also drops the report's `note` that said why it was "near".
- Reproduced: a report with three MacBook Air M2 laptops (2.59M to 4.2M) and one `Macbook Air 13.6" M2(2022)` at 255,920. Ticking the last one gives `price: {state: "range", low: 255920, high: 255920}`, `screen: stated 13.6"`, `chip: stated M2`, `modelId: null`, and nothing else.
- Impact: the compare page (and whoever opens the shared link) shows a screen film as a MacBook M2 for 255,920, beside real devices. The page cannot warn, because the result does not carry the fact.
- Fix: add a flag to the product (for example `suspect: true`) on this path and on an accessory verdict other than "no", and have T006 show a warning next to the price. Do it before T005 saves this shape in links.

## LOW

### [LOW] The shop list silently omits cheap same-name listings
- Location: `lib/compare.ts:215-220`
- Issue: `outliers()` removes a listing from `members`, so it leaves `offers` too, not only the price range. With the tripled sample this starts at two listings. The report screen keeps such a listing visible under "near" with a reason; the compare result gives no trace of it.
- Impact: a genuine low price under 500,000 and under 40% of the median (a used or old device) disappears from the shop list. I did not see this on real data.
- Fix: none needed if this is intended. Otherwise keep it out of the range but return it as a marked offer.

### [LOW] Pre-existing, outside this diff: one product address with a stray "%" drops a whole store, with no log
- Location: `lib/sources/index.ts:42` and `:74-76`, `lib/accessories.ts:67`
- Issue: `toListings` passes the raw url to `accessoryVerdictFor`, which calls `decodeURIComponent`. I ran it with `https://shop.example/100%-new`: it throws `URIError`. `attempt` catches it and records the store as "blocked" without logging.
- Impact: every listing of that store is missing from the report, so the compare range and shop list are built without it. The new `readableUrl` guard protects only the compare side, not the scan that creates the reports. I did not check whether any real shop produces such an address.
- Fix: do the safe decode inside `judge` (one place for both callers) and log the caught error in `attempt`.

## Checked and found clean
- `savedSpecs`: the forms it accepts cover what `readSpecs` writes (screen, GB/TB sizes, chip names).
- The `old` report test: a report is written by one scan, and re-reading is off only when at least one listing carries specs. No wrong value found.
- `sold_out`: only when every member is out of stock (outlier removal cannot empty the list).
- `checkedAt` null and `readableUrl` "" are reachable only with data that `summarize` and the scan do not produce today.
- Nothing-throws claim: no throwing path found in `compareProducts` for any report shape. Picks are trusted by type; T005 must validate them before the call (a null pick would throw).

## For T005
- `report_missing` is returned both for "no row" and for a stored value that is not an object. If the caller turns a failed `JSON.parse` into null, a damaged row reads as "not found". Log the parse failure there with the report id.

## Coverage
Checked: `lib/compare.ts`, `lib/used-prices/ipad.ts`, `tests/unit/compare.test.mjs` (whole diff); `lib/report.ts`, `lib/accessories.ts`, `lib/matching.ts`, `lib/specs.ts` (readers), `lib/spec-lists/index.ts`, `types.ts`, `phone-title.ts`, `lib/sources/index.ts`, `types.ts`, `shared.ts`, `app/api/scan/route.ts`, spec.md. Probe scripts in the scratchpad `t004-sfh/` (suspected accessory, stray "%", CPU time). pipefail: no shell scripts in the diff.
CPU, on this Mac in Node, not in a Worker: 4 reports of 120 listings each took about 18 ms (with saved specs) and 37 ms (old reports), one cold process each. The free Workers limit is about 10 ms, so T005 should measure this in the real runtime; it would fail loudly, so it is not listed as a finding.
Not verified: CPU time in workerd and with typical report sizes; any real saved report from D1; whether a live shop gives a product address with a stray "%"; the used prices against the poster; the spec lists' values. Outside my lane, not judged: the spec asks for `accessoryVerdictFor(query, ...)` and the code calls `accessoryVerdict` without the query (`lib/compare.ts:144`).
Tests: run (24 pass, tests/unit/compare.test.mjs only; the other test files and the build were not run)

```qri-v1
[
{"severity":"MEDIUM","category":"ui-correctness","abstract":"A ticked listing suspected to be an accessory is returned as a normal product with no warning flag","file":"lib/compare.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"Cheap same name listings vanish from the compared shop list without any trace","file":"lib/compare.ts"},
{"severity":"LOW","category":"error-handling","abstract":"Existing scan code drops a whole store without logging when one product address is malformed","file":"lib/sources/index.ts"}
]
```
