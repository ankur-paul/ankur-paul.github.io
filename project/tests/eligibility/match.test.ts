import { describe, expect, it } from "vitest";
import { match } from "@/lib/eligibility/match";
import type { Profile, ProfileField } from "@/lib/schema/profile";
import type { Eligibility } from "@/lib/schema/scheme";
import { scheme } from "./helpers";

function check(eligibility: Eligibility, profile: Profile) {
  return match(profile, scheme("s", eligibility));
}

/** One rule, the profile field it reads, a value that passes and a value that fails. */
const RULES: { name: string; rule: Eligibility; field: ProfileField; pass: Profile; fail: Profile }[] = [
  { name: "age.min", rule: { age: { min: 18 } }, field: "age", pass: { age: 30 }, fail: { age: 17 } },
  { name: "age.max", rule: { age: { max: 40 } }, field: "age", pass: { age: 30 }, fail: { age: 41 } },
  { name: "gender", rule: { gender: ["female"] }, field: "gender", pass: { gender: "female" }, fail: { gender: "male" } },
  {
    name: "socialCategory",
    rule: { socialCategory: ["SC", "ST"] },
    field: "socialCategory",
    pass: { socialCategory: "ST" },
    fail: { socialCategory: "General" },
  },
  { name: "area", rule: { area: ["rural"] }, field: "area", pass: { area: "rural" }, fail: { area: "urban" } },
  {
    name: "maritalStatus",
    rule: { maritalStatus: ["widow", "divorcee"] },
    field: "maritalStatus",
    pass: { maritalStatus: "widow" },
    fail: { maritalStatus: "married" },
  },
  {
    name: "maxAnnualFamilyIncome",
    rule: { maxAnnualFamilyIncome: 250000 },
    field: "annualFamilyIncome",
    pass: { annualFamilyIncome: 100000 },
    fail: { annualFamilyIncome: 250001 },
  },
  {
    name: "occupation",
    rule: { occupation: ["farmer", "labourer"] },
    field: "occupation",
    pass: { occupation: "labourer" },
    fail: { occupation: "student" },
  },
  {
    name: "education",
    rule: { education: ["class-10", "class-12"] },
    field: "education",
    pass: { education: "class-12" },
    fail: { education: "pg" },
  },
  {
    name: "punjabDomicile",
    rule: { punjabDomicile: true },
    field: "punjabDomicile",
    pass: { punjabDomicile: true },
    fail: { punjabDomicile: false },
  },
  { name: "bpl", rule: { bpl: true }, field: "bpl", pass: { bpl: true }, fail: { bpl: false } },
  {
    name: "minDisabilityPercent",
    rule: { minDisabilityPercent: 40 },
    field: "disabilityPercent",
    pass: { disabilityPercent: 60 },
    fail: { disabilityPercent: 39 },
  },
  {
    name: "maxLandholdingAcres",
    rule: { maxLandholdingAcres: 5 },
    field: "landholdingAcres",
    pass: { landholdingAcres: 2.5 },
    fail: { landholdingAcres: 5.5 },
  },
];

describe("match: each rule", () => {
  for (const { name, rule, field, pass, fail } of RULES) {
    describe(name, () => {
      it("passes", () => {
        expect(check(rule, pass)).toEqual({ status: "eligible", checks: [{ field, ok: true }], missing: [] });
      });

      it("fails", () => {
        expect(check(rule, fail)).toEqual({ status: "not_eligible", checks: [{ field, ok: false }], missing: [] });
      });

      it("is unknown when the profile lacks the field", () => {
        expect(check(rule, {})).toEqual({ status: "likely", checks: [{ field, ok: null }], missing: [field] });
      });
    });
  }
});

