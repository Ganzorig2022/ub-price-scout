// One visitor must never lock out the others. The real SQL runs on SQLite in memory with the real migrations.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

// The limiter imports the D1 binding from "cloudflare:workers", which Node does not have.
const bindings = (globalThis.__rateLimitBindings = {});
register(`data:text/javascript,${encodeURIComponent(`
  export const resolve = (name, context, next) => name === "cloudflare:workers" ? { url: "data:text/javascript,export const env = globalThis.__rateLimitBindings", shortCircuit: true } : next(name, context);
`)}`);
const { clientFingerprint, consumeHourlyBudget } = await import("../../lib/rate-limit.ts");

const DRIZZLE = new URL("../../drizzle/", import.meta.url);
const HOUR_MS = 3_600_000;
const START = HOUR_MS * 500_000;

/** A new database for one test, at the start of an hour. A batch is one transaction, as in D1. */
function setUp(t) {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync(DRIZZLE).filter((name) => name.endsWith(".sql")).sort()) db.exec(readFileSync(new URL(file, DRIZZLE), "utf8"));
  const prepare = (sql, values = []) => ({ bind: (...bound) => prepare(sql, bound), all: () => ({ results: db.prepare(sql).all(...values) }) });
  const batches = [];
  bindings.DB = {
    prepare,
    batch: async (statements) => {
      batches.push(statements.length);
      db.exec("BEGIN");
      try {
        const results = statements.map((statement) => statement.all());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
  t.mock.timers.enable({ apis: ["Date"], now: START });
  t.after(() => db.close());
  return { db, batches, siteCount: () => db.prepare("SELECT count FROM scan_limits WHERE fingerprint = 'compare:global'").get()?.count };
}

const from = (ip, url = "https://shop.example/api/compare") => new Request(url, { headers: { "cf-connecting-ip": ip } });
const ask = (ip, perClient = 30, site = 600) => consumeHourlyBudget(from(ip), "compare", perClient, site);
/** How often each answer came back. */
async function tally(ips) {
  const counts = {};
  for (const ip of ips) {
    const state = await ask(ip);
    counts[state] = (counts[state] ?? 0) + 1;
  }
  return counts;
}
const many = (length, ip) => Array.from({ length }, (_, index) => ip(index));

test("600 requests of one visitor use 30 of the site-wide limit, and the next visitor is allowed", async (t) => {
  const { siteCount, batches } = setUp(t);
  assert.deepEqual(await tally(many(600, () => "203.0.113.7")), { allowed: 30, limited: 570 });
  assert.equal(await ask("203.0.113.8"), "allowed");
  assert.equal(siteCount(), 31);
  assert.equal(batches.length, 601, "one round trip for each request");
});

test("600 addresses of one IPv6 /64 are one visitor", async (t) => {
  const { siteCount } = setUp(t);
  assert.deepEqual(await tally(many(600, (index) => `2001:db8:0:1::${(index + 1).toString(16)}`)), { allowed: 30, limited: 570 });
  assert.equal(await ask("2001:db8:0:2::1"), "allowed");
  assert.equal(siteCount(), 31);
});

test("the site-wide limit still stops many different visitors", async (t) => {
  setUp(t);
  const visitors = many(601, (index) => `2001:db8:${index.toString(16)}::1`);
  assert.deepEqual(await tally(visitors), { allowed: 600, limited: 1 });
});

test("a visitor at exactly the limit is allowed, and the next request is not", async (t) => {
  setUp(t);
  assert.deepEqual([await ask("203.0.113.7", 2), await ask("203.0.113.7", 2), await ask("203.0.113.7", 2)], ["allowed", "allowed", "limited"]);
});

test("a new hour starts both counters again", async (t) => {
  const { siteCount } = setUp(t);
  for (const ip of ["203.0.113.7", "203.0.113.8"]) assert.equal(await ask(ip, 1, 2), "allowed");
  assert.equal(await ask("203.0.113.7", 1, 2), "limited", "the visitor's own limit");
  assert.equal(await ask("203.0.113.9", 1, 2), "limited", "the site-wide limit");
  t.mock.timers.setTime(START + HOUR_MS - 1);
  assert.equal(await ask("203.0.113.10", 1, 2), "limited", "the last moment of the hour");
  t.mock.timers.setTime(START + HOUR_MS);
  assert.equal(await ask("203.0.113.7", 1, 2), "allowed");
  assert.equal(siteCount(), 1);
  assert.equal(await ask("203.0.113.7", 1, 2), "limited");
  assert.equal(await ask("203.0.113.8", 1, 2), "allowed");
  assert.equal(await ask("203.0.113.9", 1, 2), "limited");
});

test("a missing count is unavailable, unless the visitor is over the limit", async (t) => {
  setUp(t);
  const log = t.mock.method(console, "error", () => {});
  const answer = (client, site) => {
    bindings.DB.batch = async () => [{ results: [] }, { results: client }, { results: site }];
    return ask("203.0.113.7");
  };
  assert.equal(await answer([], []), "unavailable");
  assert.equal(await answer([], [{ count: 1 }]), "unavailable");
  assert.equal(await answer([{ count: 30 }], []), "unavailable");
  assert.equal(log.mock.callCount(), 3);
  assert.equal(await answer([{ count: 31 }], []), "limited");
  assert.equal(log.mock.callCount(), 3, "a refused visitor is no error");
  bindings.DB.batch = async () => { throw new Error("D1 is down"); };
  assert.equal(await ask("203.0.113.7"), "unavailable");
  assert.equal(await consumeHourlyBudget(from("203.0.113.7", "http://localhost/api/compare"), "compare", 30, 600), "allowed");
});

test("the visitor key: IPv4 as before, IPv6 by its first 64 bits", async () => {
  const key = (ip) => clientFingerprint(from(ip));
  const hashOf = (text) => createHash("sha256").update(`ub-price-scout-limits-v1:${text}`).digest("hex").slice(0, 24);
  assert.equal(await key("203.0.113.7"), hashOf("203.0.113.7"));

  const home = await key("2001:db8::1");
  for (const same of ["2001:db8::", "2001:DB8::ffff", "2001:0db8:0000:0000:0000:0000:0000:0001", "2001:db8:0:0:1:2:3:4", "2001:db8::1:2:3:4", "2001:db8::203.0.113.7"]) assert.equal(await key(same), home, same);
  for (const other of ["2001:db8:0:1::1", "2001:db8:1::1", "2001:db8::1:0:0:0:1", "2001:db9::1"]) assert.notEqual(await key(other), home, other);
  // The "::" can stand before, inside or after the first 64 bits.
  assert.equal(await key("2001::3:4:5:6:7"), await key("2001:0:0:3:ffff::"));
  assert.equal(await key("::1:2:3:4:5:6"), await key("0:0:1:2::"));

  for (const mapped of ["::ffff:203.0.113.7", "::FFFF:203.0.113.7", "::ffff:cb00:7107", "0:0:0:0:0:ffff:203.0.113.7"]) assert.equal(await key(mapped), await key("203.0.113.7"), mapped);
  assert.equal(await key("::ffff:0.0.0.5"), await key("0.0.0.5"));

  for (const text of ["unknown", "2001:db8:::1", "2001:db8::1::2", "1:2:3", "12345::", "fe80::1%en0", "::1]/x", ":", "203.0.113.7:443"]) assert.equal(await key(text), hashOf(text), text);
});
