import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import ts from "typescript";

async function importTypeScriptModule(path) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

// The built routes import the D1 binding from "cloudflare:workers", which Node does not have: here it is an empty database, until a test gives one.
const bindings = (globalThis.__testBindings = {});
register(`data:text/javascript,${encodeURIComponent(`
  export const resolve = (name, context, next) => name === "cloudflare:workers" ? { url: "data:text/javascript,export const env = globalThis.__testBindings", shortCircuit: true } : next(name, context);
`)}`);

/** The part of D1 that the routes use, over a SQLite database in memory with the real migrations. */
async function localD1() {
  const db = new DatabaseSync(":memory:");
  for (const file of ["0000_huge_grey_gargoyle", "0001_past_psynapse"]) db.exec(await readFile(new URL(`../drizzle/${file}.sql`, import.meta.url), "utf8"));
  const prepare = (sql, values = []) => ({
    bind: (...bound) => prepare(sql, bound),
    all: async () => ({ results: db.prepare(sql).all(...values) }),
    raw: async () => db.prepare(sql).all(...values).map((row) => Object.values(row)),
    run: async () => db.prepare(sql).run(...values),
  });
  return { db, DB: { prepare, batch: (statements) => Promise.all(statements.map((statement) => statement.all())) } };
}

async function request(path = "/", init) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${path}`, init ?? { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the product scanner", async () => {
  const response = await request();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /УБ Үнэ Тандагч/);
  assert.match(html, /Авахаасаа өмнө/);
  assert.match(html, /Facebook зар/);
  assert.match(html, /Дэлгэцийн зураг уншуулах/);
  assert.match(html, /Текстээс мэдээлэл ялгах/);
  assert.match(html, /Facebook → Share \(Хуваалцах\) → УБ Үнэ Тандагч/);
  assert.match(html, /<html lang="mn"/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("extracts a Facebook post draft without uploading an image", async () => {
  const response = await request("/api/intake", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "text", text: "Redmi Pad 2 Pro 8GB 256GB\nЦоо шинэ\nҮнэ: 1.9 сая₮\nУтас: 99112233" }),
  });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.match(payload.draft.query, /Redmi Pad 2 Pro/i);
  assert.equal(payload.draft.targetPrice, 1_900_000);
  assert.ok(payload.draft.confidence >= 70);
  assert.equal(payload.source, "pasted_text");
});

test("does not confuse generic model tokens with product identity", async () => {
  const { compareProductTitle } = await importTypeScriptModule("../lib/matching.ts");
  assert.equal(compareProductTitle("Redmi Pad 2 Pro", 'MacBook Neo A18 Pro 13" LL/A 2,850,000 ₮'), null);
  assert.equal(compareProductTitle("Apple iPad Pro", "Apple MacBook Pro 14"), null);
  assert.equal(compareProductTitle("Samsung Galaxy Tab S9", "Samsung Galaxy S9"), null);
  assert.equal(compareProductTitle("Apple iPad A16 256GB Wi-Fi", "Apple iPad 11 A16 Wi-Fi 256GB")?.match, "exact");
  assert.equal(compareProductTitle("Redmi Pad 2 Pro", "Redmi Note 2 Pro 8GB 256GB"), null);
});

test("keeps Facebook merchant searches as unverified manual leads", async () => {
  const { facebookMerchantLeads } = await importTypeScriptModule("../lib/facebook-leads.ts");
  const leads = facebookMerchantLeads("redmi pad 2 pro");
  const bedrock = leads.find((lead) => lead.seller === "BedRock");
  assert.equal(bedrock?.status, "manual_lead");
  assert.match(bedrock?.pageUrl ?? "", /facebook\.com\/TheBedRockmn/);
  assert.match(new URL(bedrock?.searchUrl ?? "https://example.com").searchParams.get("q") ?? "", /redmi pad 2 pro BedRock/i);
});

test("accepts Facebook text and links from the PWA share target", async () => {
  const { extractSharedPayload } = await importTypeScriptModule("../lib/intake.ts");
  const shared = extractSharedPayload({ text: "Redmi Pad 2 Pro 8GB 256GB — 1.9 сая₮", url: "https://www.facebook.com/photo?fbid=123" });
  assert.match(shared?.draft.query ?? "", /Redmi Pad 2 Pro/i);
  assert.doesNotMatch(shared?.draft.query ?? "", /сая|1\.9/i);
  assert.equal(shared?.draft.targetPrice, 1_900_000);
  assert.equal(shared?.listingUrl, "https://www.facebook.com/photo?fbid=123");
});

test("receives PWA shares by POST without putting ad data in the URL", async () => {
  const hostile = "Redmi Pad 2 Pro 8GB 256GB — 1.9 сая₮</script><script>alert(1)</script>";
  const response = await request("/share", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ text: hostile, url: "https://www.facebook.com/photo?fbid=123" }),
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.match(response.headers.get("content-security-policy") ?? "", /script-src 'nonce-/);
  const html = await response.text();
  assert.match(html, /sessionStorage\.setItem/);
  assert.match(html, /location\.replace\("\/"\)/);
  assert.doesNotMatch(html, /<\/script><script>alert/);
});

test("rejects non-Facebook and local listing URLs", async () => {
  for (const listingUrl of ["https://example.com/post", "http://localhost:3000/post", "https://127.0.0.1/post"]) {
    const response = await request("/api/intake", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "url", listingUrl }),
    });
    assert.equal(response.status, 400);
  }
});

test("rejects oversized intake bodies without relying on Content-Length", async () => {
  const response = await request("/api/intake", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "text", text: "x".repeat(30_000) }),
  });
  assert.equal(response.status, 413);
});

test("saves a compare of saved reports and opens it by id", async (t) => {
  const { db, DB } = await localD1();
  bindings.DB = DB;
  t.after(() => { delete bindings.DB; });
  const reported = t.mock.method(console, "error", () => {});
  const save = (id, report) => db.prepare("INSERT INTO scans (id, query, report, created_at) VALUES (?, 'q', ?, 1)").run(id, report);
  const listing = (title, price) => ({ seller: "A", title, price, url: `https://shop.example/${price}`, match: "exact", stock: "in_stock", specs: {} });
  const [air, mini] = [listing("Apple iPad Air 11 M4 128GB", 2_999_000), listing("Apple iPad mini 6 64GB", 1_500_000)];
  save("aaaaaaaaaaaa", JSON.stringify({ query: "iPad", exact: [air, mini], near: [], sources: [] }));
  save("bbbbbbbbbbbb", "{broken");
  save("dddddddddddd", '{"kind":"compare"}');
  const pick = ({ url, price }, reportId = "aaaaaaaaaaaa") => ({ reportId, url, price });
  const send = (body) => request("/api/compare", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
  const spent = () => Object.fromEntries(db.prepare("SELECT fingerprint, count FROM scan_limits").all().map((row) => [row.fingerprint, row.count]));

  // Refused before anything is spent.
  for (const [body, status] of [["{", 400], [{ picks: [pick(air)] }, 400], [{ picks: [pick(air), { ...pick(mini), price: "1" }] }, 400], ["x".repeat(20_000), 413]]) assert.equal((await send(body)).status, status);
  assert.deepEqual(spent(), {});
  const tooLong = await (await send("x".repeat(20_000))).json();
  assert.deepEqual([tooLong.code, tooLong.picks], ["too_large", []]);
  assert.ok(tooLong.error);

  const made = await send({ picks: [pick(air), { ...pick(mini), title: "forged", seller: "forged" }], products: ["forged"] });
  assert.equal(made.status, 200);
  const { id, compare } = await made.json();
  assert.match(id, /^[0-9a-f]{12}$/);
  assert.deepEqual([compare.kind, compare.version, compare.products.map(({ title }) => title)], ["compare", 1, [air.title, mini.title]]);
  assert.doesNotMatch(JSON.stringify(compare), /forged/);
  assert.deepEqual(spent(), { "compare:client:anonymous": 1, "compare:global": 1 });
  const row = db.prepare("SELECT query, target_price FROM scans WHERE id = ?").get(id);
  assert.deepEqual([row.query, row.target_price], [compare.products.map(({ name }) => name).join(" · "), null]);

  // Each kind of row opens only on its own route.
  const opened = await request(`/api/compare?id=${id}`);
  assert.equal(opened.status, 200);
  assert.deepEqual(await opened.json(), { id, compare });
  for (const [path, status] of [[`/api/scan?id=${id}`, 404], ["/api/scan?id=aaaaaaaaaaaa", 200], ["/api/compare?id=aaaaaaaaaaaa", 404], ["/api/compare?id=bbbbbbbbbbbb", 404], ["/api/compare?id=cccccccccccc", 404], ["/api/compare?id=dddddddddddd", 404], ["/api/compare", 400]]) assert.equal((await request(path)).status, status, path);

  for (const [second, status, code, picks] of [
    [pick(mini, id), 404, "report_missing", [1]],
    [pick(mini, "bbbbbbbbbbbb"), 404, "report_missing", [1]],
    [pick(mini, "cccccccccccc"), 404, "report_missing", [1]],
    [{ ...pick(mini), price: 1 }, 404, "listing_missing", [1]],
    [pick(air), 409, "same_product", [0, 1]],
  ]) {
    const response = await send({ picks: [pick(air), second] });
    const answer = await response.json();
    assert.deepEqual([response.status, answer.code, answer.picks], [status, code, picks]);
    assert.ok(answer.error);
  }
  // Only a damaged row that is there writes a line, with its id and nothing of its text.
  const damaged = (id) => ["saved row not readable", { id }];
  assert.deepEqual(reported.mock.calls.map((call) => call.arguments), ["bbbbbbbbbbbb", "dddddddddddd", "bbbbbbbbbbbb"].map(damaged));
  reported.mock.resetCalls();

  // A compare that is not saved has no link, so it is an error and the log has the reason.
  db.exec("CREATE TRIGGER full BEFORE INSERT ON scans BEGIN SELECT RAISE(ABORT, 'disk full'); END");
  assert.equal((await send({ picks: [pick(air), pick(mini)] })).status, 503);
  const [what, { error }] = reported.mock.calls[0].arguments;
  assert.deepEqual([what, error], ["compare not persisted", "disk full"]);
  // No shop is asked: every request of the scan fails at once.
  const shops = t.mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
  const scanned = await request("/api/scan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "iPad Air" }) });
  shops.mock.restore();
  assert.deepEqual([scanned.status, (await scanned.json()).persisted], [200, false]);
  assert.ok(shops.mock.callCount() > 0);
  const [failed, logged] = reported.mock.calls.at(-1).arguments;
  assert.deepEqual([failed, logged.query, logged.error], ["scan report not persisted", "iPad Air", "disk full"]);
  db.exec("DROP TABLE scans");
  for (const answer of [await send({ picks: [pick(air), pick(mini)] }), await request(`/api/compare?id=${id}`), await request(`/api/scan?id=${id}`)]) assert.equal(answer.status, 503);
  assert.deepEqual(reported.mock.calls.slice(2).map((call) => [call.arguments[0], call.arguments[1].error]), ["compare reports not read", "compare not read", "scan report not read"].map((text) => [text, "no such table: scans"]));

  db.exec("UPDATE scan_limits SET count = 30 WHERE fingerprint = 'compare:client:anonymous'");
  const limited = await send({ picks: [pick(air), pick(mini)] });
  assert.deepEqual([limited.status, limited.headers.get("retry-after")], [429, "3600"]);
});

