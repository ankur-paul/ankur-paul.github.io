// Turns official scheme pages into data/schemes/<slug>.json with Claude (PLAN.md §7).
//   npm run extract -- <slug> [<slug> ...]   these sources from scripts/sources.ts
//   npm run extract -- --all                 every source
//   add --force to overwrite files that already exist (otherwise they are skipped)
// HTML pages are sent as text (capped at MAX_SOURCE_CHARS per scheme); PDFs up to MAX_PDF_BYTES are sent
// to Claude as documents, since several departments publish their scheme rules only as PDFs.
// Prints one line per scheme: `ok`, `skip` or `FAIL`. Exits 1 if any scheme failed.
// Files come out with reviewed: false; a person checks them against the sources (T08, T12).
import "./load-env";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { constants } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { Agent } from "undici";
import { SchemeSchema, type Scheme } from "../lib/schema/scheme";
import { capText, htmlToText, MAX_SOURCE_CHARS } from "./html-to-text";
import { sources, type Source } from "./sources";

const MODEL = "claude-sonnet-5-5";
const CONCURRENCY = 4;
const FETCH_TIMEOUT_MS = 45_000;
const MAX_PDF_BYTES = 10 * 1024 * 1024;

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const schemesDir = path.join(projectDir, "data", "schemes");

/** What Claude fills in; the script sets the rest (slug, sourceUrls, lastVerified, reviewed). */
const ExtractedSchema = SchemeSchema.omit({ slug: true, sourceUrls: true, lastVerified: true, reviewed: true });

// Several Punjab government servers only speak TLS with legacy renegotiation, which OpenSSL 3 refuses
// by default. Allowing it is a client compatibility setting; certificates are still verified.
const dispatcher = new Agent({
  connect: { secureOptions: constants.SSL_OP_LEGACY_SERVER_CONNECT | constants.SSL_OP_ALLOW_UNSAFE_LEGACY_RENEGOTIATION },
});

const SYSTEM_PROMPT = `You turn official Indian government scheme pages and documents into one structured record for a benefits assistant used by residents of Punjab. People will decide whether to apply based on what you write, so accuracy matters more than completeness.

Rules:
- Use only facts stated in the provided source text. Do not add anything from your own knowledge of the scheme, even if you are confident it is true.
- Leave an eligibility field out when the text doesn't state that rule. Never guess or infer a limit. Leaving a field out means "the scheme has no such rule" to the matching engine, so only fill a field the text states.
- Put eligibility conditions that don't fit the fields (residence period, previous-year marks, family members already covered, one benefit per family, and so on) in eligibility.notes, in plain English.
- eligibilityText keeps the source's own wording of the eligibility rules, copied closely (you may drop navigation text and join broken lines).
- maxAnnualFamilyIncome is in INR per year: convert monthly figures (Rs. 5,000 a month is 60000) and lakh amounts (2.5 lakh is 250000).
- name.pa and name.hi only when the source gives the official name in Punjabi (Gurmukhi) or Hindi (Devanagari). Never translate a name yourself.
- summary: 2-3 plain English lines on what the scheme is and who it is for. benefits: what the person gets, with amounts as the source states them.
- documents and steps: as listed in the source; an empty list when the source lists none.
- mode: "online" if applying is only online, "offline" if only on paper or at an office, "both" if the source offers both. If the source doesn't say, choose from how it describes applying.
- applyUrl: only a URL that appears in the source text for applying. Leave it out otherwise.
- level: "state" for Government of Punjab schemes, "central" for Government of India schemes (including centrally sponsored ones run through the state).
- categories: the given primary category first, then any others that clearly apply.
- A source may describe several schemes (a state page listing all scholarships, for example). Use only the parts about the named scheme.
- If the sources disagree, prefer the most specific and most recent-looking source (Punjab's own rules over another state's copy, newer rates over older ones) and mention the conflict in eligibility.notes.`;

type Page = { url: string; text: string } | { url: string; pdf: Buffer };
type FetchResult = Page | { url: string; error: string };

