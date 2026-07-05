// Validates scheme files and upserts them into `schemes`. Running it twice does no harm.
//   npm run seed                                    every data/schemes/*.json
//   npm run seed -- --file <path>                   just this file
//   npm run seed -- --allow-unreviewed              also seed files with reviewed: false
// Any invalid file stops the seed before it writes anything. Unreviewed files are skipped (exit 1) unless
// --allow-unreviewed is given.
import "./load-env";
import path from "node:path";
import { upsertScheme } from "../lib/db/queries";
import { planSeed } from "../lib/db/seed";
import { listSchemeFiles } from "../lib/schema/scheme-file";

const args = process.argv.slice(2);
const allowUnreviewed = args.includes("--allow-unreviewed");
const fileIndex = args.indexOf("--file");
if (fileIndex !== -1 && !args[fileIndex + 1]) {
  console.error("--file needs a path");
  process.exit(1);
}
const files = fileIndex !== -1 ? [path.resolve(args[fileIndex + 1])] : listSchemeFiles();
const show = (file: string) => path.relative(process.cwd(), file);

if (files.length === 0) {
  console.log("no scheme files in data/schemes/");
  process.exit(0);
}

const plan = planSeed(files, { allowUnreviewed });

if (plan.invalid.length > 0) {
  for (const { file, issues } of plan.invalid) {
    for (const issue of issues) console.log(`FAIL ${show(file)}: ${issue}`);
  }
  console.error(`\n${plan.invalid.length} invalid file(s); nothing seeded. Run \`npm run validate\` for details.`);
  process.exit(1);
}

async function main() {
  for (const scheme of plan.schemes) {
    await upsertScheme(scheme);

    // ── T13: chunk the scheme, embed the chunks and replace its rows in scheme_chunks here. ──

    console.log(`seeded ${scheme.slug}${scheme.reviewed ? "" : " (unreviewed)"}`);
  }
  for (const file of plan.unreviewed) console.log(`skip ${show(file)}: reviewed is false`);

  console.log(`\n${plan.schemes.length} seeded, ${plan.unreviewed.length} skipped as unreviewed`);
  if (plan.unreviewed.length > 0) {
    console.error("Pass --allow-unreviewed to seed unreviewed files too.");
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
