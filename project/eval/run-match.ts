// Scores the eligibility engine against the test personas (PLAN.md §8).
//   npm run eval:match
// Loads the reviewed schemes from data/schemes/, runs rank() for each persona in eval/personas/, and prints one
// row per persona, then a line for every miss (a mustMatch slug that isn't eligible or likely) and every
// violation (a mustNotMatch slug that rank() still returns). Exits 1 on any miss, violation or unknown slug.
import { match } from "../lib/eligibility/match";
import { rank } from "../lib/eligibility/rank";
import { checkSchemeFile, listSchemeFiles } from "../lib/schema/scheme-file";
import type { Scheme } from "../lib/schema/scheme";
import { loadPersonas, type Persona } from "./persona";

const schemes: Scheme[] = [];
for (const file of listSchemeFiles()) {
  const check = checkSchemeFile(file);
  if (!check.ok) {
    console.error(`FAIL ${file}: ${check.issues.join("; ")}`);
    process.exit(1);
  }
  if (check.scheme.reviewed) schemes.push(check.scheme);
}
const known = new Set(schemes.map((s) => s.slug));
const personas = loadPersonas();

type Row = { id: string; lang: string; hits: number; must: number; clean: number; mustNot: number; problems: string[] };
const rows: Row[] = [];

for (const persona of personas) {
  const ranked = new Map(rank(persona.profile, schemes).map((m) => [m.scheme.slug, m]));
  const problems: string[] = [];

  for (const slug of [...persona.mustMatch, ...persona.mustNotMatch]) {
    if (!known.has(slug)) problems.push(`unknown slug ${slug} (not a reviewed scheme)`);
  }

  let hits = 0;
  for (const slug of persona.mustMatch) {
    if (!known.has(slug)) continue;
    const m = ranked.get(slug);
    if (m && (m.status === "eligible" || m.status === "likely")) {
      hits++;
    } else {
      const why = m ? `${m.status}, missing ${m.missing.join(", ")}` : `not_eligible, fails ${failedFields(persona.profile, slug)}`;
      problems.push(`miss ${slug} (${why})`);
    }
  }

  let clean = 0;
  for (const slug of persona.mustNotMatch) {
    if (!known.has(slug)) continue;
    const m = ranked.get(slug);
    if (m) problems.push(`violation ${slug} (${m.status})`);
    else clean++;
  }

  rows.push({
    id: persona.id,
    lang: persona.lang,
    hits,
    must: persona.mustMatch.length,
    clean,
    mustNot: persona.mustNotMatch.length,
    problems,
  });
}

/** The fields that rule `slug` out for this profile, for the miss line. */
function failedFields(profile: Persona["profile"], slug: string): string {
  const scheme = schemes.find((s) => s.slug === slug)!;
  return match(profile, scheme)
    .checks.filter((c) => c.ok === false)
    .map((c) => c.field)
    .join(", ");
}

const idWidth = Math.max(...rows.map((r) => r.id.length), 7);
console.log(`${"persona".padEnd(idWidth)}  lang  must match  must not   result`);
for (const r of rows) {
  const result = r.problems.length === 0 ? "pass" : "FAIL";
  console.log(
    `${r.id.padEnd(idWidth)}  ${r.lang.padEnd(4)}  ${`${r.hits}/${r.must}`.padEnd(10)}  ${`${r.clean}/${r.mustNot}`.padEnd(8)}  ${result}`,
  );
}

const failed = rows.filter((r) => r.problems.length > 0);
for (const r of failed) {
  console.log(`\n${r.id}:`);
  for (const p of r.problems) console.log(`  ${p}`);
}

const hits = rows.reduce((n, r) => n + r.hits, 0);
const must = rows.reduce((n, r) => n + r.must, 0);
const clean = rows.reduce((n, r) => n + r.clean, 0);
const mustNot = rows.reduce((n, r) => n + r.mustNot, 0);
console.log(
  `\n${rows.length - failed.length}/${rows.length} personas pass · must match ${hits}/${must} · must not match ${clean}/${mustNot} · ${schemes.length} reviewed schemes`,
);
process.exit(failed.length > 0 ? 1 : 0);
