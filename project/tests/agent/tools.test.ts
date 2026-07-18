import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentEvent, ToolCtx } from "@/lib/agent/types";
import type { Profile } from "@/lib/schema/profile";
import type { Scheme } from "@/lib/schema/scheme";
import { scheme } from "../eligibility/helpers";

const searchChunks = vi.fn();
vi.mock("@/lib/retrieval/search", () => ({ searchChunks: (...a: unknown[]) => searchChunks(...a) }));

const { checkDocuments, findSchemes, getScheme, searchSchemeInfo, updateProfile } = await import("@/lib/agent/tools");
const { oneLine, TOP_N } = await import("@/lib/agent/tools/find-schemes");

function makeCtx(profile: Profile = {}, schemes: Scheme[] = []) {
  const events: AgentEvent[] = [];
  const ctx: ToolCtx = { profile, lang: "en", emit: (e) => events.push(e), schemes: async () => schemes };
  return { ctx, events };
}

beforeEach(() => searchChunks.mockReset());

describe("update_profile", () => {
  it("merges new fields over the profile and emits it", async () => {
    const { ctx, events } = makeCtx({ age: 19, district: "Ludhiana" });
    const out = await updateProfile.run({ socialCategory: "SC", age: 20 }, ctx);
    const merged = { age: 20, district: "Ludhiana", socialCategory: "SC" };
    expect(out).toEqual(merged);
    expect(ctx.profile).toEqual(merged);
    expect(events).toEqual([{ type: "profile", profile: merged }]);
  });

  it("removes the fields listed in clear", async () => {
    const { ctx, events } = makeCtx({ age: 19, maritalStatus: "unmarried", punjabDomicile: true });
    const out = await updateProfile.run({ clear: ["maritalStatus", "punjabDomicile"], district: "Moga" }, ctx);
    expect(out).toEqual({ age: 19, district: "Moga" });
    expect(events).toEqual([{ type: "profile", profile: { age: 19, district: "Moga" } }]);
  });

  it("rejects values the profile schema doesn't allow, leaving the profile as it was", async () => {
    const { ctx, events } = makeCtx({ age: 19 });
    await expect(updateProfile.run({ age: 19.5 }, ctx)).rejects.toThrow(/invalid profile/);
    await expect(updateProfile.run({ disabilityPercent: 140 }, ctx)).rejects.toThrow(/invalid profile/);
    expect(ctx.profile).toEqual({ age: 19 });
    expect(events).toEqual([]);
  });

  it("has a tool schema without numeric bounds (Claude's strict mode rejects them)", () => {
    const json = JSON.stringify(updateProfile.def.input.toJSONSchema());
    expect(json).not.toMatch(/minimum|maximum/);
  });
});

