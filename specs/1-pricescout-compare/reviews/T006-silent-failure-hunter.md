# T006 silent-failure review, round 1 (commit 93757e4, diff origin/main...HEAD)

No CRITICAL or HIGH. 2 MEDIUM, 5 LOW. With data the API really writes, the page shows the same facts as the API: 2,693 compares built from the real sample searches came through `readCompare` unchanged.

## MEDIUM

### [MEDIUM] 1. Write down why a compare is "not found" or "failed"
- Location: `app/compare/page.tsx:25` and `app/compare/page.tsx:26`; the server half is `lib/compare-request.ts:52` (`readSaved`, already merged)
- Issue: an answer of an unknown shape becomes "missing" with no trace, and `catch {` drops the reason. The server does not fill the gap: `readSaved` checks only kind, version and that `products` is a list, so a row with one broken product gives 200 and no log line. Run on a fake server: a proxy's HTML 404, `{"ok":true}` and one broken product all end as the same "missing" (by reading, no id does too); 429, 503, a timeout, HTML with 200 and a program error all end as the same "failed". 0 lines were written in the console in all cases.
- Impact: a future bug in saved rows tells every visitor "the link is incomplete or wrong", the server logs show a healthy 200, and nobody can learn why. A browser without `AbortSignal.timeout` (Safari before 16) is told to check the internet on every retry, which can never help. Today's writer cannot make such a row, so this is about the next change, not about current links.
- Fix: one `console.error` in the page for the two cases, with the id, the HTTP status and the error name, never the row's text. Better also in the GET route (outside T006): run `readCompare` on the row and log its id when it is null, because a visitor's console is not seen by anyone.

### [MEDIUM] 2. UNCONFIRMED - Give the server-rendered "loading" a way out when the script does not arrive
- Location: `app/compare/page.tsx:83`
- Issue: the HTML from the server is only the spinner. The 15 s timeout lives in the script, so it starts only after the script has loaded and run. When a script file fails or hangs on a weak network, nothing ever replaces the spinner. There is no `<noscript>`, no reload link, and I found no handling of a failed script file in vinext's browser entry (`grep preloadError|ChunkLoad` in `dist/server/app-browser*.js` and `dist/client/`: 0 hits).
- Impact: someone who opens a shared link on a weak phone network sees "opening the compare..." for ever, with no text that says to reload. From the moment the script runs, the page cannot hang: a silent server and a body that stops halfway both ended as "failed" at the timeout.
- Check: open `/compare?id=...` in a browser with the page's script file blocked.
- Fix: put a plain `<a href="">` "reload" line in the loading block that CSS shows after about 20 s (animation delay), plus the same text in `<noscript>`. It needs no script.

## LOW

### [LOW] 3. Keep the accessory warning when its flag cannot be read
- Location: `lib/compare-view.ts:67`
- Issue: `raw.maybeAccessory === true` turns a missing or broken flag into "no warning". Every other broken field becomes "no information"; this one becomes the safe-looking answer. Run with undefined, null, "true" and 1: all give false. `tests/unit/compare-view.test.mjs:44` fixes this behaviour.
- Impact: the price of a cover would be shown as the price of the device. Today's writer always saves a boolean, so only a damaged or later row does this.
- Fix: `raw.maybeAccessory !== false`, and change the test line.

### [LOW] 4. Show that a part of a list was dropped
- Location: `lib/compare-view.ts:64`, `:37`, `:66`
- Issue: three drops leave no sign, where the rule says "no information". (a) A broken offer disappears while the price range still counts it: range 10 - 30 with one shop at 30 left. (b) A `differs` spec that loses a value stays `differs` with one value under "shops state it differently", and `isDifferent` then marks the row "Ялгаатай" against a product that has the lost value. (c) A broken used price on the only product that has one removes the whole row, and a used price with no date shows no date text, while the price cell has one for that case.
- Impact: a wrong "differs" mark or a low price with no shop behind it. Only with damaged rows; 0 of 2,693 real compares.
- Fix: for (b) return null when any value is dropped, because then nothing sure is known. For (a) a line "some offers could not be read" when the count differs. (c) can stay.

### [LOW] 5. UNCONFIRMED - Do not let a stuck share sheet make the button dead
- Location: `app/compare/page.tsx:43`
- Issue: `InvalidStateError` is ignored on the idea that the first sheet is still open. If a browser never settles the first `navigator.share` promise, every later tap gives this error and nothing happens: no sheet, no copy, no message. Also, the Web Share standard uses `AbortError` both for "closed by the person" and for "no share target", so the second case is silent too.
- Impact: a share button that does nothing until the page is reloaded.
- Check: on an iPhone and an Android phone, open the sheet, leave it by switching apps, come back and tap again.
- Fix: on `InvalidStateError` go on to the copy, as for every other failure. `AbortError` can stay ignored.

