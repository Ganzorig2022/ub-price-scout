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

// A component is TSX with "@/" and extensionless imports, which Node cannot load by itself.
register(`data:text/javascript,${encodeURIComponent(`
  import { existsSync, readFileSync } from "node:fs";
  import { createRequire } from "node:module";
  const root = ${JSON.stringify(new URL("../", import.meta.url).href)};
  const ts = createRequire(root)("typescript");
  export const resolve = (name, context, next) => {
    const url = name.startsWith("@/") ? new URL(name.slice(2), root) : name.startsWith(".") && context.parentURL?.startsWith("file:") ? new URL(name, context.parentURL) : null;
    const extension = url && ["", ".ts", ".tsx"].find((ending) => /\\.[a-z]+$/.test(url.pathname + ending) && existsSync(new URL(url.href + ending)));
    return extension ? next(url.href + extension, context) : next(name, context);
  };
  export const load = (url, context, next) => url.endsWith(".tsx")
    ? { format: "module", shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText }
    : next(url, context);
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

test("server-renders the compare page before its data is there", async () => {
  const response = await request("/compare?id=aaaaaaaaaaaa");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<html lang="mn"/);
  assert.match(html, /Үнэ Тандагч/);
  assert.match(html, /Харьцуулалтыг нээж байна/);
});

/** The table as HTML, the cells of a row by its label, and the text of any piece of HTML. */
async function compareTable(products) {
  const [{ createElement }, { renderToStaticMarkup }, { CompareTable }] = await Promise.all([import("react"), import("react-dom/server"), import("../app/components/compare-table.tsx")]);
  const html = renderToStaticMarkup(createElement(CompareTable, { products }));
  const text = (part) => part.replace(/<[^>]+>/g, " ").replaceAll("&quot;", '"').replace(/\s+/g, " ").trim();
  const rows = new Map(html.split("<tbody>").slice(1).map((part) => {
    const [label, values] = part.split("</tr>");
    return [text(label), values.split("<td").slice(1).map((cell) => `<td${cell}`)];
  }));
  return { html, text, rows, cells: (label) => rows.get(label)?.map(text) };
}

const compared = (name, extra = {}) => ({
  name,
  title: `${name} full title`,
  price: { state: "range", low: 2_000_000, high: 2_500_000 },
  offers: [{ seller: "Shop A", title: name, price: 2_000_000, url: "https://shop.example/a", stock: "in_stock" }],
  specs: { screen: { state: "missing" }, ram: { state: "missing" }, storage: { state: "missing" }, chip: { state: "missing" } },
  used: null,
  device: null,
  maybeAccessory: false,
  checkedAt: "2026-12-30T17:05:00.000Z",
  ...extra,
});

test("the compare table shows every kind of spec", async () => {
  const stated = (value) => ({ state: "stated", value, sellers: ["Shop A"] });
  const { html, rows, cells } = await compareTable([
    compared("One", { specs: { screen: { state: "list", value: '10.9"', marketed: '11"' }, ram: { state: "list", range: { min: "8 GB", max: "16 GB" } }, storage: stated("128 GB"), chip: stated("M4") } }),
    compared("Two", { specs: { screen: stated('11"'), ram: { state: "differs", values: [{ value: "8 GB", sellers: ["Shop A", "Shop B"] }, { value: "12 GB", sellers: ["Shop C"] }] }, storage: stated("256 GB"), chip: null } }),
    compared("Three"),
  ]);
  assert.deepEqual([...rows.keys()], ["Үнийн хүрээ", "Дэлгүүрүүд", "Дэлгэц", "Шуурхай санах ой (RAM)", "Багтаамж Ялгаатай", "Процессор"]);
  assert.deepEqual(cells("Дэлгэц"), ['10.9" 11" гэж зардаг', '11"', "Заагаагүй"]);
  const ram = cells("Шуурхай санах ой (RAM)");
  assert.match(ram[0], /^8 GB - 16 GB байж болно/);
  assert.match(ram[1], /өөр.*8 GB Shop A, Shop B 12 GB Shop C$/);
  assert.deepEqual(cells("Багтаамж Ялгаатай"), ["128 GB", "256 GB", "Заагаагүй"]);
  assert.deepEqual(cells("Процессор"), ["M4", "Мэдээлэл алга", "Заагаагүй"]);
  // A reader gets the product and the label of every value.
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]));
  const headers = [...html.matchAll(/ headers="([^"]+)"/g)].map((match) => match[1].split(" "));
  assert.equal(headers.length, 18);
  assert.ok(headers.every((pair) => pair.length === 2 && pair.every((id) => ids.has(id))));
});

/** A product as the page reads it from a saved compare. */
async function savedDevice(name, modelId, extra = {}) {
  const { readCompare } = await import("../lib/compare-view.ts");
  const raw = { ...compared(name, extra), modelId };
  return readCompare({ compare: { kind: "compare", version: 1, products: [raw, raw] } })[0];
}