async function fetchSource(url: string): Promise<FetchResult> {
  try {
    const response = await fetch(url, {
      dispatcher,
      redirect: "follow",
      headers: { "user-agent": "Mozilla/5.0 (compatible; benefits-assistant-extract/0.1)" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    } as RequestInit);
    if (!response.ok) return { url, error: `HTTP ${response.status}` };
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("pdf") || /\.pdf(?:$|[?#])/i.test(new URL(response.url).pathname)) {
      const pdf = Buffer.from(await response.arrayBuffer());
      if (pdf.subarray(0, 5).toString("latin1") !== "%PDF-") return { url, error: "not a PDF despite its name" };
      if (pdf.length > MAX_PDF_BYTES) return { url, error: `PDF too large (${(pdf.length / 1e6).toFixed(1)} MB)` };
      return { url, pdf };
    }
    const text = htmlToText(await response.text());
    if (text.length < 200) return { url, error: `only ${text.length} characters of text (page needs JavaScript?)` };
    return { url, text };
  } catch (error) {
    const cause = error instanceof Error ? (error.cause as { code?: string; message?: string } | undefined) : undefined;
    const reason = cause?.code ?? cause?.message ?? (error instanceof Error ? error.message : String(error));
    return { url, error: reason };
  }
}

const client = new Anthropic();

async function extract(source: Source, pages: Page[]): Promise<{ data: unknown; usage: string }> {
  const htmlPages = pages.filter((page) => "text" in page);
  const perPage = Math.floor(MAX_SOURCE_CHARS / Math.max(1, htmlPages.length));
  // PDFs first (documents before text works best), each followed by a line naming its URL.
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const page of pages) {
    if ("pdf" in page) {
      content.push(
        { type: "document", title: page.url, source: { type: "base64", media_type: "application/pdf", data: page.pdf.toString("base64") } },
        { type: "text", text: `The document above is the source at ${page.url}` },
      );
    }
  }
  const sourceText = htmlPages
    .map((page) => `<source url="${page.url}">\n${capText(page.text, perPage)}\n</source>`)
    .join("\n\n");
  content.push({
    type: "text",
    text: `${sourceText}\n\nScheme: ${source.slug}\nPrimary category: ${source.category}\n\nFill in the record for this scheme from the sources above.`.trimStart(),
  });

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "high", format: betaZodOutputFormat(ExtractedSchema) },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content }],
  });
  const message = await stream.finalMessage();

  if (message.stop_reason === "refusal") {
    throw new Error(`refused (${message.stop_details?.category ?? "no category"})`);
  }
  if (message.stop_reason !== "end_turn") throw new Error(`stopped early: ${message.stop_reason}`);
  if (!message.parsed_output) throw new Error("no structured output in the response");

  const usage = `${message.usage.input_tokens} in / ${message.usage.output_tokens} out`;
  return { data: message.parsed_output, usage };
}

function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Extracts one scheme and returns its output line. */
async function run(source: Source, force: boolean): Promise<{ line: string; failed: boolean }> {
  const file = path.join(schemesDir, `${source.slug}.json`);
  if (existsSync(file) && !force) return { line: `skip ${source.slug} (exists; --force to redo)`, failed: false };

  const results = await Promise.all(source.urls.map(fetchSource));
  const pages = results.filter((r): r is Page => !("error" in r));
  const failures = results.filter((r): r is { url: string; error: string } => "error" in r);
  const warnings = failures.map((f) => `${f.url}: ${f.error}`);
  if (pages.length === 0) {
    return { line: `FAIL ${source.slug}: no source could be fetched (${warnings.join("; ")})`, failed: true };
  }

  let extracted: { data: unknown; usage: string };
  try {
    extracted = await extract(source, pages);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { line: `FAIL ${source.slug}: ${reason}`, failed: true };
  }

  const fields = ExtractedSchema.parse(extracted.data);
  const fetchFailures = failures.map((f) => `source fetch failed: ${f.url} (${f.error})`);
  const notes = [fields.eligibility.notes, ...fetchFailures].filter(Boolean).join(" ");
  const categories = [source.category, ...fields.categories.filter((c) => c !== source.category)];

  const scheme: Scheme = {
    slug: source.slug,
    ...fields,
    categories,
    eligibility: { ...fields.eligibility, ...(notes ? { notes } : {}) },
    sourceUrls: pages.map((page) => page.url),
    lastVerified: today(),
    reviewed: false,
  };
  const checked = SchemeSchema.safeParse(scheme);
  if (!checked.success) {
    const issues = checked.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    return { line: `FAIL ${source.slug}: invalid record (${issues})`, failed: true };
  }

  mkdirSync(schemesDir, { recursive: true });
  writeFileSync(file, JSON.stringify(checked.data, null, 2) + "\n");
  const extra = warnings.length > 0 ? `; warning: ${warnings.join("; ")}` : "";
  return { line: `ok ${source.slug} (${pages.length} page(s), ${extracted.usage}${extra})`, failed: false };
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const all = args.includes("--all");
  const slugs = args.filter((arg) => !arg.startsWith("--"));

  if (!all && slugs.length === 0) {
    console.error("usage: npm run extract -- <slug> [<slug> ...] | --all  [--force]");
    process.exit(2);
  }
  const unknown = slugs.filter((slug) => !sources.some((s) => s.slug === slug));
  if (unknown.length > 0) {
    console.error(`not in scripts/sources.ts: ${unknown.join(", ")}`);
    process.exit(2);
  }
  const chosen = all ? sources : sources.filter((s) => slugs.includes(s.slug));

  let failed = 0;
  let next = 0;
  async function worker() {
    while (next < chosen.length) {
      const source = chosen[next++];
      const result = await run(source, force);
      if (result.failed) failed++;
      console.log(result.line);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, chosen.length) }, worker));

  if (failed > 0) {
    console.error(`\n${failed} of ${chosen.length} scheme(s) failed`);
    process.exit(1);
  }
}

main();