describe("find_schemes", () => {
  const schemes = [
    scheme("sc-scholarship", { socialCategory: ["SC"], age: { max: 30 } }),
    scheme("any-student", { education: ["class-12"] }),
    scheme("widow-pension", { maritalStatus: ["widow"], gender: ["female"] }),
    scheme("st-only", { socialCategory: ["ST"] }),
    { ...scheme("farm-loan", { occupation: ["farmer"] }), categories: ["agriculture"] as Scheme["categories"] },
  ];

  it("ranks, leaves out schemes that fail, emits cards and returns details", async () => {
    const { ctx, events } = makeCtx({ age: 19, socialCategory: "SC" }, schemes);
    const out = (await findSchemes.run({}, ctx)) as {
      matches: { slug: string; status: string }[];
      nextQuestions: string[];
    };

    expect(out.matches[0]).toMatchObject({ slug: "sc-scholarship", status: "eligible" });
    expect(out.matches.map((m) => m.slug)).not.toContain("st-only");
    expect(out.matches[0]).toHaveProperty("sourceUrls");
    expect(out.nextQuestions.length).toBeGreaterThan(0);

    expect(events).toHaveLength(1);
    const e = events[0];
    if (e.type !== "schemes") throw new Error("expected a schemes event");
    expect(e.nextQuestions).toEqual(out.nextQuestions);
    expect(e.schemes[0]).toEqual({
      slug: "sc-scholarship",
      name: { en: "sc-scholarship" },
      status: "eligible",
      benefit: "Test benefit.",
      missing: [],
    });
  });

  it("filters by category", async () => {
    const { ctx } = makeCtx({}, schemes);
    const out = (await findSchemes.run({ category: "agriculture" }, ctx)) as { matches: { slug: string }[] };
    expect(out.matches.map((m) => m.slug)).toEqual(["farm-loan"]);
  });

  it(`returns at most ${TOP_N} matches`, async () => {
    const many = Array.from({ length: 10 }, (_, i) => scheme(`s${i}`));
    const { ctx, events } = makeCtx({}, many);
    const out = (await findSchemes.run({}, ctx)) as { totalMatches: number; matches: unknown[] };
    expect(out.totalMatches).toBe(10);
    expect(out.matches).toHaveLength(TOP_N);
    expect(events[0].type === "schemes" && events[0].schemes).toHaveLength(TOP_N);
  });

  it("cuts the benefit to its first sentence", () => {
    expect(oneLine("Rs 5,000 a year.  Paid to the bank account.")).toBe("Rs 5,000 a year.");
    expect(oneLine("A pension of Rs. 3,000 a month. Paid monthly.")).toBe("A pension of Rs. 3,000 a month.");
    expect(oneLine("Up to 2.5 lakh. More.")).toBe("Up to 2.5 lakh.");
    expect(oneLine("x".repeat(300))).toHaveLength(160);
  });
});

describe("search_scheme_info", () => {
  it("passes the query and slug on and keeps only reviewed schemes", async () => {
    searchChunks.mockResolvedValue([
      { slug: "a", section: "documents", content: "Aadhaar", score: 0.8123, sourceUrls: ["https://x.org/a"] },
      { slug: "unreviewed", section: "summary", content: "?", score: 0.7, sourceUrls: [] },
    ]);
    const { ctx } = makeCtx({}, [scheme("a")]);
    const out = await searchSchemeInfo.run({ query: "documents", slug: "a" }, ctx);
    expect(searchChunks).toHaveBeenCalledWith("documents", { slug: "a" });
    expect(out).toEqual({
      results: [{ slug: "a", section: "documents", content: "Aadhaar", score: 0.81, sourceUrls: ["https://x.org/a"] }],
    });
  });

  it("says so when nothing is found", async () => {
    searchChunks.mockResolvedValue([]);
    const { ctx } = makeCtx();
    expect(await searchSchemeInfo.run({ query: "x" }, ctx)).toMatchObject({ results: [], note: expect.any(String) });
  });
});

describe("get_scheme", () => {
  it("returns the full record", async () => {
    const s = scheme("a", { age: { min: 60 } });
    const { ctx } = makeCtx({}, [s]);
    expect(await getScheme.run({ slug: "a" }, ctx)).toMatchObject({ slug: "a", eligibility: { age: { min: 60 } } });
  });

  it("throws a readable error for an unknown slug", async () => {
    const { ctx } = makeCtx({}, [scheme("a")]);
    await expect(getScheme.run({ slug: "nope" }, ctx)).rejects.toThrow(/no scheme with slug "nope"/);
  });
});

describe("check_documents", () => {
  it("marks each required document have or missing, ignoring case, and emits the result", async () => {
    const s: Scheme = {
      ...scheme("a"),
      documents: [
        { name: "Aadhaar card" },
        { name: "Income certificate", note: "From the tehsildar" },
        { name: "Caste certificate" },
      ],
    };
    const { ctx, events } = makeCtx({}, [s]);
    const out = await checkDocuments.run({ slug: "a", have: ["AADHAAR", "my income certificate copy", " "] }, ctx);
    const expected = {
      slug: "a",
      documents: [
        { name: "Aadhaar card", have: true },
        { name: "Income certificate", note: "From the tehsildar", have: true },
        { name: "Caste certificate", have: false },
      ],
      missing: ["Caste certificate"],
    };
    expect(out).toEqual(expected);
    expect(events).toEqual([{ type: "docs", ...expected }]);
  });
});
