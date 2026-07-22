import { describe, expect, it } from "vitest";
import { stillNeeded, toggle } from "@/lib/scheme/docs";

const DOCS = [{ name: "Aadhaar card" }, { name: "Income certificate", note: "from the tehsildar" }, { name: "Bank passbook" }];

describe("stillNeeded", () => {
  it("lists every document when nothing is ticked", () => {
    expect(stillNeeded(DOCS, [])).toEqual(["Aadhaar card", "Income certificate", "Bank passbook"]);
  });

  it("leaves out ticked documents and keeps the scheme's order", () => {
    expect(stillNeeded(DOCS, ["Bank passbook", "Aadhaar card"])).toEqual(["Income certificate"]);
  });

  it("is empty when everything is ticked", () => {
    expect(stillNeeded(DOCS, ["Aadhaar card", "Income certificate", "Bank passbook"])).toEqual([]);
  });

  it("ignores ticks for documents the scheme no longer lists", () => {
    expect(stillNeeded(DOCS, ["Ration card", "Aadhaar card"])).toEqual(["Income certificate", "Bank passbook"]);
  });

  it("is empty for a scheme with no documents", () => {
    expect(stillNeeded([], ["Aadhaar card"])).toEqual([]);
  });
});

describe("toggle", () => {
  it("adds a tick once and removes it", () => {
    const on = toggle(toggle([], "Aadhaar card", true), "Aadhaar card", true);
    expect(on).toEqual(["Aadhaar card"]);
    expect(toggle(on, "Aadhaar card", false)).toEqual([]);
  });
});