### [LOW] 6. Show the address when the copy fails
- Location: `app/compare/page.tsx:56`
- Issue: the last fallback says "copy the browser's address". The site is installable with `"display": "standalone"` (`public/manifest.webmanifest:8`), where there is no address bar.
- Impact: in the installed app the message asks for something that cannot be done. It needs both share and copy to fail, so it is rare.
- Fix: put the link itself as selectable text in the message.

### [LOW] 7. Do not call a check "just now" when the phone's clock is behind
- Location: `app/components/compare-table.tsx:32`
- Issue: a check time in the future of the phone's clock is also "less than an hour", and `relativeTime` cuts a negative time to 0. Run: checked 5 h ago on a phone whose clock is 6 h behind gives "дөнгөж сая".
- Impact: an old price looks fresh on a phone with a wrong clock. The absolute time is right there and does not depend on the clock.
- Fix: use `relativeTime` only when the age is between 0 and one hour, else `ulaanbaatarTime`.

## Checked and found clean
- Retry against an older answer: the button is there only after the first load has ended, and the effect's `current` flag drops an answer from an earlier attempt. Each attempt gets a new timeout.
- "Sold out" is not lost: a broken price gives "no information", each offer keeps its own stock text, and an unknown stock value becomes "stock unknown".
- One broken product gives null for the whole compare, never a smaller compare.
- `isDifferent` on all spec values from the real samples: no wrong mark found in the pairs I read. A RAM or storage range is never marked, which is a miss on the safe side.
- `void loadCompare()`: nothing outside its `try` can realistically throw, so there is no lost rejection.
- Opening `/compare?id=...` from another page by a client-side link (T007): vinext writes the new address in a layout effect, before the page's `useEffect` reads it. Read in the vinext source, not run.
- `httpsUrl`'s catch gives a shop without a link, as the spec says. The service worker caches nothing.
- pipefail: no shell scripts in the diff.

## Coverage
Checked: `app/compare/page.tsx`, `app/components/compare-table.tsx`, `lib/compare-view.ts`, `app/api/compare/route.ts`, `lib/compare-request.ts`, `lib/compare.ts` in full; the test diff; `types.ts`, `top-bar.tsx`, `layout.tsx`, `public/sw.js`; parts of `app/page.tsx`, `lib/specs.ts` and vinext's browser entry. Ran in the scratchpad `t006-sfh/`: `damage.mjs` (broken fields), `real.mjs` (2,693 compares from 4 sample searches), `page.mjs` (the real `loadCompare` against a local fake server, 8 kinds of answer, timeout cut to 300 ms). `tsc --noEmit`: no errors.
Not verified: anything in a real browser or on a phone (share sheet, copy, retry button, a blocked script file, sticky names); the order of address and effect on a client-side link from T007; a second `/compare?id=` opened by a client-side link while the compare page is already open (the effect would not run again; no such link exists today); real D1 failures and the live site; `npm test`, the build and lint (the other reviewer); deletion or expiry of saved compares (no such path in the files I read).
Tests: run (211 pass, `npm run test:unit`)

Verdict: WARNING
Reviewed: .claude/worktrees/t006-compare-page @ 93757e476b3acc2a7eb8eda9197deaa9e2714604

```qri-v1
[
{"severity":"MEDIUM","category":"observability","abstract":"Compare page drops the reason for not found and failed states without any log","file":"app/compare/page.tsx"},
{"severity":"MEDIUM","category":"error-handling","abstract":"Server-rendered loading state has no way out when the script does not arrive","file":"app/compare/page.tsx"},
{"severity":"LOW","category":"validation","abstract":"Unreadable accessory flag removes the warning instead of keeping it","file":"lib/compare-view.ts"},
{"severity":"LOW","category":"data-integrity","abstract":"Dropped offers and differing values leave no sign and can cause a wrong mark","file":"lib/compare-view.ts"},
{"severity":"LOW","category":"error-handling","abstract":"Ignored share error can leave the share button doing nothing","file":"app/compare/page.tsx"},
{"severity":"LOW","category":"ui-correctness","abstract":"Copy failure message asks for an address bar the installed app lacks","file":"app/compare/page.tsx"},
{"severity":"LOW","category":"ui-correctness","abstract":"Old check time reads as just now when the phone clock is behind","file":"app/components/compare-table.tsx"}
]
```
