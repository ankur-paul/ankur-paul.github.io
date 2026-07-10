import { describe, expect, it } from "vitest";
import { nextQuestions } from "@/lib/eligibility/next-questions";
import { rank } from "@/lib/eligibility/rank";
import type { Profile } from "@/lib/schema/profile";
import type { Eligibility } from "@/lib/schema/scheme";
import { scheme } from "./helpers";

function ask(profile: Profile, rules: Eligibility[], limit?: number) {
  const ranked = rank(
    profile,
    rules.map((rule, i) => scheme(`s${i}`, rule)),
  );
  return nextQuestions(profile, ranked, limit);
}

describe("nextQuestions", () => {
  it("picks the missing field shared by the most matches", () => {
    const fields = ask({}, [{ bpl: true }, { bpl: true, area: ["rural"] }, { bpl: true, gender: ["female"] }], 1);
    expect(fields).toEqual(["bpl"]);
  });

  it("returns fields by count, most first", () => {
    const fields = ask(
      {},
      [{ maxLandholdingAcres: 5, bpl: true }, { maxLandholdingAcres: 5, bpl: true }, { maxLandholdingAcres: 5 }],
      2,
    );
    expect(fields).toEqual(["landholdingAcres", "bpl"]);
  });

  it("defaults to 2 questions", () => {
    expect(ask({}, [{ age: { min: 18 }, gender: ["female"], bpl: true }])).toHaveLength(2);
  });

  it("respects a larger limit and never pads", () => {
    expect(ask({}, [{ age: { min: 18 }, gender: ["female"], bpl: true }], 5)).toHaveLength(3);
  });

  it("breaks ties by the fixed field order", () => {
    // Each field appears once; the order is age, socialCategory, annualFamilyIncome, occupation, education,
    // gender, area, punjabDomicile, then the rest.
    const rules: Eligibility = {
      bpl: true,
      area: ["rural"],
      gender: ["female"],
      education: ["ug"],
      occupation: ["farmer"],
      maxAnnualFamilyIncome: 100000,
      socialCategory: ["SC"],
      age: { min: 18 },
      punjabDomicile: true,
    };
    expect(ask({}, [rules], 9)).toEqual([
      "age",
      "socialCategory",
      "annualFamilyIncome",
      "occupation",
      "education",
      "gender",
      "area",
      "punjabDomicile",
      "bpl",
    ]);
  });

  it("a higher count beats an earlier place in the field order", () => {
    expect(ask({}, [{ age: { min: 18 }, bpl: true }, { bpl: true }], 1)).toEqual(["bpl"]);
  });

  it("ignores schemes the profile already fails", () => {
    // The men-only scheme is dropped by rank, so its missing age doesn't count.
    const fields = ask({ gender: "female" }, [{ gender: ["male"], age: { min: 18 } }, { bpl: true }], 2);
    expect(fields).toEqual(["bpl"]);
  });

  it("returns nothing when no match is missing a field", () => {
    expect(ask({ age: 30 }, [{ age: { min: 18 } }])).toEqual([]);
    expect(nextQuestions({}, [])).toEqual([]);
  });

  it("never asks for a field the profile already has", () => {
    const ranked = rank({}, [scheme("s", { age: { min: 18 }, bpl: true })]);
    expect(nextQuestions({ age: 30 }, ranked)).toEqual(["bpl"]);
  });
});
