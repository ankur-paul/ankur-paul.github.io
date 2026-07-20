// Runs each persona's chat script through the real agent and grades the answers (PLAN.md §8, tickets/T22).
//   npm run eval:chat [-- --only <id>] [--limit n] [--concurrency n]
// For each persona: calls runAgent turn by turn with the persona's chatScript, carrying the profile from
// `profile` events, and records every `schemes` event, tool call and reply. A mustMatch slug counts as found
// when any scheme card in the conversation shows it as eligible or likely; a mustNotMatch slug on any card is a
// violation. Then one Claude call per persona grades the replies (eval/grade.ts). Writes eval/results.md,
// keeping its hand-written "## Fixes made" section, and the raw transcripts to eval/.out/ (git-ignored).
// Spends API credit: run with --limit 3 first.
import "../scripts/load-env";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { runAgent, type ClientMessage } from "@/lib/agent/loop";
import { TOOLS } from "@/lib/agent/tools";
import type { AgentEvent, SchemeCard, Tool } from "@/lib/agent/types";
import { CLAUDE_MODEL } from "@/lib/llm/anthropic";
import type { Provider } from "@/lib/llm";
import type { Profile } from "@/lib/schema/profile";
import { CRITERIA, GRADER_MODEL, gradeConversation, type Grade, type TurnRecord } from "./grade";
import { loadPersonas, PERSONAS_DIR, type Persona } from "./persona";

// Sonnet 5.5 list prices, $ per million tokens.
const PRICE = { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 };

const EVAL_DIR = path.dirname(PERSONAS_DIR);
const RESULTS = path.join(EVAL_DIR, "results.md");
const OUT_DIR = path.join(EVAL_DIR, ".out");

const { values: args } = parseArgs({
  options: {
    only: { type: "string" },
    limit: { type: "string" },
    concurrency: { type: "string", default: "4" },
  },
});

type Result = {
  persona: Persona;
  turns: TurnRecord[];
  cards: Map<string, SchemeCard["status"]>;
  found: string[];
  missed: string[];
  violations: string[];
  profile: Profile;
  profileDiff: string[];
  providers: Provider[];
  agentTokens: { input: number; output: number };
  grade?: Grade;
  graderUsage?: Anthropic.Beta.BetaUsage;
  error?: string;
};

