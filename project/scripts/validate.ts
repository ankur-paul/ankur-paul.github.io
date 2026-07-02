// Checks scheme files against SchemeSchema.
//   npm run validate                         every data/schemes/*.json
//   npm run validate -- a.json b.json        just these files
//   npm run validate -- --require-reviewed   also fail files with reviewed: false
// Prints `ok <file>` or one `FAIL <file>: <path>: <message>` line per issue. Exits 1 on any failure.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SchemeSchema } from "../lib/schema/scheme";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const schemesDir = path.join(projectDir, "data", "schemes");

const args = process.argv.slice(2);
const requireReviewed = args.includes("--require-reviewed");
const given = args.filter((arg) => !arg.startsWith("--"));

const files =
  given.length > 0
    ? given
    : readdirSync(schemesDir)
        .filter((name) => name.endsWith(".json"))
        .sort()
        .map((name) => path.relative(process.cwd(), path.join(schemesDir, name)));

if (files.length === 0) {
  console.log("no scheme files in data/schemes/");
  process.exit(0);
}

/** Problems with one file, as `<path>: <message>`; empty when the file is fine. */
function check(file: string): string[] {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    return [`(file): ${error instanceof Error ? error.message : String(error)}`];
  }

  const result = SchemeSchema.safeParse(data);
  const issues = result.success
    ? []
    : result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`);
  if (!result.success) return issues;

  // A scheme file's name is its slug. Only files in data/schemes/ are held to this, so test
  // fixtures can have descriptive names.
  const resolved = path.resolve(file);
  const slugFromName = path.basename(resolved, ".json");
  if (path.dirname(resolved) === schemesDir && result.data.slug !== slugFromName) {
    issues.push(`slug: "${result.data.slug}" must equal the file name "${slugFromName}"`);
  }
  if (requireReviewed && !result.data.reviewed) {
    issues.push("reviewed: not reviewed yet");
  }
  return issues;
}

let failed = 0;
for (const file of files) {
  const issues = check(file);
  if (issues.length === 0) {
    console.log(`ok ${file}`);
  } else {
    failed++;
    for (const issue of issues) console.log(`FAIL ${file}: ${issue}`);
  }
}
if (failed > 0) {
  console.error(`\n${failed} of ${files.length} file(s) failed`);
  process.exit(1);
}
