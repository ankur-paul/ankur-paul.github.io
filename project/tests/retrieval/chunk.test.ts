import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { chunkScheme, MAX_CHUNK_CHARS, splitText } from "@/lib/retrieval/chunk";
import { SchemeSchema, type Scheme } from "@/lib/schema/scheme";

const scheme: Scheme = SchemeSchema.parse(
  JSON.parse(readFileSync(path.resolve(__dirname, "../fixtures/scheme-valid.json"), "utf8")),
);
const name = scheme.name.en;

describe("chunkScheme", () => {
  const chunks = chunkScheme(scheme);
  const section = (s: string) => chunks.filter((c) => c.section === s);

  it("gives one chunk per section, in order, for a short scheme", () => {
    expect(chunks.map((c) => [c.section, c.ord])).toEqual([
      ["summary", 0],
      ["eligibility", 0],
      ["documents", 0],
      ["steps", 0],
    ]);
  });

  it("starts every chunk with the scheme's English name", () => {
    for (const c of chunks) expect(c.content.startsWith(`${name} — `)).toBe(true);
  });

  it("puts summary with benefits, and eligibility text with the notes", () => {
    const withNotes = chunkScheme({ ...scheme, eligibility: { ...scheme.eligibility, notes: "Hostellers get more." } });
    expect(section("summary")[0].content).toContain(scheme.summary);
    expect(section("summary")[0].content).toContain(scheme.benefits);
    const eligibility = withNotes.find((c) => c.section === "eligibility")!.content;
    expect(eligibility).toContain(scheme.eligibilityText);
    expect(eligibility).toContain("Hostellers get more.");
  });

  it("lists documents with their notes and numbers the steps", () => {
    expect(section("documents")[0].content).toContain("- Caste certificate: Issued by the competent authority");
    expect(section("documents")[0].content).toContain("- Income certificate\n");
    expect(section("steps")[0].content).toContain("1. Register on the scholarship portal");
    expect(section("steps")[0].content).toContain("4. Track the status");
  });

  it("leaves out sections with no text", () => {
    const bare = chunkScheme({ ...scheme, documents: [], steps: [] });
    expect(bare.map((c) => c.section)).toEqual(["summary", "eligibility"]);
  });

  it("splits a long section on list lines, keeping every item and the name prefix", () => {
    const documents = Array.from({ length: 60 }, (_, i) => ({ name: `Document number ${i + 1}`, note: "x".repeat(40) }));
    const docChunks = chunkScheme({ ...scheme, documents }).filter((c) => c.section === "documents");

    expect(docChunks.length).toBeGreaterThan(1);
    expect(docChunks.map((c) => c.ord)).toEqual(docChunks.map((_, i) => i));
    for (const c of docChunks) {
      expect(c.content.length).toBeLessThanOrEqual(MAX_CHUNK_CHARS);
      expect(c.content.startsWith(`${name} — Documents needed\n\n- `)).toBe(true);
    }
    const lines = docChunks.flatMap((c) => c.content.split("\n").filter((l) => l.startsWith("- ")));
    expect(lines).toHaveLength(60);
  });
});

describe("splitText", () => {
  it("returns short text whole", () => {
    expect(splitText("one\n\ntwo", 100)).toEqual(["one\n\ntwo"]);
  });

  it("breaks between paragraphs and keeps paragraph breaks inside a piece", () => {
    const a = "a".repeat(40);
    const b = "b".repeat(40);
    const c = "c".repeat(40);
    expect(splitText(`${a}\n\n${b}\n\n${c}`, 90)).toEqual([`${a}\n\n${b}`, c]);
  });

  it("breaks a paragraph too long to keep whole between sentences", () => {
    const sentence = (ch: string) => `${ch.repeat(30)}.`;
    const text = [sentence("a"), sentence("b"), sentence("c")].join(" ");
    expect(splitText(text, 70)).toEqual([`${sentence("a")} ${sentence("b")}`, sentence("c")]);
  });

  it("splits on the Devanagari full stop too", () => {
    const text = `${"क".repeat(30)}। ${"ख".repeat(30)}।`;
    expect(splitText(text, 40)).toEqual([`${"क".repeat(30)}।`, `${"ख".repeat(30)}।`]);
  });

  it("hard-cuts a single sentence longer than the limit", () => {
    const pieces = splitText("x".repeat(250), 100);
    expect(pieces.map((p) => p.length)).toEqual([100, 100, 50]);
  });
});
