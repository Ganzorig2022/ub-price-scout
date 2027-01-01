# T004 silent-failure re-review (commit 64dcf13)

Round 1 finding 1 (MEDIUM, unmarked suspected accessory): fixed for its case. `maybeAccessory` is true for the in-stock 255,920 screen film beside dear laptops, and false for the laptops. One narrow remainder is LOW 1. Round 1 findings 2 and 3 are not repeated. No CRITICAL, HIGH or MEDIUM.

## LOW

### [LOW] Mark a sold-out or "near" cheap listing that has no peers of its own name
- Location: `lib/compare.ts:129` (`demoted`), `:238-240`, `:299`
- Issue: the report-wide price check looks only at listings that are `exact` and not `out_of_stock`. The per-name check needs other listings of the same name. A cheap listing outside the first check and alone in the second keeps its saved model and gets `maybeAccessory: false`.
- Reproduced: a sold-out `Macbook Air 13.6" M2(2022)` at 255,920 beside three M4 laptops gives `name: "MacBook Air 13-inch (M2)"`, `price: {state: "sold_out", lastPrice: 255920}`, `maybeAccessory: false`, with the list's RAM range. The same listing in stock is marked.
- Impact: the compare page shows a screen film as a sold-out MacBook Air M2, with the saved specs and no warning. It needs a report with no other M2 listing.
- Fix: in `demoted`, judge a sold-out or near listing against the same sample too (it must not enter the sample, only be tested against it).

### [LOW] One impossible RAM text removes every silent listing from the other products
- Location: `lib/compare.ts:247-249`
- Issue: any two different stated RAM values make the peers "several products", also a value the model is not sold with. Every listing that states no RAM is then merged with none, and the result carries no count or note of what was left out.
- Reproduced: MacBook Air M4 256GB (sold with 16 to 32 GB). A says 16 GB, B and C say nothing, D says 8 GB. A's product holds only A, so C (3,400,000, the cheapest) is gone from its range and shop list. Without D it holds A, B and C.
- Impact: one shop's typo narrows the price range of another product and hides cheaper shops, with no sign for the reader. The spec decides that silent listings are not merged when peers have different RAM; it does not say that a size the model never had counts. I did not see this on real data.
- Fix: ignore a stated RAM outside `model.ram.min`..`model.ram.max` when deciding whether the peers differ.

## Checked and found clean
- Used-price exception (`:158-159`): it only matters below 500,000, and only `ipad-8` has a used low below that (490,000). The window is 490,000 to 499,999. No practical effect.
- Cellular words: every word I tried for which `saysCellular` is false also makes `matchModel` return null, so such a listing does not join the Wi-Fi saved-model group. This includes `симтэй` ("with SIM"), which the test expects to be false: no effect today, but it would merge wrongly if the iPad list learned that word.
- `same_product` across two reports: tried by reading, no missed duplicate found from RAM or Cellular.
- Throwing paths on broken stored JSON: none found in `compareProducts`.
- Error codes: `report_missing` was noted for T005 in round 1. `listing_missing` also covers a skipped broken listing, which the spec decides.

## Coverage
Checked: `lib/compare.ts` (whole file), the diff `1c72ce9..HEAD` (test part; code read in the file), `lib/accessories.ts`, `lib/report.ts`, `lib/specs.ts`, `lib/spec-lists/index.ts`, `types.ts`, parts of `ipad.ts`, `macbook.ts` and `lib/used-prices/ipad.ts`, `app/api/scan/route.ts` (save and read lines), spec.md T004 to T011. Probe scripts in the scratchpad `t004-sfh2/`. iPad titles with SIM or Cellular words in `outputs/spec-samples/`. pipefail: no shell scripts in the diff.
Not verified: any real saved report from D1; how often a live shop states a RAM size that the model does not have; CPU time in workerd; the `next build` and lint; the used prices against the poster; the spec lists' values.
Tests: run (149 pass, tests/unit/*.test.mjs)

```qri-v1
[
{"severity":"LOW","category":"ui-correctness","abstract":"A sold out cheap accessory without same name peers receives no accessory warning","file":"lib/compare.ts"},
{"severity":"LOW","category":"matching-correctness","abstract":"One impossible RAM value excludes all silent listings from other compared products","file":"lib/compare.ts"}
]
```
