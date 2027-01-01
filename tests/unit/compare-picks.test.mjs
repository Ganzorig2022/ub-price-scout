import assert from "node:assert/strict";
import test from "node:test";
import { MAX_PICKS, NO_ANSWER, NO_SEARCH, SERVICE_FAILED, compareBody, createPickStore, errorText, nothingFoundLines, pickKey, pickNote, readCompareAnswer, readFound, readPicks, removePick, searchStep, stillWrong, toPick, togglePick } from "../../lib/compare-picks.ts";

const [A, B] = ["aaaaaaaaaaaa", "bbbbbbbbbbbb"];
const listing = (price, extra = {}) => ({ seller: "Shop", title: `iPad ${price}`, price, url: `https://shop.example/${price}`, ...extra });
const pick = (price, reportId = A, extra) => toPick(reportId, listing(price, extra));
const four = [1, 2, 3, 4].map((price) => pick(price));

/** sessionStorage as the page sees it. */
const storage = (text = null) => ({ text, getItem() { return this.text; }, setItem(_, value) { this.text = value; } });
const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };

test("a listing becomes a pick only when the API can find it again", () => {
  assert.deepEqual(pick(5), { reportId: A, url: "https://shop.example/5", price: 5, title: "iPad 5", seller: "Shop" });
  for (const bad of [toPick("", listing(5)), toPick("not-an-id", listing(5)), pick(0), pick(NaN), pick(5, A, { url: "" }), pick(5, A, { url: `https://shop.example/${"x".repeat(2_000)}` })]) assert.equal(bad, null);
});

test("a second tick takes the pick away", () => {
  const two = togglePick(togglePick([], pick(1)), pick(2));
  assert.deepEqual(two, [pick(1), pick(2)]);
  assert.deepEqual(togglePick(two, pick(1)), [pick(2)]);
  assert.deepEqual(removePick(two, pickKey(pick(2))), [pick(1)]);
});

test("the fifth pick is refused, and one of the four can still go", () => {
  assert.equal(MAX_PICKS, 4);
  assert.deepEqual(togglePick(four, pick(5)), four);
  assert.deepEqual(togglePick(four, pick(4)), four.slice(0, 3));
});

test("two listings with one url and two prices are two picks", () => {
  const url = "https://shop.example/same";
  const [cheap, dear] = [pick(1, A, { url }), pick(2, A, { url })];
  assert.notEqual(pickKey(cheap), pickKey(dear));
  const both = togglePick(togglePick([], cheap), dear);
  assert.deepEqual(both, [cheap, dear]);
  assert.deepEqual(togglePick(both, cheap), [dear]);
});

test("the picks of the first search stay when one of a second search comes in", () => {
  const picks = togglePick([pick(1), pick(2)], pick(1, B));
  assert.deepEqual(picks.map(({ reportId, price }) => [reportId, price]), [[A, 1], [A, 2], [B, 1]]);
});

test("the request has only the three keys that the API reads", () => {
  assert.deepEqual(JSON.parse(compareBody([pick(1), pick(2, B)])), { picks: [{ reportId: A, url: "https://shop.example/1", price: 1 }, { reportId: B, url: "https://shop.example/2", price: 2 }] });
});

test("the bar says what is missing and why no more can be ticked", () => {
  assert.match(pickNote(1), /дахиад 1/);
  assert.equal(pickNote(2), "");
  assert.equal(pickNote(3), "");
  assert.match(pickNote(4), /4 бараа/);
});

test("broken stored data gives no picks", () => {
  for (const text of [null, "", "{broken", "null", "7", "{}", '[null]', '["x"]', JSON.stringify([{ ...pick(1), price: "1" }]), JSON.stringify([{ ...pick(1), reportId: "x" }]), JSON.stringify([{ ...pick(1), title: 7 }]), JSON.stringify([pick(1), pick(1)]), JSON.stringify([...four, pick(5)])]) assert.deepEqual(readPicks(text), [], String(text));
  assert.deepEqual(readPicks(JSON.stringify(four)), four);
});

test("the picks are there again after a reload of the tab", () => {
  const tab = storage();
  const first = createPickStore(() => tab);
  let told = 0;
  const stop = first.subscribe(() => { told += 1; });
  first.update((picks) => togglePick(picks, pick(1)));
  first.update((picks) => togglePick(picks, pick(2)));
  assert.equal(told, 2);
  assert.equal(first.get(), first.get());
  stop();
  const second = createPickStore(() => tab);
  assert.deepEqual(second.get(), [pick(1), pick(2)]);
  second.update(() => []);
  assert.equal(told, 2);
  assert.deepEqual(createPickStore(() => tab).get(), []);
});