test("an iPad has its drawing, its color and seven more rows, and the product next to it stays plain", async () => {
  const { html, rows, cells } = await compareTable([await savedDevice("iPad Air 5", "ipad-air-5"), await savedDevice("iPad mini 5", "ipad-mini-5"), compared("Galaxy Tab")]);
  assert.deepEqual([...rows.keys()], [
    "Үнийн хүрээ", "Дэлгүүрүүд", "Гарсан хугацаа Ялгаатай", "Дэлгэц", "Дэлгэцийн төрөл", "Дэлгэцийн нягтрал Ялгаатай", "Шуурхай санах ой (RAM)", "Багтаамж", "Процессор",
    "Порт Ялгаатай", "Түгжээ тайлах Ялгаатай", "Apple Pencil Ялгаатай", "iPadOS хувилбар Ялгаатай",
  ]);
  const none = "Мэдээлэл алга";
  assert.deepEqual(cells("Гарсан хугацаа Ялгаатай"), ["2022 оны 3-р сар", "2019 оны 3-р сар", none]);
  assert.deepEqual(cells("Дэлгэцийн төрөл"), ["LCD, laminated Шил ба дэлгэцийн хооронд зайгүй", "LCD, laminated Шил ба дэлгэцийн хооронд зайгүй", none]);
  assert.deepEqual(cells("Дэлгэцийн нягтрал Ялгаатай"), ["2360 x 1640", "2048 x 1536", none]);
  assert.deepEqual(cells("Порт Ялгаатай"), ["USB-C", "Lightning", none]);
  assert.deepEqual(cells("iPadOS хувилбар Ялгаатай"), ["27 Хамгийн шинэ Шалгасан: 2027-01-01", "26.7 26 дээр зогссон Шалгасан: 2027-01-01", none]);

  // The third column has an empty place above and a name without a color.
  const drawings = html.match(/data-slot="compare-drawings".*?<\/tr>/s)[0].split("<td").slice(1);
  assert.deepEqual(drawings.map((cell) => cell.match(/>([\d.]+)(?:&quot;|")</)?.[1]), ["10.9", "7.9", undefined]);
  const names = html.match(/data-slot="compare-names".*?(?=data-slot="compare-scroller")/s)[0];
  assert.deepEqual([...names.matchAll(/bg-ipad-(\w+)/g)].map(([, family]) => family), ["air", "mini"]);
});

/** One tag per line, so that a changed fixture can be read line by line. Nothing else is changed: the table has no asset names, and a check older than an hour shows its date. */
const tagPerLine = (html) => `${html.replaceAll("><", ">\n<")}\n`;

// Made-up shops and prices. The fixtures hold what the page showed on 2027-01-01: a new look changes them on purpose, other work does not.
test("a saved compare with iPads gives the same HTML as before", async () => {
  const { readCompare } = await import("../lib/compare-view.ts");
  const stated = (value) => ({ state: "stated", value, sellers: ["Shop A"] });
  const offer = (seller, price, stock = "in_stock") => ({ seller, title: `Offer of ${seller}`, price, url: `https://shop.example/${price}`, stock });
  const specs = (screen, ram, storage, chip) => ({ screen: { state: "list", ...screen }, ram: { state: "list", ...ram }, storage, chip: { state: "list", value: chip } });
  const saved = {
    "compare-four-ipads": [
      { ...compared("iPad Pro 13 M5 256 GB"), modelId: "ipad-pro-13-m5", specs: specs({ value: '13"' }, { range: { min: "12 GB", max: "16 GB" } }, stated("256 GB"), "M5"), offers: [5, 4, 3, 2, 1].map((number) => offer(`Shop ${number}`, number * 1_000_000, number === 1 ? "out_of_stock" : "in_stock")) },
      { ...compared("iPad Air 11 M4 128 GB"), modelId: "ipad-air-11-m4", specs: specs({ value: '10.9"', marketed: '11"' }, { value: "12 GB" }, stated("128 GB"), "M4"), used: { low: 1_500_000, high: 1_700_000, checkedAt: "2027-01-01", note: "Made-up note" } },
      { ...compared("iPad mini 5 64 GB"), modelId: "ipad-mini-5", specs: specs({ value: '7.9"' }, { value: "3 GB" }, { state: "differs", values: [{ value: "64 GB", sellers: ["Shop A"] }, { value: "256 GB", sellers: ["Shop B"] }] }, "A12"), price: { state: "sold_out", lastPrice: 700_000 } },
      { ...compared("iPad 2 16 GB"), modelId: "ipad-2", specs: specs({ value: '9.7"' }, { value: "512 MB" }, { state: "missing" }, "A5"), maybeAccessory: true, checkedAt: null },
    ],
    "compare-two-ipads-and-a-tab": [
      { ...compared("iPad Air 11 M4 128 GB"), modelId: "ipad-air-11-m4", specs: specs({ value: '10.9"', marketed: '11"' }, { value: "12 GB" }, stated("128 GB"), "M4") },
      { ...compared("iPad Air 11 M4 256 GB"), modelId: "ipad-air-11-m4", specs: specs({ value: '10.9"', marketed: '11"' }, { value: "12 GB" }, stated("256 GB"), "M4") },
      { ...compared("Galaxy Tab S10 128 GB"), modelId: null, specs: { screen: stated('11"'), ram: null, storage: stated("128 GB"), chip: null } },
    ],
  };
  for (const [name, products] of Object.entries(saved)) {
    const { html } = await compareTable(readCompare({ compare: { kind: "compare", version: 1, products } }));
    assert.equal(tagPerLine(html), await readFile(new URL(`fixtures/${name}.html`, import.meta.url), "utf8"), name);
  }
});

test("the drawings have one scale: a 7.9 inch iPad is 64% as wide as a 13 inch one", async () => {
  const { html } = await compareTable([await savedDevice("Pro", "ipad-pro-13-m5"), await savedDevice("mini", "ipad-mini-5"), await savedDevice("Air", "ipad-air-5")]);
  const widths = [...html.matchAll(/data-slot="ipad-drawing" style="width:([\d.]+)%/g)].map(([, width]) => Math.round(Number(width)));
  // Screens of 7.80, 4.74 and 6.22 inches, each with 0.35 of frame on both sides.
  assert.deepEqual(widths, [100, 64, 81]);
});

/** What is drawn in each column: the shape, its width in % of the column, its color, and where the size text is. */
function drawnDevices(html) {
  const cells = html.match(/data-slot="compare-drawings".*?<\/tr>/s)[0].split("<td").slice(1);
  return cells.map((cell) => {
    const [, shape, width] = cell.match(/data-slot="(\w+)-drawing" style="width:([\d.]+)%/) ?? [];
    if (!shape) return null;
    const [inside, below] = cell.split('data-slot="drawing-size"');
    const size = /(?:^|>)([\d.]+)(?:&quot;|")</;
    return [shape, Math.round(Number(width) * 10) / 10, cell.match(/bg-ipad-(base|air|pro|mini)/)[1], below ? "below" : "inside", (below ?? inside).match(size)[1]];
  });
}
/** The labels of the rows, without "Ялгаатай". */
const labels = (rows) => [...rows.keys()].map((label) => label.replace(" Ялгаатай", ""));
/** The cells of a row, with or without "Ялгаатай". */
const cellsOf = (cells, label) => cells(label) ?? cells(`${label} Ялгаатай`);
const none = "Мэдээлэл алга";
const TODAY = "Шалгасан: 2027-01-01";
/** The phones and MacBooks were read one day later than the iPads. */
const NEXT_DAY = "Шалгасан: 2027-01-02";

test("phones are drawn as phones, the open iPhone Duo fills its column, and they have their own rows", async () => {
  const { html, rows, cells } = await compareTable(await Promise.all(["iphone-duo", "iphone-16", "galaxy-s26-ultra", "galaxy-s24"].map((id) => savedDevice(id, id))));
  // 164.6, 71.6, 78.1 and 70.6 mm wide.
  assert.deepEqual(drawnDevices(html), [["phone", 100, "pro", "inside", "7.6"], ["phone", 43.5, "base", "inside", "6.1"], ["phone", 47.4, "pro", "inside", "6.9"], ["phone", 42.9, "base", "inside", "6.2"]]);
  const names = html.match(/data-slot="compare-names".*?(?=data-slot="compare-scroller")/s)[0];
  assert.deepEqual([...names.matchAll(/bg-ipad-(\w+)/g)].map(([, family]) => family), ["pro", "base", "pro", "base"]);
  assert.deepEqual(labels(rows), [
    "Үнийн хүрээ", "Дэлгүүрүүд", "Гарсан хугацаа", "Дэлгэц", "Дэлгэцийн төрөл", "Дэлгэцийн нягтрал", "Шуурхай санах ой (RAM)", "Багтаамж", "Процессор", "Порт", "Түгжээ тайлах",
    "Системийн хувилбар", "Үндсэн камер", "Батарейн багтаамж", "Жин", "Усны хамгаалалт",
  ]);
  const facts = {
    "Гарсан хугацаа": ["2026 оны 10-р сар", "2024 оны 9-р сар", "2026 оны 3-р сар", "2024 оны 1-р сар"],
    "Дэлгэцийн төрөл": ["OLED, 120 Hz", "OLED, 60 Hz", "OLED, 120 Hz", "OLED, 120 Hz"],
    "Дэлгэцийн нягтрал": ["2670 x 1878", "2556 x 1179", "3120 x 1440", "2340 x 1080"],
    "Порт": ["USB-C", "USB-C", "USB-C", "USB-C"],
    "Түгжээ тайлах": ["Touch ID, хажуугийн товч", "Face ID", "Хурууны хээ, дэлгэцийн доор", "Хурууны хээ, дэлгэцийн доор"],
    "Системийн хувилбар": ["iOS 27", "iOS 27", "Android 17", "Android 17"].map((os) => `${os} Хамгийн шинэ ${NEXT_DAY}`),
    "Үндсэн камер": ["48 MP", "48 MP", "200 MP", "50 MP"],
    "Батарейн багтаамж": ["4883 мАч", "3561 мАч", "5000 мАч", "4000 мАч"],
    "Жин": ["254 г", "170 г", "214 г", "167 г"],
    "Усны хамгаалалт": ["IP68", "IP68", "IP68", "IP68"],
  };
  for (const [label, expected] of Object.entries(facts)) assert.deepEqual(cellsOf(cells, label), expected, label);
  // A row where all say the same has no "Ялгаатай".
  assert.ok(rows.has("Порт") && rows.has("Жин Ялгаатай"));
  // Without the Duo the scale is the same.
  const { html: two } = await compareTable([await savedDevice("One", "iphone-16"), await savedDevice("Two", "galaxy-s24")]);
  assert.deepEqual(drawnDevices(two).map(([, width]) => width), [43.5, 42.9]);
});

test("MacBooks are drawn as laptops, a 16 inch one fills its column, and they have their own rows", async () => {
  const { html, rows, cells } = await compareTable([await savedDevice("Pro", "macbook-pro-16-m5-max"), await savedDevice("Air", "macbook-air-13-m4")]);
  // 14.01 and 11.97 inches wide.
  assert.deepEqual(drawnDevices(html), [["laptop", 100, "pro", "inside", "16.2"], ["laptop", 85.4, "air", "inside", "13.6"]]);
  assert.deepEqual(labels(rows), [
    "Үнийн хүрээ", "Дэлгүүрүүд", "Гарсан хугацаа", "Дэлгэц", "Дэлгэцийн төрөл", "Дэлгэцийн нягтрал", "Шуурхай санах ой (RAM)", "Багтаамж", "Процессор", "Порт", "Түгжээ тайлах",
    "macOS хувилбар", "Батарейн ажиллах хугацаа", "Жин", "CPU / GPU цөм", "Хөргөлтийн сэнс",
  ]);
  const facts = {
    "Гарсан хугацаа": ["2026 оны 3-р сар", "2025 оны 3-р сар"],
    "Дэлгэцийн төрөл": ["mini-LED, 120 Hz", "LCD"],
    "Дэлгэцийн нягтрал": ["3456 x 2234", "2560 x 1664"],
    "Порт": ["3 x USB-C (Thunderbolt 5), HDMI, SDXC, MagSafe", "2 x USB-C (Thunderbolt 4), MagSafe"],
    "Түгжээ тайлах": ["Touch ID", "Touch ID"],
    "macOS хувилбар": [`27 Хамгийн шинэ ${NEXT_DAY}`, `27 Хамгийн шинэ ${NEXT_DAY}`],
    "Батарейн ажиллах хугацаа": ["22 цаг хүртэл", "18 цаг хүртэл"],
    "Жин": ["2.15 кг", "1.24 кг"],
    "CPU / GPU цөм": ["18 / 32-40", "10 / 8-10"],
    "Хөргөлтийн сэнс": ["Сэнстэй", "Сэнсгүй"],
  };
  for (const [label, expected] of Object.entries(facts)) assert.deepEqual(cellsOf(cells, label), expected, label);
});

test("a mixed compare has one scale, and a size that does not fit is below its drawing", async () => {
  const { html } = await compareTable([await savedDevice("Air", "macbook-air-13-m4"), await savedDevice("iPad", "ipad-pro-13-m5"), await savedDevice("iPhone", "iphone-16"), compared("Galaxy Tab")]);
  assert.deepEqual(drawnDevices(html), [["laptop", 85.4, "air", "inside", "13.6"], ["ipad", 60.7, "pro", "inside", "13"], ["phone", 20.1, "base", "below", "6.1"], null]);
  const { html: withIpad } = await compareTable([await savedDevice("iPad", "ipad-mini-5"), await savedDevice("S24", "galaxy-s24"), await savedDevice("Duo", "iphone-duo")]);
  assert.deepEqual(drawnDevices(withIpad), [["ipad", 64, "mini", "inside", "7.9"], ["phone", 32.7, "base", "below", "6.2"], ["phone", 76.2, "pro", "inside", "7.6"]]);
  const { html: withMacBook } = await compareTable([await savedDevice("Pro", "macbook-pro-16-m5-max"), await savedDevice("iPad", "ipad-mini-5"), await savedDevice("Duo", "iphone-duo")]);
  assert.deepEqual(drawnDevices(withMacBook).slice(1), [["ipad", 38.8, "mini", "below", "7.9"], ["phone", 46.3, "pro", "inside", "7.6"]]);
});

test("a mixed compare has the rows of every group, and each device answers with its own facts", async () => {
  const ipad = await savedDevice("iPad", "ipad-pro-13-m5");
  ipad.device = { ...ipad.device, facts: { ...ipad.device.facts, weight: 579 } };
  const { rows, cells } = await compareTable([await savedDevice("Air", "macbook-air-13-m4"), ipad, await savedDevice("iPhone", "iphone-16"), compared("Galaxy Tab")]);
  assert.deepEqual(labels(rows), [
    "Үнийн хүрээ", "Дэлгүүрүүд", "Гарсан хугацаа", "Дэлгэц", "Дэлгэцийн төрөл", "Дэлгэцийн нягтрал", "Шуурхай санах ой (RAM)", "Багтаамж", "Процессор", "Порт", "Түгжээ тайлах", "Apple Pencil",
    "Системийн хувилбар", "Үндсэн камер", "Батарейн багтаамж", "Батарейн ажиллах хугацаа", "Жин", "Усны хамгаалалт", "CPU / GPU цөм", "Хөргөлтийн сэнс",
  ]);
  const facts = {
    "Гарсан хугацаа": ["2025 оны 3-р сар", "2025 оны 10-р сар", "2024 оны 9-р сар"],
    "Порт": ["2 x USB-C (Thunderbolt 4), MagSafe", "USB-C, Thunderbolt", "USB-C"],
    // True for the whole group, so it is an answer.
    "Apple Pencil": ["Дэмжихгүй", "Pro, USB-C", "Дэмжихгүй"],
    "Хөргөлтийн сэнс": ["Сэнсгүй", "Сэнсгүй", "Сэнсгүй"],
    "Системийн хувилбар": [["macOS 27", NEXT_DAY], ["iPadOS 27", TODAY], ["iOS 27", NEXT_DAY]].map(([os, checked]) => `${os} Хамгийн шинэ ${checked}`),
    "Жин": ["1.24 кг", "579 г", "170 г"],
    // Nobody saved these.
    "Үндсэн камер": [none, none, "48 MP"],
    "Батарейн багтаамж": [none, none, "3561 мАч"],
    "Батарейн ажиллах хугацаа": ["18 цаг хүртэл", none, none],
    "Усны хамгаалалт": [none, none, "IP68"],
    "CPU / GPU цөм": ["10 / 8-10", none, none],
  };
  for (const [label, expected] of Object.entries(facts)) assert.deepEqual(cellsOf(cells, label), [...expected, none], label);

  // The iPhone Duo is the one phone that takes an Apple Pencil.
  const { cells: withDuo } = await compareTable([await savedDevice("iPad", "ipad-mini-5"), await savedDevice("Duo", "iphone-duo")]);
  assert.deepEqual(cellsOf(withDuo, "Apple Pencil"), ["1-р үе", "USB-C"]);
});

test("the system row: its label, and the color and text of each age", async () => {
  const device = async (id, version, checked) => {
    const product = await savedDevice(id, id);
    product.device = { ...product.device, os: { ...product.device.os, version }, ...(checked ? { checked } : {}) };
    return product;
  };
  const badges = ({ rows }, label) => rows.get(label).map((cell) => cell.match(/bg-(primary-soft|caution-soft|muted)\b/)[1]);

  const phones = await compareTable([await device("galaxy-s24", "17"), await device("galaxy-s24", "16"), await device("galaxy-s24", "14"), await device("iphone-16", "18.7", "2027-02-03")]);
  assert.deepEqual(phones.cells("Системийн хувилбар Ялгаатай"), [
    `Android 17 Хамгийн шинэ ${NEXT_DAY}`, `Android 16 16 дээр зогссон ${NEXT_DAY}`,
    // It can still get security updates, so it is not called "no more updates". The date is that of its own group.
    `Android 14 14 дээр зогссон ${NEXT_DAY}`, "iOS 18.7 Хуучирсан, шинэчлэлт авахгүй Шалгасан: 2027-02-03",
  ]);
  assert.deepEqual(badges(phones, "Системийн хувилбар Ялгаатай"), ["primary-soft", "caution-soft", "muted", "muted"]);

  // One system: the label names it and the badge has only the number. A product without details does not change that.
  const galaxies = await compareTable([await device("galaxy-s24", "15"), await device("galaxy-s26-ultra", "17"), compared("Galaxy Tab")]);
  assert.deepEqual(galaxies.cells("Android хувилбар Ялгаатай"), [`15 15 дээр зогссон ${NEXT_DAY}`, `17 Хамгийн шинэ ${NEXT_DAY}`, none]);
  const iphones = await compareTable([await device("iphone-16", "26.7"), await device("iphone-duo", "27")]);
  assert.deepEqual(iphones.cells("iOS хувилбар Ялгаатай"), [`26.7 26 дээр зогссон ${NEXT_DAY}`, `27 Хамгийн шинэ ${NEXT_DAY}`]);
});

test("the size text has room in every drawing, also in the narrowest column", async () => {
  const lists = await Promise.all(["ipad", "iphone", "galaxy-s", "macbook"].map((file) => import(`../lib/spec-lists/${file}.ts`)));
  const ids = lists.flatMap((module) => Object.values(module)).flatMap(({ models = [] }) => models.map(({ id }) => id));
  // Measured in the browser: the width of the text in em by its number of characters. A column has 119 px at 320 px (2 products), and 128 px from 640 px on (4 products).
  const em = { 3: 1.72, 4: 2.07, 5: 2.72 };
  const fonts = { "text-base sm:text-lg": [16, 18], "text-lg sm:text-2xl": [18, 24] };
  const tight = [];
  let checked = 0;
  for (const id of ids) for (const biggest of [id, "ipad-pro-13-m5", "macbook-pro-16-m5-max"]) {
    const product = await savedDevice(id, id);
    if (!product.device) continue;
    const { html } = await compareTable([product, await savedDevice("Biggest", biggest)]);
    const cell = html.match(/data-slot="compare-drawings".*?<\/tr>/s)[0].split("<td")[1];
    if (cell.includes("drawing-size")) continue;
    const [, share] = cell.match(/-drawing" style="width:([\d.]+)%/);
    // The laptop has its frame in % of itself, the others in % of the column.
    const [, frame] = cell.match(/padding:([\d.]+)%/);
    const screen = cell.includes("laptop-drawing") ? share * (1 - frame / 50) : share - 2 * frame;
    const [, base, sm] = cell.match(/(text-\w+) font-bold tabular-nums (sm:text-\w+)/);
    const text = em[`${product.device.inches}"`.length];
    [119, 128].forEach((column, index) => {
      checked += 1;
      if ((column * screen) / 100 < text * fonts[`${base} ${sm}`][index] + 5) tight.push(`${id} next to ${biggest} at ${column}`);
    });
  }
  assert.ok(checked > 200, String(checked));
  assert.deepEqual(tight, []);
});

test("the word laminated is explained below each screen type that has it, and the badge stays as it was", async () => {
  const explained = "Шил ба дэлгэцийн хооронд зайгүй";
  const { cells } = await compareTable([await savedDevice("Air", "ipad-air-5"), await savedDevice("Pro", "ipad-pro-11-m1"), await savedDevice("OLED", "ipad-pro-13-m5"), compared("Galaxy Tab")]);
  assert.deepEqual(cells("Дэлгэцийн төрөл Ялгаатай"), [`LCD, laminated ${explained}`, `LCD, laminated, 120 Hz ${explained}`, "OLED, 120 Hz", none]);
  const { html, rows } = await compareTable([await savedDevice("Air", "ipad-air-5"), await savedDevice("Air", "ipad-air-11-m4")]);
  assert.ok(rows.has("Дэлгэцийн төрөл"));
  assert.match(html, new RegExp(`<div class="text-xs leading-relaxed text-muted-foreground">${explained}</div>`));
});

test("on paper the names are a table head of their own, which Chrome repeats on each page", async () => {
  const long = "Lenovo IdeaPad Slim 3 15AMN8, AMD Ryzen 5 40, AMD Radeon 610M, 15.6 inch";
  const { html, text } = await compareTable([await savedDevice("iPad Air 5", "ipad-air-5"), compared(`${long} No OS`), compared(`${long} Win 11`)]);
  const classes = (pattern) => html.match(pattern)[1].split(" ");
  // Not on the screen, and not for a reader, who has the names in the normal head.
  const [print, attributes] = html.match(/<tbody([^>]*data-slot="compare-print-names"[^>]*)>.*?<\/tbody>/s);
  assert.match(attributes, /aria-hidden="true"/);
  // Chrome repeats a head only with `break-inside: avoid`, which just a real <thead> has by itself.
  assert.match(attributes, /class="hidden print:table-header-group print:break-inside-avoid"/);
  assert.deepEqual(print.split("<td").slice(1).map((cell) => text(`<td${cell}`)), ["iPad Air 5", `${long} No OS 2-р бараа`, `${long} Win 11 3-р бараа`]);
  assert.match(print, /bg-ipad-air/);
  // Chrome does not repeat a tall head, so the drawings and the titles print as normal rows. The strip would be a second set of names.
  assert.ok(classes(/<thead class="([^"]*)"/).includes("print:table-row-group"));
  assert.ok(classes(/<div class="([^"]*)" aria-hidden="true"><div[^>]*data-slot="compare-names"/).includes("print:hidden"));
  // A box that scrolls would cut the last columns on small paper.
  assert.ok(classes(/<div class="([^"]*)" data-slot="compare-scroller"/).includes("print:overflow-visible"));
  // The page shows this button only after it has its data, which a render on the server never has.
  assert.match(await readFile(new URL("../app/compare/page.tsx", import.meta.url), "utf8"), /function ShareButton.*?<div className="shrink-0 print:hidden">/s);
});

test("an old iPad says that it gets no more updates", async () => {
  const { cells } = await compareTable([await savedDevice("iPad Air 2", "ipad-air-2"), await savedDevice("iPad 1", "ipad-1")]);
  assert.deepEqual(cells("iPadOS хувилбар Ялгаатай"), ["15.8", "5.1"].map((os) => `${os} Хуучирсан, шинэчлэлт авахгүй Шалгасан: 2027-01-01`));
  assert.deepEqual(cells("Apple Pencil"), ["Дэмжихгүй", "Дэмжихгүй"]);
});

test("a compare without an iPad has no drawings", async () => {
  const { html } = await compareTable([compared("One"), compared("Two")]);
  assert.doesNotMatch(html, /compare-drawings|bg-ipad/);
});

test("the compare table shows prices, sold out, the accessory warning and the used price", async () => {
  const used = { low: 900_000, high: 900_000, checkedAt: "2027-01-01", note: "Зарын үнэ" };
  const { cells } = await compareTable([compared("One", { used }), compared("Two", { price: { state: "sold_out", lastPrice: 34_000 }, maybeAccessory: true, checkedAt: null }), compared("Three", { price: { state: "range", low: 5_000, high: 5_000 } })]);
  const [range, soldOut, one] = cells("Үнийн хүрээ");
  assert.match(range, /^2.000.000₮ - 2.500.000₮ Шалгасан: 2026-12-31 01:05$/);
  assert.match(soldOut, /^Дагалдах хэрэгсэл байж магадгүй.* Дууссан 34.000₮ Сүүлд зарж байсан үнэ Шалгасан хугацаа тодорхойгүй$/);
  assert.match(one, /^5.000₮ Шалгасан/);
  assert.deepEqual(cells("Хуучин (2-р гар) үнэ"), [cells("Хуучин (2-р гар) үнэ")[0], "Мэдээлэл алга", "Мэдээлэл алга"]);
  assert.match(cells("Хуучин (2-р гар) үнэ")[0], /^900.000₮ Шалгасан: 2027-01-01 Зарын үнэ$/);
});

test("the compare table links only https shops, shows a few of many, and escapes their text", async () => {
  const offer = (seller, url, stock = "in_stock") => ({ seller, title: "t", price: 1_000, url, stock });
  const { html, rows, cells } = await compareTable([
    compared("<script>alert(1)</script>", { offers: [offer("Good", "https://shop.example/a"), offer("Plain", "http://shop.example/b", "out_of_stock"), offer("Script", "javascript:alert(1)", "unknown")] }),
    compared("Many", { offers: Array.from({ length: 12 }, (_, index) => offer(`Shop ${index + 1}`, `https://shop.example/${index}`)) }),
    compared("None", { offers: [] }),
  ]);
  const [few, many] = rows.get("Дэлгүүрүүд");
  assert.deepEqual([...few.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), ["https://shop.example/a"]);
  assert.match(cells("Дэлгүүрүүд")[0], /Good.*Үлдэгдэлтэй.*Script.*Үлдэгдэл тодорхойгүй.*Plain.*Дууссан$/);
  assert.equal(many.match(/<a /g).length, 3);
  assert.match(cells("Дэлгүүрүүд")[1], /Бусад 9 санал : Many$/);
  assert.equal(cells("Дэлгүүрүүд")[2], "Мэдээлэл алга");
  assert.doesNotMatch(html, /<script>|href="(?!https:)/);
});

test("the compare table shows a shop that can sell before the sold-out ones", async () => {
  const offer = (seller, price, stock) => ({ seller, title: "t", price, url: "", stock });
  const { cells } = await compareTable([compared("One", { offers: [offer("Gone 1", 1, "out_of_stock"), offer("Gone 2", 2, "out_of_stock"), offer("Gone 3", 3, "out_of_stock"), offer("Open 4", 4, "unknown"), offer("Open 5", 5, "in_stock")] }), compared("Two")]);
  assert.match(cells("Дэлгүүрүүд")[0], /^Open 4.*Open 5.*Gone 1.*Бусад 2 санал : One$/);
});

test("the compare table marks each used offer, and the price when only used ones are on sale", async () => {
  const offer = (title, price, stock = "in_stock") => ({ seller: "Shop A", title, price, url: "", stock });
  const { cells, html } = await compareTable([
    compared("Mixed", { offers: [offer("iPad 9 Used", 1_000_000), offer("iPad 9", 2_000_000), offer("iPad 9 unused", 2_500_000)] }),
    compared("Only used", { price: { state: "range", low: 1_000_000, high: 1_000_000, used: true }, offers: [offer("iPad 9 /USED/", 1_000_000)] }),
    compared("Gone", { price: { state: "sold_out", lastPrice: 34_000, used: true }, offers: [offer("used iPad 9", 34_000, "out_of_stock")] }),
  ]);
  const [mixed, only, gone] = cells("Дэлгүүрүүд");
  assert.match(mixed, /^Shop A Хуучин 1.000.000₮ Үлдэгдэлтэй Shop A 2.000.000₮ Үлдэгдэлтэй Shop A 2.500.000₮ Үлдэгдэлтэй$/);
  assert.match(only, /^Shop A Хуучин 1.000.000₮/);
  assert.match(gone, /^Shop A Хуучин 34.000₮ Дууссан$/);
  const [range, used, soldOut] = cells("Үнийн хүрээ");
  assert.doesNotMatch(range, /Хуучин|Шинэ/);
  assert.match(used, /^Хуучин 1.000.000₮ Энд зөвхөн хуучин санал байна Шалгасан/);
  assert.match(soldOut, /^Дууссан Хуучин 34.000₮ Сүүлд зарж байсан үнэ Энд зөвхөн хуучин санал байна Шалгасан/);
  assert.equal(html.match(/>Хуучин</g).length, 5);
});

test("long names that look the same when they are cut have their difference below, also for a reader", async () => {
  const long = "Lenovo IdeaPad Slim 3 15AMN8, AMD Ryzen 5 40, AMD Radeon 610M, 15.6 inch";
  const strip = (html) => html.match(/data-slot="compare-names".*?(?=<div[^>]*data-slot="compare-scroller")/s)[0];
  const headNames = (html) => [...html.matchAll(/ abbr="([^"]*)"[^>]*><span class="sr-only">([^<]*)</g)].map(([, abbr, hidden]) => [abbr, hidden]);
  const alike = await compareTable([compared(`${long} No OS`), compared(`${long} Win 11`), compared("iPad 9")]);
  const notes = [...strip(alike.html).matchAll(/<div class="([^"]*)" data-slot="compare-note">([^<]*)</g)];
  assert.deepEqual(notes.map(([, , note]) => note), ["1-р бараа", "2-р бараа"]);
  assert.ok(notes.every(([, classes]) => !/clamp|truncate|overflow/.test(classes)));
  assert.deepEqual(headNames(alike.html), [[`${long} No OS, 1-р бараа`, `${long} No OS, 1-р бараа. `], [`${long} Win 11, 2-р бараа`, `${long} Win 11, 2-р бараа. `], ["iPad 9", "iPad 9. "]]);
  const equal = await compareTable([compared("iPad 9"), compared("iPad 9")]);
  assert.deepEqual(headNames(equal.html).map(([abbr]) => abbr), ["iPad 9, 1-р бараа", "iPad 9, 2-р бараа"]);
  const short = await compareTable([compared("iPad 9"), compared("iPad 10")]);
  assert.doesNotMatch(short.html, /compare-note/);
});

/** The report screen as HTML, with what each of its checkboxes says. */
async function reportScreen({ reportId, picks = [], exact = [], near = [], ...rest }) {
  const [{ createElement }, { renderToStaticMarkup }, { ReportView }] = await Promise.all([import("react"), import("react-dom/server"), import("../app/components/report-view.tsx")]);
  const report = { query: "iPad", targetPrice: null, listingUrl: null, verdict: "insufficient", median: null, low: null, high: null, exact, near, sources: [], checkedAt: "2027-01-01T05:00:00.000Z", ...rest };
  const html = renderToStaticMarkup(createElement(ReportView, { report, reportId, sourceStats: { checked: 0, reached: 0, blocked: 0, unreadable: 0 }, copied: false, showNear: true, leads: [], picks }));
  const boxes = [...html.matchAll(/<input[^>]*type="checkbox"[^>]*>/g)].map(([tag]) => ({ label: tag.match(/aria-label="([^"]*)"/)?.[1], note: tag.match(/aria-describedby="([^"]*)"/)?.[1], checked: /\schecked/.test(tag), disabled: /\sdisabled=""/.test(tag) }));
  return { html, boxes };
}

const offer = (price, extra = {}) => ({ seller: "Shop A", title: `iPad ${price}`, price, url: `https://shop.example/${price}`, match: "exact", stock: "in_stock", confidence: 96, checkedAt: "2027-01-01T05:00:00.000Z", ...extra });
const picked = (price, reportId = "aaaaaaaaaaaa", extra = {}) => ({ reportId, url: `https://shop.example/${price}`, price, title: `iPad ${price}`, seller: "Shop A", ...extra });

test("each listing has a checkbox with its title, outside of the shop link", async () => {
  const { html, boxes } = await reportScreen({ reportId: "aaaaaaaaaaaa", picks: [picked(1), picked(9, "bbbbbbbbbbbb")], exact: [offer(1), offer(2)], near: [offer(9, { match: "near" })] });
  assert.deepEqual(boxes.map(({ checked, disabled }) => [checked, disabled]), [[true, false], [false, false], [false, false]]);
  assert.match(boxes[2].label, /iPad 9, Shop A/);
  const links = [...html.matchAll(/<a [^>]*href="https:\/\/shop\.example[^>]*>.*?<\/a>/g)].map(([link]) => link);
  assert.equal(links.length, 3);
  for (const link of links) assert.doesNotMatch(link, /<input|<label/);
  for (const [label] of html.matchAll(/<label.*?<\/label>/g)) assert.doesNotMatch(label, /<a /);
});

test("one of two listings with the same url is ticked by its price", async () => {
  const url = "https://shop.example/same";
  const { boxes } = await reportScreen({ reportId: "aaaaaaaaaaaa", picks: [picked(2, undefined, { url })], exact: [offer(1, { url }), offer(2, { url })] });
  assert.deepEqual(boxes.map(({ checked }) => checked), [false, true]);
});

test("the report says that no price was found only when none was found", async () => {
  const nothing = /үнийн хүрээ олдсонгүй/;
  const pricesFound = /Дэлгүүрийн үнэ олдлоо/;
  const range = { exact: [offer(1), offer(2)], low: 1, median: 2, high: 2 };
  const noAsk = (await reportScreen(range)).html;
  assert.match(noAsk, pricesFound);
  assert.match(noAsk, /Зарын үнийг оруулж хайвал/);
  assert.doesNotMatch(noAsk, nothing);
  assert.doesNotMatch(noAsk, /Нэмэлт мэдээлэл хэрэгтэй/);
  for (const targetPrice of [null, 5]) {
    const { html } = await reportScreen({ targetPrice });
    assert.match(html, nothing);
    assert.doesNotMatch(html, pricesFound);
  }
  const judged = (await reportScreen({ ...range, targetPrice: 2, verdict: "fair" })).html;
  assert.match(judged, /Боломжийн үнэ/);
  assert.doesNotMatch(judged, pricesFound);
});

test("the report marks a used offer, and no other", async () => {
  const { html } = await reportScreen({ reportId: "aaaaaaaaaaaa", exact: [offer(3), offer(4, { title: "iPad unused" })], near: [offer(1, { title: "iPad 9 Used", match: "near" }), offer(2, { match: "near" })] });
  const rows = [...html.matchAll(/<a [^>]*href="https:\/\/shop\.example.*?<\/a>/g)].map(([row]) => row);
  assert.deepEqual(rows.map((row) => />Хуучин</.test(row)), [false, false, true, false]);
  assert.deepEqual(rows.map((row) => />Хамгийн хямд</.test(row)), [true, false, false, false]);
});

test("with 4 picks only the ticked listings can change", async () => {
  const { boxes } = await reportScreen({ reportId: "aaaaaaaaaaaa", picks: [picked(1), ...[5, 6, 7].map((price) => picked(price, "bbbbbbbbbbbb"))], exact: [offer(1), offer(2)], near: [offer(3)] });
  assert.deepEqual(boxes.map(({ checked, disabled }) => [checked, disabled]), [[true, false], [false, true], [false, true]]);
});

test("a report that was not saved has its checkboxes off and says why once", async () => {
  const { html, boxes } = await reportScreen({ reportId: "", exact: [offer(1)], near: [offer(2)] });
  assert.ok(boxes.length === 2 && boxes.every(({ disabled, note }) => disabled && html.includes(`id="${note}"`)));
  assert.equal(html.match(/хадгалагдаагүй тул/g).length, 1);
});

test("the compare bar shows the picks, and compares from 2", async () => {
  const [{ createElement }, { renderToStaticMarkup }, { CompareBar }] = await Promise.all([import("react"), import("react-dom/server"), import("../app/components/compare-bar.tsx")]);
  const bar = (picks) => renderToStaticMarkup(createElement(CompareBar, { picks }));
  const compareButton = (html) => html.match(/<button(?:(?!<button).)*Харьцуулах<\/span><\/button>/)[0];
  assert.doesNotMatch(bar([]), /<button|<section/);
  const one = bar([picked(1, undefined, { title: "<script>alert(1)</script>" })]);
  assert.match(compareButton(one), /\sdisabled=""/);
  assert.match(one, /role="status">1 бараа сонгосон\. [^<]*дахиад 1 бараа/);
  assert.doesNotMatch(one, /<script>/);
  const two = bar([picked(1), picked(2)]);
  assert.doesNotMatch(compareButton(two), /\sdisabled=""/);
  assert.equal(two.match(/aria-label="Хасах: iPad \d, Shop A"/g).length, 2);
  assert.match(bar([1, 2, 3, 4].map((price) => picked(price))), /Дээд тал нь 4 бараа/);
});

test("a wrong pick has its error text on its own line, so that a phone of 360 px shows the whole price", async () => {
  const [{ createElement }, { renderToStaticMarkup }, { PickList }, { pickKey }] = await Promise.all([import("react"), import("react-dom/server"), import("../app/components/compare-bar.tsx"), import("../lib/compare-picks.ts")]);
  const picks = [picked(1, undefined, { title: "iPad 9 Used" }), picked(2)];
  const html = renderToStaticMarkup(createElement(PickList, { picks, wrong: [pickKey(picks[0])] }));
  // The line that is cut at its end: from its opening tag to the price.
  const priceLines = [...html.matchAll(/<span class="[^"]*\btruncate\b[^"]*">.*?₮/g)].map(([line]) => line);
  assert.equal(priceLines.length, 2);
  assert.match(priceLines[0], />Хуучин</);
  for (const line of priceLines) assert.doesNotMatch(line, /шалгана уу/);
  assert.equal(html.match(/<span class="block [^"]*text-destructive[^"]*">Энэ барааг шалгана уу<\/span>/g)?.length, 1);
});

test("the picks and the results of a search by name mark a used offer", async () => {
  const [{ createElement }, { renderToStaticMarkup }, { CompareBar }, { AddPanel }] = await Promise.all([import("react"), import("react-dom/server"), import("../app/components/compare-bar.tsx"), import("../app/components/compare-add-panel.tsx")]);
  const marked = (html) => [...html.matchAll(/<li.*?<\/li>/g)].map(([row]) => />Хуучин</.test(row));
  assert.deepEqual(marked(renderToStaticMarkup(createElement(CompareBar, { picks: [picked(1, undefined, { title: "iPad 9 Used" }), picked(2)] }))), [true, false]);
  const found = { reportId: "aaaaaaaaaaaa", query: "iPad 9", shops: 1, silent: 0, items: [{ ...offer(2), near: false, soldOut: false }, { ...offer(1, { title: "iPad 9 /USED/" }), near: true, soldOut: false }] };
  assert.deepEqual(marked(renderToStaticMarkup(createElement(AddPanel, { id: "panel", name: "", search: { busy: false, error: "", found, showAll: false }, picks: [], inputRef: null }))), [false, true]);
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

test("on a narrow phone the notes under the prices wrap, and the price of a shop is below its name", async () => {
  const { html } = await reportScreen({ reportId: "aaaaaaaaaaaa", low: 1, median: 2, high: 3, exact: [offer(1)], near: [] });
  const note = html.match(/<small class="([^"]*)">Зөвхөн яг ижил үзүүлэлтээр/)[1].split(" ");
  assert.ok(!note.includes("truncate") && note.includes("sm:truncate"));
  const row = html.match(/<a [^>]*href="https:\/\/shop\.example.*?<\/a>/)[0];
  const price = row.match(/<strong class="([^"]*)"/)[1].split(" ");
  assert.ok(price.includes("max-[360px]:row-start-2") && price.includes("max-[360px]:col-start-2"));
  // `max-[360px]` is "narrower than 360", so together with `min-[360px]` it leaves no width without a rule.
  assert.ok(price.includes("min-[360px]:max-sm:row-start-1"));
  assert.doesNotMatch(row, /max-\[359px\]/);
  // Tailwind writes the `max-sm` rules last, so one without a lower limit wins under 360 px too and puts the texts on top of each other.
  for (const [, classes] of row.matchAll(/class="([^"]*)"/g)) {
    const places = (range) => classes.split(" ").filter((name) => name.startsWith(`${range}:`)).map((name) => name.slice(range.length + 1).replace(/-\d+$/, ""));
    assert.deepEqual(places("max-[360px]").filter((place) => places("max-sm").includes(place)), [], classes);
  }
  assert.match(row, /max-\[360px\]:row-start-3[^>]*>[^<]*iPad/);
});

test("the close button of the add panel stays inside the panel", async () => {
  const [{ createElement }, { renderToStaticMarkup }, { AddPanel }] = await Promise.all([import("react"), import("react-dom/server"), import("../app/components/compare-add-panel.tsx")]);
  const html = renderToStaticMarkup(createElement(AddPanel, { id: "panel", search: { name: "", busy: false }, picks: [], inputRef: null }));
  assert.doesNotMatch(html.match(/<button[^>]*aria-label="Нэрээр нэмэх хэсгийг хаах"[^>]*>/)[0], /[" ]-m[rx]-/);
});

test("the name box of the add panel has a label, and an example that fits a 320 px phone", async () => {
  const [{ createElement }, { renderToStaticMarkup }, { AddPanel }] = await Promise.all([import("react"), import("react-dom/server"), import("../app/components/compare-add-panel.tsx")]);
  const html = renderToStaticMarkup(createElement(AddPanel, { id: "panel", search: { name: "", busy: false }, picks: [], inputRef: null }));
  const input = html.match(/<input[^>]*>/)[0];
  assert.match(html, new RegExp(`<label[^>]* for="${input.match(/ id="([^"]+)"/)[1]}"[^>]*>Нэмэх барааны нэр</label>`));
  // Measured in the browser: at 320 px "Жишээ: iPad Air" (15 characters) has room, "Samsung Galaxy Tab S10" (22) was cut.
  const example = input.match(/ placeholder="([^"]+)"/)[1];
  assert.ok(example.length <= 15, example);
});

/** The report screen as a visitor gets it: `showNear` is null until they press the block. */
async function savedScreen(report, showNear = null) {
  const [{ createElement }, { renderToStaticMarkup }, { ReportView }] = await Promise.all([import("react"), import("react-dom/server"), import("../app/components/report-view.tsx")]);
  const html = renderToStaticMarkup(createElement(ReportView, { report, reportId: "aaaaaaaaaaaa", sourceStats: { checked: 0, reached: 0, blocked: 0, unreadable: 0 }, copied: false, showNear, leads: [], picks: [] }));
  return { html, open: /aria-expanded="true" aria-controls="near-match-results"/.test(html), says: /Шинэ бараа олдсонгүй, хуучин нь байна/.test(html), old: /Баталгаатай, яг ижил бараа олдсонгүй/.test(html) };
}

const savedReport = ({ exact = [], near = [], sources }) => ({ query: "iPad", targetPrice: null, listingUrl: null, verdict: "insufficient", median: null, low: null, high: null, exact, near, sources, checkedAt: "2027-01-01T05:00:00.000Z" });
const shop = (...listings) => ({ seller: "Shop A", searchUrl: "https://shop.example/search", state: "found", listings });
const usedReport = (extra = {}, found = {}) => {
  const used = offer(1, { title: "iPad 9 Used", ...extra });
  return savedReport({ near: [{ ...used, match: "near" }], sources: [shop({ ...used, ...found })] });
};

test("a report with used offers only says so and starts with the block open", async () => {
  const screen = await savedScreen(usedReport());
  assert.deepEqual([screen.open, screen.says, screen.old], [true, true, false]);
  assert.match(screen.html, /Хуучин санал доорх «Төстэй бараа» хэсэгт байна\. Үнийн дүгнэлтэд ороогүй\./);
  assert.match(screen.html, /href="https:\/\/shop\.example\/1"/);
  const closed = await savedScreen(usedReport(), false);
  assert.deepEqual([closed.open, closed.says], [false, true]);
});

test("every other report starts with the block closed and the old text", async () => {
  const fresh = offer(2);
  const used = offer(1, { title: "iPad 9 Used" });
  const cases = [
    ["sold out", usedReport({ stock: "out_of_stock" }), true],
    ["the shop search called it near", usedReport({}, { match: "near" }), true],
    ["no used offer", savedReport({ near: [offer(2, { match: "near" })], sources: [shop(offer(2, { match: "near" }))] }), true],
    ["an exact new offer", savedReport({ exact: [fresh], near: [{ ...used, match: "near" }], sources: [shop(fresh, used)] }), false],
  ];
  for (const [name, report, old] of cases) {
    const screen = await savedScreen(report);
    assert.deepEqual([screen.open, screen.says, screen.old], [false, false, old], name);
  }
  assert.equal((await savedScreen(cases[2][1], true)).open, true);
});

test("a saved report with broken or missing sources is still shown", async () => {
  for (const sources of [undefined, null, "x", [null], [{ state: "found" }]]) {
    const screen = await savedScreen({ ...usedReport(), sources });
    assert.deepEqual([screen.open, screen.says, screen.old], [false, false, true], JSON.stringify(sources));
  }
});
