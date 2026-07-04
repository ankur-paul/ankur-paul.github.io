import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { planSeed } from "@/lib/db/seed";
import { listSchemeFiles } from "@/lib/schema/scheme-file";

const fixtures = path.resolve(__dirname, "../fixtures");
const valid = JSON.parse(readFileSync(path.join(fixtures, "scheme-valid.json"), "utf8"));

// A throwaway data/schemes/ with one file of each kind.
let dir: string;
const file = (name: string) => path.join(dir, name);

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "seed-test-"));
  writeFileSync(file("reviewed-one.json"), JSON.stringify({ ...valid, slug: "reviewed-one" }));
  writeFileSync(file("draft-one.json"), JSON.stringify({ ...valid, slug: "draft-one", reviewed: false }));
  writeFileSync(file("wrong-name.json"), JSON.stringify({ ...valid, slug: "not-the-file-name" }));
  writeFileSync(file("broken.json"), "{ not json");
  writeFileSync(file("notes.txt"), "not a scheme");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("listSchemeFiles", () => {
  it("lists only .json files, sorted, as absolute paths", () => {
    expect(listSchemeFiles(dir)).toEqual(
      ["broken.json", "draft-one.json", "reviewed-one.json", "wrong-name.json"].map(file),
    );
  });
});

describe("planSeed", () => {
  it("seeds reviewed files and skips unreviewed ones by default", () => {
    const plan = planSeed([file("reviewed-one.json"), file("draft-one.json")], {
      allowUnreviewed: false,
      schemesDir: dir,
    });
    expect(plan.schemes.map((s) => s.slug)).toEqual(["reviewed-one"]);
    expect(plan.unreviewed).toEqual([file("draft-one.json")]);
    expect(plan.invalid).toEqual([]);
  });

  it("seeds unreviewed files with allowUnreviewed", () => {
    const plan = planSeed([file("reviewed-one.json"), file("draft-one.json")], {
      allowUnreviewed: true,
      schemesDir: dir,
    });
    expect(plan.schemes.map((s) => s.slug)).toEqual(["reviewed-one", "draft-one"]);
    expect(plan.unreviewed).toEqual([]);
  });

  it("reports invalid files with the same rules as validate", () => {
    const plan = planSeed([file("broken.json"), file("wrong-name.json"), path.join(fixtures, "scheme-broken.json")], {
      allowUnreviewed: true,
      schemesDir: dir,
    });
    expect(plan.schemes).toEqual([]);
    expect(plan.invalid.map((i) => path.basename(i.file))).toEqual(["broken.json", "wrong-name.json", "scheme-broken.json"]);
    expect(plan.invalid[0].issues[0]).toMatch(/^\(file\): /);
    expect(plan.invalid[1].issues).toEqual(['slug: "not-the-file-name" must equal the file name "wrong-name"']);
    expect(plan.invalid[2].issues.map((issue) => issue.split(":")[0]).sort()).toEqual(["level", "sourceUrls"]);
  });

  it("doesn't hold files outside the schemes dir to the slug rule", () => {
    const plan = planSeed([path.join(fixtures, "scheme-valid.json")], { allowUnreviewed: false, schemesDir: dir });
    expect(plan.schemes.map((s) => s.slug)).toEqual(["sample-scholarship"]);
  });
});
