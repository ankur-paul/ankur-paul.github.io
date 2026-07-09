// Try retrieval from the command line.
//   npm run search -- "<query>"              top 5 chunks across every scheme
//   npm run search -- "<query>" --slug <x>   top 5 chunks of one scheme
//   npm run search -- "<query>" --k 10       more results
import "./load-env";
import { searchChunks } from "../lib/retrieval/search";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  if (i === -1) return undefined;
  if (!args[i + 1]) {
    console.error(`${name} needs a value`);
    process.exit(1);
  }
  return args.splice(i, 2)[1];
};
const slug = flag("--slug");
const k = flag("--k");
const query = args.join(" ").trim();

if (!query) {
  console.error('usage: npm run search -- "<query>" [--slug <slug>] [--k <n>]');
  process.exit(1);
}

searchChunks(query, { slug, k: k ? Number(k) : undefined })
  .then((hits) => {
    if (hits.length === 0) console.log("no chunks found. Has `npm run seed` embedded any schemes?");
    for (const hit of hits) {
      const preview = hit.content.replace(/\s+/g, " ").slice(0, 120);
      console.log(`${hit.score.toFixed(3)}  ${hit.slug}  ${hit.section}\n       ${preview}`);
    }
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
