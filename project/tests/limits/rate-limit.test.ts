import { describe, expect, it } from "vitest";
import { checkAndCount, hashIp, RATE_LIMIT, type RateStore } from "@/lib/limits/rate-limit";

/** The DB store's behaviour in memory: one counter per IP hash per clock hour of `now()`. */
function memoryStore(now: () => Date): RateStore {
  const counts = new Map<string, number>();
  return {
    async increment(ipHash) {
      const hour = new Date(now());
      hour.setUTCMinutes(0, 0, 0);
      const key = `${ipHash}@${hour.toISOString()}`;
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return count;
    },
  };
}

describe("checkAndCount", () => {
  it("allows 30 messages in an hour and blocks the 31st", async () => {
    const store = memoryStore(() => new Date("2026-11-28T10:05:00Z"));
    for (let i = 1; i <= RATE_LIMIT; i++) {
      expect(await checkAndCount("a", store)).toEqual({ allowed: true, remaining: RATE_LIMIT - i });
    }
    expect(await checkAndCount("a", store)).toEqual({ allowed: false, remaining: 0 });
  });

  it("counts each IP hash separately", async () => {
    const store = memoryStore(() => new Date("2026-11-28T10:05:00Z"));
    for (let i = 0; i <= RATE_LIMIT; i++) await checkAndCount("a", store);
    expect((await checkAndCount("b", store)).allowed).toBe(true);
  });

  it("starts again in the next hourly window", async () => {
    let now = new Date("2026-11-28T10:59:00Z");
    const store = memoryStore(() => now);
    for (let i = 0; i <= RATE_LIMIT; i++) await checkAndCount("a", store);
    expect((await checkAndCount("a", store)).allowed).toBe(false);

    now = new Date("2026-11-28T11:00:00Z");
    expect(await checkAndCount("a", store)).toEqual({ allowed: true, remaining: RATE_LIMIT - 1 });
  });
});

describe("hashIp", () => {
  it("is a stable hex SHA-256 that hides the IP", () => {
    const h = hashIp("203.0.113.7");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).toBe(hashIp("203.0.113.7"));
    expect(h).not.toBe(hashIp("203.0.113.8"));
    expect(h).not.toContain("203.0.113.7");
  });
});