async function runPersona(persona: Persona, client: Anthropic): Promise<Result> {
  const turns: TurnRecord[] = [];
  const cards = new Map<string, SchemeCard["status"]>();
  const providers: Provider[] = [];
  const agentTokens = { input: 0, output: 0 };
  const messages: ClientMessage[] = [];
  let profile: Profile = {};
  let error: string | undefined;

  try {
    for (const user of persona.chatScript) {
      const record: TurnRecord = { user, reply: "", tools: [] };
      turns.push(record);
      messages.push({ role: "user", text: user });
      for await (const e of runAgent({ messages, profile, lang: persona.lang }, { tools: recording(record) })) {
        handle(e, record);
      }
      messages.push({ role: "assistant", text: record.reply });
    }
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  function handle(e: AgentEvent, record: TurnRecord) {
    if (e.type === "text") record.reply += e.delta;
    else if (e.type === "profile") profile = e.profile;
    else if (e.type === "schemes") for (const c of e.schemes) cards.set(c.slug, best(cards.get(c.slug), c.status));
    else if (e.type === "done") {
      providers.push(e.provider);
      agentTokens.input += e.usage.input;
      agentTokens.output += e.usage.output;
    }
  }

  const found = persona.mustMatch.filter((s) => cards.get(s) === "eligible" || cards.get(s) === "likely");
  const result: Result = {
    persona,
    turns,
    cards,
    found,
    missed: persona.mustMatch.filter((s) => !found.includes(s)),
    violations: persona.mustNotMatch.filter((s) => cards.has(s)),
    profile,
    profileDiff: diffProfile(persona.profile, profile),
    providers,
    agentTokens,
    error,
  };

  if (!error) {
    try {
      const { grade, usage } = await gradeConversation(client, persona, turns);
      result.grade = grade;
      result.graderUsage = usage;
    } catch (err) {
      result.error = `grader: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
  return result;
}

/** The agent's tools, each recording its input and output into this turn's record. */
function recording(record: TurnRecord): Tool[] {
  return TOOLS.map((t) => ({
    ...t,
    async run(input, ctx) {
      const output = await t.run(input, ctx);
      record.tools.push({ name: t.def.name, input, output });
      return output;
    },
  }));
}

const RANK = { eligible: 0, likely: 1, need_info: 2 } as const;
/** The more certain of two card statuses, so a scheme seen as eligible once stays found. */
function best(a: SchemeCard["status"] | undefined, b: SchemeCard["status"]): SchemeCard["status"] {
  return a === undefined || RANK[b] < RANK[a] ? b : a;
}

/** Fields the agent saved differently from the persona, or didn't save. */
function diffProfile(want: Profile, got: Profile): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(want) as [keyof Profile, unknown][]) {
    const have = got[key];
    if (have === undefined) out.push(`${key} missing`);
    else if (have !== value) out.push(`${key} ${JSON.stringify(have)} (want ${JSON.stringify(value)})`);
  }
  for (const key of Object.keys(got) as (keyof Profile)[]) {
    if (!(key in want)) out.push(`${key} ${JSON.stringify(got[key])} (not in persona)`);
  }
  return out;
}

async function pool<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
  return out;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const fmt = (n: number) => (Number.isNaN(n) ? "–" : n.toFixed(2));
const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "–");

function graderCost(u: Anthropic.Beta.BetaUsage): number {
  return (
    (u.input_tokens * PRICE.input +
      (u.cache_read_input_tokens ?? 0) * PRICE.cacheRead +
      (u.cache_creation_input_tokens ?? 0) * PRICE.cacheWrite +
      u.output_tokens * PRICE.output) /
    1e6
  );
}

function report(results: Result[], total: number, seconds: number): string {
  const must = results.reduce((n, r) => n + r.persona.mustMatch.length, 0);
  const found = results.reduce((n, r) => n + r.found.length, 0);
  const violations = results.reduce((n, r) => n + r.violations.length, 0);
  const graded = results.filter((r) => r.grade);
  const avgOf = (c: (typeof CRITERIA)[number]) => avg(graded.map((r) => r.grade![c].score));
  const overall = avg(CRITERIA.map(avgOf));
  const providerCount = new Map<string, number>();
  for (const r of results) for (const p of r.providers) providerCount.set(p, (providerCount.get(p) ?? 0) + 1);
  const agentIn = results.reduce((n, r) => n + r.agentTokens.input, 0);
  const agentOut = results.reduce((n, r) => n + r.agentTokens.output, 0);
  const agentCostMax = (agentIn * PRICE.input + agentOut * PRICE.output) / 1e6;
  const gradeCost = graded.reduce((n, r) => n + graderCost(r.graderUsage!), 0);

  const lines = [
    "# Chat eval results",
    "",
    `Generated by \`npm run eval:chat\` on ${new Date().toISOString().slice(0, 10)}: ${results.length} of ${total} personas` +
      (results.length < total ? " (partial run)" : "") +
      `, ${Math.round(seconds)} s. Agent model ${CLAUDE_MODEL} (Gemini on fallback), grader ${GRADER_MODEL}.`,
    "",
    "A mustMatch scheme counts as found when a scheme card in the conversation showed it as eligible or likely.",
    "A violation is a mustNotMatch scheme on any card. Grades are 1–5 (see `eval/grade.ts`).",
    "",
    "## Totals",
    "",
    `- mustMatch recall: **${found}/${must} (${pct(found, must)})**`,
    `- mustNotMatch violations: **${violations}**`,
    `- Average grades (${graded.length} graded): language ${fmt(avgOf("language"))}, grounded ${fmt(avgOf("grounded"))}, ` +
      `no certainty ${fmt(avgOf("noCertainty"))}, questions ${fmt(avgOf("questions"))}; **overall ${fmt(overall)}**`,
    `- Agent turns by provider: ${[...providerCount].map(([p, n]) => `${p} ${n}`).join(", ") || "–"}`,
    `- Tokens: agent ${agentIn.toLocaleString("en")} in / ${agentOut.toLocaleString("en")} out ` +
      `(at most $${agentCostMax.toFixed(2)}, less with cache reads); grader $${gradeCost.toFixed(2)}`,
    `- Errors: ${results.filter((r) => r.error).length}`,
    "",
    "## Per persona",
    "",
    "| Persona | Lang | mustMatch | Violations | Profile | Language | Grounded | No certainty | Questions | Provider |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...results.map((r) => {
      const g = (c: (typeof CRITERIA)[number]) => (r.grade ? String(r.grade[c].score) : "–");
      const fields = Object.keys(r.persona.profile).length;
      const right = fields - r.profileDiff.filter((d) => !d.includes("not in persona")).length;
      return `| ${r.persona.id} | ${r.persona.lang} | ${r.found.length}/${r.persona.mustMatch.length} | ${r.violations.length} | ${right}/${fields} | ${g("language")} | ${g("grounded")} | ${g("noCertainty")} | ${g("questions")} | ${[...new Set(r.providers)].join(", ") || "–"} |`;
    }),
    "",
    "## Details",
    "",
    "Personas with a miss, a violation, an error or a grade below 5.",
  ];

  for (const r of results) {
    const notes: string[] = [];
    if (r.error) notes.push(`error: ${r.error}`);
    for (const s of r.missed) notes.push(`missed ${s} (${r.cards.get(s) ?? "never shown"})`);
    for (const s of r.violations) notes.push(`violation ${s} (${r.cards.get(s)})`);
    for (const c of CRITERIA) {
      if (r.grade && r.grade[c].score < 5) notes.push(`${c} ${r.grade[c].score}: ${r.grade[c].reason}`);
    }
    if (notes.length === 0) continue;
    if (r.profileDiff.length) notes.push(`profile: ${r.profileDiff.join("; ")}`);
    lines.push("", `### ${r.persona.id}`, "", ...notes.map((n) => `- ${n.replace(/\n/g, " ")}`));
  }

  lines.push("", FIXES_HEADING, "", keptFixes());
  return lines.join("\n") + "\n";
}

