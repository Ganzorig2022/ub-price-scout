/**
 * Hourly budgets kept in the `scan_limits` D1 table.
 *
 * Two counters per scope: one for the calling client (hashed IP) and one global
 * ceiling. The client is counted first, and only a request inside the client's
 * own allowance adds to the global counter: refused requests cost the other
 * visitors nothing, so one visitor cannot lock everyone out.
 *
 * The client key is a salted SHA-256 of the IP, never the raw address. An IPv6
 * address counts by its first 64 bits, because one home connection has all of them.
 * Rows older than the previous hour are pruned on every call so the table stays small.
 * The salt stops casual reading of the table; against a full IPv4 rainbow table it
 * only helps when LIMIT_SALT is set as a Workers secret. Only Cloudflare's own
 * cf-connecting-ip header is trusted; anything the client can write is ignored.
 */
const HOUR_MS = 3_600_000;
const KEY_SALT = "ub-price-scout-limits-v1";

export type BudgetState = "allowed" | "limited" | "unavailable";

/** The part of an address that stands for one visitor. IPv4, and text that is no address, stays as it is. */
function visitorAddress(ip: string): string {
  if (!/^[\da-f.]*:[\da-f:.]*$/i.test(ip)) return ip;
  let address: string;
  try {
    // The URL parser checks an IPv6 address and writes each one in a single form: lower case, no leading zeros, hex only.
    address = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  } catch {
    return ip;
  }
  const mapped = /^::ffff:([\da-f]+):([\da-f]+)$/.exec(address);
  if (mapped) return mapped.slice(1).map((group) => parseInt(group, 16)).flatMap((group) => [group >> 8, group & 255]).join(".");
  const [left, right] = address.split("::").map((side) => side.split(":").filter(Boolean));
  const groups = right ? [...left, ...Array<string>(8 - left.length - right.length).fill("0"), ...right] : left;
  return `${groups.slice(0, 4).join(":")}::/64`;
}

/** Stable, non-reversible client id for one request. Falls back to a shared key when no IP is known. */
export async function clientFingerprint(request: Request, salt = KEY_SALT): Promise<string> {
  const ip = request.headers.get("cf-connecting-ip") ?? "";
  if (!ip) return "anonymous";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${visitorAddress(ip)}`));
  return [...new Uint8Array(digest).slice(0, 12)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function hourBucket(now = Date.now()) {
  return Math.floor(now / HOUR_MS);
}

const COUNT_ONE = `
  ON CONFLICT(fingerprint) DO UPDATE SET
    bucket = excluded.bucket,
    count = CASE WHEN scan_limits.bucket = excluded.bucket THEN scan_limits.count + 1 ELSE 1 END
  RETURNING count`;
const COUNT_CLIENT = `INSERT INTO scan_limits (fingerprint, bucket, count) VALUES (?, ?, 1) ${COUNT_ONE}`;
/** Runs after COUNT_CLIENT in the same transaction. No row when the client is over its own limit. */
const COUNT_GLOBAL = `
  INSERT INTO scan_limits (fingerprint, bucket, count)
  SELECT ?, ?, 1 WHERE (SELECT count FROM scan_limits WHERE fingerprint = ? AND bucket = ?) <= ? ${COUNT_ONE}`;

/**
 * Spend one unit of `scope` for this client. "limited" when either the client's
 * own hourly allowance or the global ceiling is exhausted.
 */
export async function consumeHourlyBudget(request: Request, scope: string, perClientMax: number, globalMax: number): Promise<BudgetState> {
  try {
    const { env } = await import("cloudflare:workers");
    const bucket = hourBucket();
    const client = `${scope}:client:${await clientFingerprint(request, (env as { LIMIT_SALT?: string }).LIMIT_SALT || KEY_SALT)}`;
    const [, clientRow, globalRow] = await env.DB.batch([
      env.DB.prepare("DELETE FROM scan_limits WHERE bucket < ?").bind(bucket - 1),
      env.DB.prepare(COUNT_CLIENT).bind(client, bucket),
      env.DB.prepare(COUNT_GLOBAL).bind(`${scope}:global`, bucket, client, bucket, perClientMax),
    ]);
    const clientCount = (clientRow.results?.[0] as { count?: number } | undefined)?.count;
    const globalCount = (globalRow.results?.[0] as { count?: number } | undefined)?.count;
    // A missing RETURNING row is an anomaly, never a free pass: fail closed as "unavailable".
    // Only a client over its own limit has no global row.
    if (typeof clientCount !== "number") throw new Error("rate limit upsert returned no count");
    if (clientCount > perClientMax) return "limited";
    if (typeof globalCount !== "number") throw new Error("rate limit upsert returned no count");
    return globalCount <= globalMax ? "allowed" : "limited";
  } catch (error) {
    const local = new URL(request.url).hostname === "localhost";
    console.error("rate limit unavailable", { scope, local, error: error instanceof Error ? error.message : String(error) });
    return local ? "allowed" : "unavailable";
  }
}