test("ships persistence, PWA sharing, and a bounded source registry", async () => {
  const [hosting, initialMigration, limitMigration, route, intakeRoute, shared, manifestText] = await Promise.all([
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0000_huge_grey_gargoyle.sql", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0001_past_psynapse.sql", import.meta.url), "utf8"),
    readFile(new URL("../app/api/scan/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/intake/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/sources/shared.ts", import.meta.url), "utf8"),
    readFile(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"),
  ]);
  const { SOURCES } = await import("../lib/sources/index.ts");
  assert.match(hosting, /"d1": "DB"/);
  assert.match(initialMigration, /CREATE TABLE `scans`/);
  assert.match(initialMigration, /idx_scans_created_at/);
  assert.match(limitMigration, /CREATE TABLE `scan_limits`/);
  assert.match(route, /scanAll\(payload\.query\)/);
  assert.match(shared, /AbortSignal\.timeout\(options\.timeoutMs \?\? 7000\)/);
  assert.ok(SOURCES.some((s) => s.seller === "Best Computers") && SOURCES.some((s) => s.seller === "Unegui"));
  assert.match(intakeRoute, /draft\.confidence < 70/);
  assert.match(intakeRoute, /consumeHourlyBudget\(request, "facebook-intake", \d+, \d+\)/);
  assert.match(intakeRoute, /MAX_REQUEST_BYTES/);
  const manifest = JSON.parse(manifestText);
  assert.equal(manifest.share_target.action, "/share");
  assert.equal(manifest.share_target.method, "POST");
  assert.equal(manifest.share_target.enctype, "application/x-www-form-urlencoded");
  assert.equal(manifest.share_target.params.url, "url");
});
