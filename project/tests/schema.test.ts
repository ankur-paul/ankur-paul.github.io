import { describe, expect, it } from "vitest";
import { z } from "zod";
import valid from "./fixtures/scheme-valid.json";
import broken from "./fixtures/scheme-broken.json";
import { SchemeSchema } from "@/lib/schema/scheme";
import { ProfileSchema } from "@/lib/schema/profile";

describe("SchemeSchema", () => {
  it("parses the valid fixture", () => {
    const result = SchemeSchema.safeParse(valid);
    expect(result.error?.issues).toBeUndefined();
    expect(result.data?.slug).toBe("sample-scholarship");
  });

  it("fails the broken fixture on sourceUrls and level only", () => {
    const result = SchemeSchema.safeParse(broken);
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((issue) => issue.path.join(".")).sort();
    expect(paths).toEqual(["level", "sourceUrls"]);
  });

  it("rejects unknown keys, so typos in scheme files don't pass silently", () => {
    const result = SchemeSchema.safeParse({ ...valid, eligibility: { ...valid.eligibility, maxIncome: 1 } });
    expect(result.success).toBe(false);
  });

  it("converts to JSON schema for structured output", () => {
    const json = z.toJSONSchema(SchemeSchema) as { required: string[] };
    expect(json.required).toContain("sourceUrls");
  });
});

describe("ProfileSchema", () => {
  it("accepts an empty profile", () => {
    expect(ProfileSchema.parse({})).toEqual({});
  });

  it("accepts a filled-in profile", () => {
    const profile = { age: 19, gender: "female", socialCategory: "SC", occupation: "student", bpl: false };
    expect(ProfileSchema.parse(profile)).toEqual(profile);
  });

  it("rejects a value outside an enum", () => {
    expect(ProfileSchema.safeParse({ area: "suburban" }).success).toBe(false);
  });
});
