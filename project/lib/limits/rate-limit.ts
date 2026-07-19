// Per-IP rate limit for /api/chat: 30 messages per hashed IP per clock hour. PLAN.md §9, §3.3.
import { createHash } from "node:crypto";
import { sql } from "@/lib/db/client";

export const RATE_LIMIT = 30;

/** Counts one request for an IP hash in the current hourly window and returns the window's new count. */
export type RateStore = { increment(ipHash: string): Promise<number> };

/** The IP is only ever stored as this salted hash, and only in `rate_limits`. */
export function hashIp(ip: string): string {
  return createHash("sha256")
    .update((process.env.IP_HASH_SALT ?? "") + ip)
    .digest("hex");
}

export const dbStore: RateStore = {
  async increment(ipHash) {
    const rows = await sql`
      insert into rate_limits (ip_hash, window_start, count)
      values (${ipHash}, date_trunc('hour', now()), 1)
      on conflict (ip_hash, window_start) do update set count = rate_limits.count + 1
      returning count`;
    return Number(rows[0].count);
  },
};

/** Counts this request, then says whether it is within the limit. Blocked requests count too. */
export async function checkAndCount(
  ipHash: string,
  store: RateStore = dbStore,
): Promise<{ allowed: boolean; remaining: number }> {
  const count = await store.increment(ipHash);
  return { allowed: count <= RATE_LIMIT, remaining: Math.max(0, RATE_LIMIT - count) };
}