describe("match: boundaries are inclusive", () => {
  it.each([
    ["age = min", { age: { min: 18, max: 40 } }, { age: 18 }],
    ["age = max", { age: { min: 18, max: 40 } }, { age: 40 }],
    ["income = max", { maxAnnualFamilyIncome: 250000 }, { annualFamilyIncome: 250000 }],
    ["disability = min", { minDisabilityPercent: 40 }, { disabilityPercent: 40 }],
    ["land = max", { maxLandholdingAcres: 5 }, { landholdingAcres: 5 }],
  ] as [string, Eligibility, Profile][])("%s passes", (_, rule, profile) => {
    expect(check(rule, profile).status).toBe("eligible");
  });

  it("checks age once, against both bounds", () => {
    expect(check({ age: { min: 18, max: 40 } }, { age: 41 }).checks).toEqual([{ field: "age", ok: false }]);
    expect(check({ age: { min: 18, max: 40 } }, { age: 17 }).checks).toEqual([{ field: "age", ok: false }]);
  });

  it("treats a zero value as known, not missing", () => {
    expect(check({ maxAnnualFamilyIncome: 100000 }, { annualFamilyIncome: 0 }).status).toBe("eligible");
    expect(check({ maxLandholdingAcres: 2 }, { landholdingAcres: 0 }).status).toBe("eligible");
  });
});

describe("match: occupation and education ignore case", () => {
  it("matches across case", () => {
    expect(check({ occupation: ["Farmer"] }, { occupation: "FARMER" }).status).toBe("eligible");
    expect(check({ education: ["class-10"] }, { education: "Class-10" }).status).toBe("eligible");
  });
});

describe("match: unstated rules never exclude", () => {
  it("a scheme with no rules is eligible for anyone, even an empty profile", () => {
    expect(check({}, {})).toEqual({ status: "eligible", checks: [], missing: [] });
    expect(check({}, { age: 90, gender: "male", bpl: false }).status).toBe("eligible");
  });

  it("only checks the rules the scheme states", () => {
    const result = check({ gender: ["female"] }, { gender: "female", age: 5, socialCategory: "General" });
    expect(result.checks).toEqual([{ field: "gender", ok: true }]);
    expect(result.status).toBe("eligible");
  });

  it("punjabDomicile: false and bpl: false are not requirements", () => {
    expect(check({ punjabDomicile: false, bpl: false }, { punjabDomicile: false, bpl: false })).toEqual({
      status: "eligible",
      checks: [],
      missing: [],
    });
  });

  it("an age rule with no bounds is not checked", () => {
    expect(check({ age: {} }, {}).checks).toEqual([]);
  });

  it("notes are never checked", () => {
    expect(check({ notes: "Must be a resident for 3 years" }, {}).status).toBe("eligible");
  });
});

describe("match: status by count of missing fields", () => {
  const threeRules: Eligibility = { age: { min: 18 }, gender: ["female"], maxAnnualFamilyIncome: 200000 };

  it("1 missing is likely", () => {
    const result = check(threeRules, { age: 30, gender: "female" });
    expect(result.status).toBe("likely");
    expect(result.missing).toEqual(["annualFamilyIncome"]);
  });

  it("2 missing is likely", () => {
    expect(check(threeRules, { age: 30 }).status).toBe("likely");
  });

  it("an empty profile against 3 rules is need_info", () => {
    const result = check(threeRules, {});
    expect(result.status).toBe("need_info");
    expect(result.missing).toEqual(["age", "gender", "annualFamilyIncome"]);
  });

  it("an empty profile against 2 rules is likely", () => {
    expect(check({ age: { min: 18 }, bpl: true }, {}).status).toBe("likely");
  });

  it("one failure beats any number of unknowns", () => {
    const result = check({ ...threeRules, area: ["rural"] }, { area: "urban" });
    expect(result.status).toBe("not_eligible");
    expect(result.missing).toEqual(["age", "gender", "annualFamilyIncome"]);
  });
});

describe("match: a full scheme", () => {
  it("lists a check per stated rule", () => {
    const result = check(
      {
        socialCategory: ["SC"],
        maxAnnualFamilyIncome: 250000,
        occupation: ["student"],
        education: ["class-10"],
        punjabDomicile: true,
        age: { min: 15 },
      },
      { socialCategory: "SC", occupation: "student", age: 17 },
    );
    expect(result.status).toBe("need_info");
    expect(result.checks).toHaveLength(6);
    expect([...result.missing].sort()).toEqual(["annualFamilyIncome", "education", "punjabDomicile"]);
  });
});
