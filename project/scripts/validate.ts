// Checks scheme files against SchemeSchema.
//   npm run validate                         every data/schemes/*.json
//   npm run validate -- a.json b.json        just these files
//   npm run validate -- --require-reviewed   also fail files with reviewed: false
// Prints `ok <file>` or one `FAIL <file>: <path>: <message>` line per issue. Exits 1 on any failure.
import path from "node:path";
import { checkSchemeFile, listSchemeFiles } from "../lib/schema/scheme-file";

const args = process.argv.slice(2);
const requireReviewed = args.includes("--require-reviewed");
const given = args.filter((arg) => !arg.startsWith("--"));

const files =
  given.length > 0 ? given : listSchemeFiles().map((file) => path.relative(process.cwd(), file));

if (files.length === 0) {
  console.log("no scheme files in data/schemes/");
  process.exit(0);
}

let failed = 0;
for (const file of files) {
  const check = checkSchemeFile(file);
  const issues = check.ok ? [] : check.issues;
  if (check.ok && requireReviewed && !check.scheme.reviewed) issues.push("reviewed: not reviewed yet");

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