const FIXES_HEADING = "## Fixes made";
/** The hand-written fixes section of the previous results.md, so a rerun doesn't lose it. */
function keptFixes(): string {
  if (!existsSync(RESULTS)) return "None yet.";
  const old = readFileSync(RESULTS, "utf8");
  const at = old.indexOf(FIXES_HEADING);
  return at === -1 ? "None yet." : old.slice(at + FIXES_HEADING.length).trim() || "None yet.";
}

async function main() {
  const all = loadPersonas();
  let personas = args.only ? all.filter((p) => p.id === args.only || p.id.startsWith(args.only!)) : all;
  if (personas.length === 0) throw new Error(`no persona matches --only ${args.only}`);
  if (args.limit) personas = personas.slice(0, Number(args.limit));

  const client = new Anthropic({ maxRetries: 2 });
  const started = Date.now();
  let done = 0;
  const results = await pool(personas, Number(args.concurrency), async (p) => {
    const r = await runPersona(p, client);
    const g = r.grade ? CRITERIA.map((c) => r.grade![c].score).join("/") : "–";
    console.log(
      `[${++done}/${personas.length}] ${p.id}: found ${r.found.length}/${p.mustMatch.length}, violations ${r.violations.length}, grades ${g}${r.error ? `, ERROR ${r.error}` : ""}`,
    );
    return r;
  });

  mkdirSync(OUT_DIR, { recursive: true });
  for (const r of results) {
    const { persona, cards, ...rest } = r;
    writeFileSync(
      path.join(OUT_DIR, `${persona.id}.json`),
      JSON.stringify({ id: persona.id, cards: Object.fromEntries(cards), ...rest }, null, 2),
    );
  }
  const md = report(results, all.length, (Date.now() - started) / 1000);
  writeFileSync(RESULTS, md);
  console.log(`\n${md.slice(md.indexOf("## Totals"), md.indexOf("## Per persona")).trim()}`);
  console.log(`\nWrote ${path.relative(process.cwd(), RESULTS)} and transcripts in ${path.relative(process.cwd(), OUT_DIR)}/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