test("without storage the picks live as long as the page", () => {
  for (const open of [() => blocked, () => { throw new Error("no storage"); }, () => storage("{broken")]) {
    const store = createPickStore(open);
    assert.deepEqual(store.get(), []);
    store.update((picks) => togglePick(picks, pick(1)));
    assert.deepEqual(store.get(), [pick(1)]);
  }
});

test("the answer of a compare is its id, or a text and the wrong picks", () => {
  const sent = [pick(1), pick(2), pick(3)];
  assert.deepEqual(readCompareAnswer(true, { id: B, compare: {} }, sent), { id: B });
  assert.deepEqual(readCompareAnswer(false, { error: "Хоёр удаа", code: "same_product", picks: [0, 2] }, sent), { text: "Хоёр удаа", code: "same_product", wrong: [pickKey(sent[0]), pickKey(sent[2])] });
  // 429 and 503 have no code and no places.
  assert.deepEqual(readCompareAnswer(false, { error: "Хязгаар" }, sent), { text: "Хязгаар", code: "", wrong: [] });
  assert.deepEqual(readCompareAnswer(false, { error: "x", code: "bad_request", picks: [9, -1, "0", 1] }, sent).wrong, [pickKey(sent[1])]);
  // Something else answered: a login page, a proxy.
  for (const [ok, payload] of [[true, null], [true, {}], [true, { id: "../x" }], [false, null], [false, { error: 7 }], [false, "x"]]) {
    const answer = readCompareAnswer(ok, payload, sent);
    assert.match(answer.text, /дахин оролдоно уу/i);
    assert.deepEqual(answer.wrong, []);
  }
});

test("an error goes when the person has taken the wrong pick away", () => {
  const picks = [pick(1), pick(2), pick(3)];
  const keys = picks.map(pickKey);
  const same = { text: "t", code: "same_product", wrong: [keys[0], keys[2]] };
  assert.equal(stillWrong(same, picks), same);
  assert.equal(stillWrong(same, [...picks, pick(4)]), same);
  assert.equal(stillWrong(same, picks.slice(1)), null);
  // Each of these is wrong by itself, so one that is left still counts.
  const missing = { text: "t", code: "report_missing", wrong: [keys[0], keys[1]] };
  assert.equal(stillWrong(missing, picks.slice(1)), missing);
  assert.equal(stillWrong(missing, picks.slice(2)), null);
  const limit = { text: "t", code: "", wrong: [] };
  assert.equal(stillWrong(limit, picks), limit);
  assert.equal(stillWrong(limit, []), null);
  assert.equal(stillWrong(null, picks), null);
});

test("the results of a search by name: exact ones first, near and sold out ones marked", () => {
  const near = listing(1, { match: "near", stock: "out_of_stock" });
  const exact = listing(9, { match: "exact", stock: "in_stock" });
  const found = readFound({ id: A, persisted: true, report: { query: "iPad", exact: [exact], near: [near, { title: "no price" }, null] } });
  assert.deepEqual(found, { reportId: A, query: "iPad", shops: 0, silent: 0, items: [{ title: "iPad 9", seller: "Shop", price: 9, url: exact.url, near: false, soldOut: false }, { title: "iPad 1", seller: "Shop", price: 1, url: near.url, near: true, soldOut: true }] });
  assert.equal(readFound({ id: null, persisted: false, report: { query: "iPad", exact: [exact], near: [] } }).reportId, "");
  assert.deepEqual(readFound({ id: A, report: { query: "iPad", exact: [], near: [] } }).items, []);
  for (const payload of [null, "x", {}, { report: null }, { report: { query: "iPad" } }]) assert.equal(readFound(payload), null);
});

