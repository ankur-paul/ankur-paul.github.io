import { describe, expect, it } from "vitest";
import { rank } from "@/lib/eligibility/rank";
import type { Profile } from "@/lib/schema/profile";
import { scheme } from "./helpers";

const profile: Profile = { age: 30, gender: "female" };

describe("rank", () => {
  it("drops not_eligible schemes", () => {
    const ranked = rank(profile, [scheme("men-only", { gender: ["male"] }), scheme("anyone")]);
    expect(ranked.map((r) => r.scheme.slug)).toEqual(["anyone"]);
  });

  it("orders eligible > likely > need_info", () => {
    const ranked = rank(profile, [
      scheme("need-info", { bpl: true, area: ["rural"], socialCategory: ["SC"] }),
      scheme("likely", { gender: ["female"], bpl: true }),
      scheme("eligible", { age: { min: 18 } }),
    ]);
    expect(ranked.map((r) => [r.scheme.slug, r.status])).toEqual([
      ["eligible", "eligible"],
      ["likely", "likely"],
      ["need-info", "need_info"],
    ]);
  });

  it("puts schemes with more stated rules first within a status", () => {
    const ranked = rank(profile, [
      scheme("one-rule", { age: { min: 18 } }),
      scheme("no-rules"),
      scheme("two-rules", { age: { min: 18 }, gender: ["female"] }),
    ]);
    expect(ranked.map((r) => r.scheme.slug)).toEqual(["two-rules", "one-rule", "no-rules"]);
  });

  it("breaks remaining ties by slug", () => {
    const ranked = rank(profile, [scheme("c"), scheme("a"), scheme("b")]);
    expect(ranked.map((r) => r.scheme.slug)).toEqual(["a", "b", "c"]);
  });

  it("carries the match result for each scheme", () => {
    const [only] = rank(profile, [scheme("s", { gender: ["female"], bpl: true })]);
    expect(only).toEqual({
      scheme: scheme("s", { gender: ["female"], bpl: true }),
      status: "likely",
      checks: [
        { field: "gender", ok: true },
        { field: "bpl", ok: null },
      ],
      missing: ["bpl"],
    });
  });

  it("does not reorder the input array", () => {
    const schemes = [scheme("b"), scheme("a")];
    rank(profile, schemes);
    expect(schemes.map((s) => s.slug)).toEqual(["b", "a"]);
  });

  it("returns an empty list for no schemes", () => {
    expect(rank(profile, [])).toEqual([]);
  });
});
