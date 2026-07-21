import { describe, expect, it } from "vitest";
import { blocks } from "@/components/chat/rich-text";
import { errorText } from "@/components/chat/message-list";
import { formatValue, parseInput } from "@/lib/chat/profile-fields";
import { t } from "@/lib/i18n/t";

describe("rich text blocks", () => {
  it("keeps a numbered list whole when items are separated by blank lines", () => {
    expect(blocks("Best matches:\n\n1. **A**: one\n\n2. **B**: two\n\n3. C\n\nWhat next?")).toEqual([
      { kind: "p", lines: ["Best matches:"] },
      { kind: "ol", items: ["**A**: one", "**B**: two", "C"], start: 1 },
      { kind: "p", lines: ["What next?"] },
    ]);
  });

  it("splits paragraphs on blank lines and keeps single line breaks inside one", () => {
    expect(blocks("a\nb\n\nc\n- x\n- y")).toEqual([
      { kind: "p", lines: ["a", "b"] },
      { kind: "p", lines: ["c"] },
      { kind: "ul", items: ["x", "y"], start: undefined },
    ]);
  });
});

describe("profile fields", () => {
  it("formats values for reading", () => {
    expect(formatValue("en", "annualFamilyIncome", 120000)).toBe("₹1,20,000");
    expect(formatValue("pa", "landholdingAcres", 2.5)).toBe("2.5 ਏਕੜ");
    expect(formatValue("hi", "bpl", true)).toBe("हाँ");
    expect(formatValue("en", "education", "class-12")).toBe("Class 12");
    expect(formatValue("en", "socialCategory", "SC")).toBe("SC (Scheduled Caste)");
    expect(formatValue("en", "occupation", "weaver")).toBe("weaver");
    expect(formatValue("en", "district", "Ludhiana")).toBe("Ludhiana");
  });

  it("parses edits and rejects invalid ones", () => {
    expect(parseInput("age", " 17 ")).toBe(17);
    expect(parseInput("age", "17.5")).toBeUndefined();
    expect(parseInput("annualFamilyIncome", "1,20,000")).toBe(120000);
    expect(parseInput("disabilityPercent", "140")).toBeUndefined();
    expect(parseInput("bpl", "false")).toBe(false);
    expect(parseInput("gender", "female")).toBe("female");
    expect(parseInput("gender", "other")).toBeUndefined();
    expect(parseInput("district", "  ")).toBeUndefined();
  });
});

describe("errorText", () => {
  it("uses limits.<code> when the catalog has it", () => {
    expect(errorText("en", "rate_limited")).toBe(t("en", "limits.rate_limited"));
    expect(errorText("en", "rate_limited")).not.toBe(t("en", "common.error"));
  });

  it("falls back to the general error when limits has no key for the code", () => {
    expect(errorText("en", "internal")).toBe("Something went wrong. Please try again.");
    expect(errorText("pa", undefined)).toBe("ਕੁਝ ਗਲਤ ਹੋ ਗਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।");
  });
});
