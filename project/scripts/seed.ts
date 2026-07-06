// Validates scheme files and upserts them into `schemes`. Running it twice does no harm.
//   npm run seed                                    every data/schemes/*.json
//   npm run seed -- --file <path>                   just this file
//   npm run seed -- --allow-unreviewed              also seed files with reviewed: false
//   npm run seed -- --no-embed                      only upsert schemes; leave scheme_chunks as it is
// Any invalid file stops the seed before it writes anything. Unreviewed files are skipped (exit 1) unless
// --allow-unreviewed is given. Every scheme's chunks are embedded before anything is written, so a Gemini error
// leaves the database as it was.
import "./load-env";
import path from "node:path";
import { replaceSchemeChunks, upsertScheme } from "../lib/db/queries";
import { planSeed } from "../lib/db/seed";
import { chunkScheme } from "../lib/retrieval/chunk";
import { embed } from "../lib/retrieval/embed";
import { listSchemeFiles } from "../lib/schema/scheme-file";

const args = process.argv.slice(2);
const allowUnreviewed = args.includes("--allow-unreviewed");
const embedChunks = !args.includes("--no-embed");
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
  const chunks = new Map(plan.schemes.map((s) => [s.slug, chunkScheme(s)]));
  const embeddings = new Map<string, number[][]>();
  if (embedChunks && plan.schemes.length > 0) {
    const all = [...chunks.values()].flat();
    console.log(`embedding ${all.length} chunks of ${plan.schemes.length} scheme(s)…`);
    const vectors = await embed(all.map((c) => c.content), "document");
    let next = 0;
    for (const [slug, list] of chunks) embeddings.set(slug, vectors.slice(next, (next += list.length)));
  }

  for (const scheme of plan.schemes) {
    await upsertScheme(scheme);
    const vectors = embeddings.get(scheme.slug);
    if (vectors) {
      const list = chunks.get(scheme.slug)!;
      await replaceSchemeChunks(scheme.slug, list.map((c, i) => ({ ...c, embedding: vectors[i] })));
    }
    const chunkNote = vectors ? `, ${vectors.length} chunks` : "";
    console.log(`seeded ${scheme.slug}${chunkNote}${scheme.reviewed ? "" : " (unreviewed)"}`);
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
