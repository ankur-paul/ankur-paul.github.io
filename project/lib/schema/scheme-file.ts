// Reading and checking scheme files on disk. Shared by `npm run validate` and `npm run seed`, so both apply
// the same rules. Node-only (uses fs).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SchemeSchema, type Scheme } from "./scheme";

export const SCHEMES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../data/schemes");

/** Every `*.json` in `dir`, sorted, as absolute paths. */
export function listSchemeFiles(dir: string = SCHEMES_DIR): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => path.join(dir, name));
}

export type SchemeFileCheck =
  | { ok: true; scheme: Scheme }
  | { ok: false; issues: string[] };

/**
 * Parses one file against SchemeSchema. Issues read `<path>: <message>`. Files in data/schemes/ must also have
 * a slug equal to their file name; test fixtures elsewhere can have descriptive names.
 * Doesn't look at `reviewed`: callers decide what an unreviewed file means.
 */
export function checkSchemeFile(file: string, schemesDir: string = SCHEMES_DIR): SchemeFileCheck {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    return { ok: false, issues: [`(file): ${error instanceof Error ? error.message : String(error)}`] };
  }

  const result = SchemeSchema.safeParse(data);
  if (!result.success) {
    return {
      ok: false,
      issues: result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
    };
  }

  const resolved = path.resolve(file);
  const slugFromName = path.basename(resolved, ".json");
  if (path.dirname(resolved) === path.resolve(schemesDir) && result.data.slug !== slugFromName) {
    return { ok: false, issues: [`slug: "${result.data.slug}" must equal the file name "${slugFromName}"`] };
  }
  return { ok: true, scheme: result.data };
}