test("similar results: the best match first, then the ones on sale, then the price", () => {
  // The live search "Samsung Galaxy Tab S10" of 2027-01-01, in the order of the report (by price).
  const near = [
    ["Tab A11", 699_000, "out_of_stock", 65],
    ["Tab A9+ 5G", 1_000_000, "out_of_stock", 65],
    ["Tab A11+", 1_299_000, "in_stock", 65],
    ["Tab S10+ Silver", 3_990_000, "out_of_stock", 86],
    ["Tab S10+ Gray", 4_599_900, "unknown", 86],
    ["Tab S10 Ultra", 5_399_900, "in_stock", 86],
  ].map(([title, price, stock, confidence]) => listing(price, { title, match: "near", stock, confidence }));
  const titles = (report) => readFound({ id: A, report: { query: "Samsung Galaxy Tab S10", exact: [], near: [], ...report } }).items.map(({ title }) => title);
  assert.deepEqual(titles({ near }), ["Tab S10+ Gray", "Tab S10 Ultra", "Tab S10+ Silver", "Tab A11+", "Tab A11", "Tab A9+ 5G"]);
  const exact = [listing(1, { title: "low score", confidence: 80 }), listing(2, { title: "high score", confidence: 96 })];
  assert.deepEqual(titles({ exact, near: near.slice(0, 1) }), ["low score", "high score", "Tab A11"], "exact ones keep the order of the report");
  const noScore = [listing(1, { title: "no score" }), listing(2, { title: "bad score", confidence: "99" }), listing(3, { title: "score", confidence: 50 })];
  assert.deepEqual(titles({ near: noScore }), ["score", "no score", "bad score"]);
});

test("an error text says what really went wrong", () => {
  for (const ok of [true, false]) {
    assert.equal(errorText(ok, { error: "Хязгаар" }), "Хязгаар");
    assert.equal(readCompareAnswer(ok, { error: "Хязгаар" }, []).text, "Хязгаар");
  }
  // A Wi-Fi login page: status ok and no JSON.
  assert.equal(errorText(true, null), NO_ANSWER);
  assert.equal(readCompareAnswer(true, null, []).text, NO_ANSWER);
  // The server answered: an error page, or JSON of a wrong shape.
  for (const [ok, payload] of [[false, null], [false, {}], [false, { error: "" }], [false, { error: 7 }], [false, "x"], [true, {}], [true, { id: "../x" }], [true, { report: {} }], [true, "x"]]) {
    assert.equal(errorText(ok, payload), SERVICE_FAILED, JSON.stringify([ok, payload]));
    assert.equal(readCompareAnswer(ok, payload, []).text, SERVICE_FAILED, JSON.stringify([ok, payload]));
  }
  assert.equal(SERVICE_FAILED, "Үйлчилгээнд алдаа гарлаа. Түр хүлээгээд дахин оролдоно уу.");
});

const answer = (sources, exact = []) => readFound({ id: A, report: { query: "iPad", exact, near: [], sources } });
const shops = (...states) => states.map((state) => ({ seller: "Shop", state }));

test("the shops that did not answer are counted", () => {
  const found = answer(shops("found", "no_match", "blocked", "timed_out", "unreadable"));
  assert.deepEqual([found.shops, found.silent], [5, 3]);
  for (const sources of [undefined, null, "x", {}, [null, 7, {}]]) {
    const broken = answer(sources);
    assert.deepEqual([broken.shops, broken.silent, broken.items], [0, 0, []], String(sources));
  }
});

test("nothing found: the name is blamed only when a shop answered", () => {
  const asNow = "“iPad” нэрээр бараа олдсонгүй. Загварын нэрийг товчилж дахин хайна уу.";
  assert.deepEqual(nothingFoundLines(answer(shops("no_match", "found"))), [asNow]);
  assert.deepEqual(nothingFoundLines(answer([])), [asNow]);
  assert.deepEqual(nothingFoundLines(answer(shops("no_match", "blocked", "timed_out"))), [asNow, "Мэдээлэл авч чадаагүй дэлгүүр: 2 / 3."]);
  assert.deepEqual(nothingFoundLines(answer(shops("blocked", "unreadable"))), ["Дэлгүүрүүдээс мэдээлэл авч чадсангүй. Түр хүлээгээд дахин хайна уу."]);
});

test("only a new good answer replaces the earlier results", () => {
  const first = answer([], [listing(1)]);
  const shown = searchStep(searchStep(NO_SEARCH, { found: first }), { showAll: true });
  assert.deepEqual(shown, { busy: false, error: "", found: first, showAll: true });
  const short = searchStep(shown, { error: "Богино" });
  assert.deepEqual(short, { ...shown, error: "Богино" });
  const loading = searchStep(short, { busy: true });
  assert.deepEqual(loading, { ...shown, busy: true });
  assert.deepEqual(searchStep(loading, { error: NO_ANSWER }), { ...shown, error: NO_ANSWER });
  const empty = answer([]);
  assert.deepEqual(searchStep(loading, { found: empty }), { busy: false, error: "", found: empty, showAll: false });
});
