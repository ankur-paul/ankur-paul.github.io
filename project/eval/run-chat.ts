// Runs each persona's chat script through the real agent and grades the answers (PLAN.md §8, tickets/T22).
//   npm run eval:chat [-- --only <id>] [--limit n] [--concurrency n]
// For each persona: calls runAgent turn by turn with the persona's chatScript, carrying the profile from
// `profile` events, and records every `schemes` event, tool call and reply. Scoring uses the profile the agent
// built: a mustMatch slug is found when rank() on that final profile gives it eligible or likely, and a
// mustNotMatch slug that rank() returns at all is a violation (the same rules as eval:match, so the two evals
// differ only in where the profile came from). "Shown" counts the mustMatch slugs that reached a scheme card;
// find_schemes shows 6 at a time, so it is reported but not the target. Then one Claude call per persona grades
// the replies (eval/grade.ts). Writes eval/results.md,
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
import { listSchemes } from "@/lib/db/queries";
import { rank } from "@/lib/eligibility/rank";
import { chat, type ChatRequest, type Provider } from "@/lib/llm";
import type { Scheme } from "@/lib/schema/scheme";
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
    concurrency: { type: "string", default: "2" },
  },
});

type Result = {
  persona: Persona;
  turns: TurnRecord[];
  cards: Map<string, SchemeCard["status"]>;
  /** rank() on the final profile: status and the fields it still needs. */
  ranked: Map<string, { status: string; missing: string[] }>;
  found: string[];
  missed: string[];
  shown: string[];
  violations: string[];
  profile: Profile;
  profileDiff: string[];
  providers: Provider[];
  agentTokens: { input: number; output: number };
  grade?: Grade;
  graderUsage?: Anthropic.Beta.BetaUsage;
  error?: string;
};

// The eval measures the Claude agent. The app's 20 s first-event timeout also fires on a slow tool-only round
// (nothing is yielded until the tool calls are complete), which here would hand turns to Gemini's small quota.
const EVAL_FIRST_EVENT_TIMEOUT_MS = 120_000;
const evalChat = (req: ChatRequest) => chat(req, { firstEventTimeoutMs: EVAL_FIRST_EVENT_TIMEOUT_MS });

async function runPersona(persona: Persona, client: Anthropic, schemes: Scheme[]): Promise<Result> {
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
      for await (const e of runAgent({ messages, profile, lang: persona.lang }, { chat: evalChat, tools: recording(record), loadSchemes: async () => schemes })) {
        handle(e, record);
      }
      messages.push({ role: "assistant", text: record.reply });
    }
  } catch (err) {
    error = (err instanceof Error ? err.message : String(err)).slice(0, 300);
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

  const ranked = new Map(rank(profile, schemes).map((m) => [m.scheme.slug, { status: m.status, missing: m.missing }]));
  const found = persona.mustMatch.filter((s) => ["eligible", "likely"].includes(ranked.get(s)?.status ?? ""));
  const result: Result = {
    persona,
    turns,
    cards,
    ranked,
    found,
    missed: persona.mustMatch.filter((s) => !found.includes(s)),
    shown: persona.mustMatch.filter((s) => cards.get(s) === "eligible" || cards.get(s) === "likely"),
    violations: persona.mustNotMatch.filter((s) => ranked.has(s)),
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
  const shown = results.reduce((n, r) => n + r.shown.length, 0);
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
    "Scored on the profile the agent built over the conversation: a mustMatch scheme is found when the matcher",
    "gives it eligible or likely for that profile, and a violation is a mustNotMatch scheme the matcher returns.",
    "Shown counts mustMatch schemes that reached a scheme card (eligible or likely); find_schemes shows 6 at a time,",
    "so this is informational. Profile counts persona fields the agent saved with the right value; the scripts",
    "don't reveal every field. Grades are 1–5 (see `eval/grade.ts`).",
    "",
    "## Totals",
    "",
    `- mustMatch recall: **${found}/${must} (${pct(found, must)})**`,
    `- mustNotMatch violations: **${violations}**`,
    `- mustMatch shown on a card: ${shown}/${must} (${pct(shown, must)})`,
    `- Average grades (${graded.length} graded): language ${fmt(avgOf("language"))}, grounded ${fmt(avgOf("grounded"))}, ` +
      `no certainty ${fmt(avgOf("noCertainty"))}, questions ${fmt(avgOf("questions"))}; **overall ${fmt(overall)}**`,
    `- Agent turns by provider: ${[...providerCount].map(([p, n]) => `${p} ${n}`).join(", ") || "–"}`,
    `- Tokens: agent ${agentIn.toLocaleString("en")} in / ${agentOut.toLocaleString("en")} out ` +
      `(at most $${agentCostMax.toFixed(2)}, less with cache reads); grader $${gradeCost.toFixed(2)}`,
    `- Errors: ${results.filter((r) => r.error).length}`,
    "",
    "## Per persona",
    "",
    "| Persona | Lang | mustMatch | Shown | Violations | Profile | Language | Grounded | No certainty | Questions | Provider |",
    "|---|---|---|---|---|---|---|---|---|---|---|",
    ...results.map((r) => {
      const g = (c: (typeof CRITERIA)[number]) => (r.grade ? String(r.grade[c].score) : "–");
      const fields = Object.keys(r.persona.profile).length;
      const right = fields - r.profileDiff.filter((d) => !d.includes("not in persona")).length;
      return `| ${r.persona.id} | ${r.persona.lang} | ${r.found.length}/${r.persona.mustMatch.length} | ${r.shown.length} | ${r.violations.length} | ${right}/${fields} | ${g("language")} | ${g("grounded")} | ${g("noCertainty")} | ${g("questions")} | ${[...new Set(r.providers)].join(", ") || "–"} |`;
    }),
    "",
    "## Details",
    "",
    "Personas with a miss, a violation, an error or a grade below 5.",
  ];

  for (const r of results) {
    const notes: string[] = [];
    if (r.error) notes.push(`error: ${r.error}`);
    const why = (s: string) => {
      const m = r.ranked.get(s);
      return m ? `${m.status}${m.missing.length ? `, missing ${m.missing.join(", ")}` : ""}` : "not_eligible";
    };
    for (const s of r.missed) notes.push(`missed ${s} (${why(s)})`);
    for (const s of r.violations) notes.push(`violation ${s} (${why(s)})`);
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

  const schemes = (await listSchemes()).filter((s) => s.reviewed);
  const client = new Anthropic({ maxRetries: 2 });
  const started = Date.now();
  let done = 0;
  const results = await pool(personas, Number(args.concurrency), async (p) => {
    const r = await runPersona(p, client, schemes);
    const g = r.grade ? CRITERIA.map((c) => r.grade![c].score).join("/") : "–";
    console.log(
      `[${++done}/${personas.length}] ${p.id}: found ${r.found.length}/${p.mustMatch.length} (shown ${r.shown.length}), violations ${r.violations.length}, grades ${g}${r.error ? `, ERROR ${r.error}` : ""}`,
    );
    return r;
  });

  mkdirSync(OUT_DIR, { recursive: true });
  for (const r of results) {
    const { persona, cards, ranked, ...rest } = r;
    writeFileSync(
      path.join(OUT_DIR, `${persona.id}.json`),
      JSON.stringify({ id: persona.id, cards: Object.fromEntries(cards), ranked: Object.fromEntries(ranked), ...rest }, null, 2),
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
