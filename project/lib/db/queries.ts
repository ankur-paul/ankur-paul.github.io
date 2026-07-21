import { SchemeSchema, type Scheme } from "../schema/scheme";
import { sql } from "./client";

// Rows are parsed on the way out, so a row seeded under an older schema fails loudly instead of rendering wrong.
function toScheme(row: Record<string, unknown>): Scheme {
  return SchemeSchema.parse(row.data);
}

export async function getScheme(slug: string): Promise<Scheme | null> {
  const rows = await sql`select data from schemes where slug = ${slug}`;
  return rows.length > 0 ? toScheme(rows[0]) : null;
}

export async function listSchemes(): Promise<Scheme[]> {
  const rows = await sql`select data from schemes order by slug`;
  return rows.map(toScheme);
}

/** Inserts the scheme or replaces the row with the same slug. */
export async function upsertScheme(s: Scheme): Promise<void> {
  await sql`
    insert into schemes (slug, data, level, categories, reviewed, updated_at)
    values (${s.slug}, ${JSON.stringify(s)}::jsonb, ${s.level}, ${s.categories}, ${s.reviewed}, now())
    on conflict (slug) do update set
      data = excluded.data,
      level = excluded.level,
      categories = excluded.categories,
      reviewed = excluded.reviewed,
      updated_at = excluded.updated_at`;
}

/** Replaces every chunk of a scheme in one transaction, so re-seeding never duplicates or half-writes them. */
export async function replaceSchemeChunks(
  slug: string,
  chunks: { section: string; ord: number; content: string; embedding: number[] }[],
): Promise<void> {
  await sql.transaction([
    sql`delete from scheme_chunks where scheme_slug = ${slug}`,
    ...chunks.map(
      (c) => sql`
        insert into scheme_chunks (scheme_slug, section, ord, content, embedding)
        values (${slug}, ${c.section}, ${c.ord}, ${c.content}, ${JSON.stringify(c.embedding)}::vector)`,
    ),
  ]);
}

/** One /api/chat request for debugging and evaluation (PLAN.md §3.3). Callers must pass no IP and no profile. */
export type ChatLog = {
  lang: string;
  provider: string;
  turns: { role: "user" | "assistant"; text: string }[];
  toolCalls: string[];
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
};

export async function insertChatLog(log: ChatLog): Promise<void> {
  await sql`
    insert into chat_logs (lang, provider, turns, tool_calls, latency_ms, input_tokens, output_tokens)
    values (${log.lang}, ${log.provider}, ${JSON.stringify(log.turns)}::jsonb, ${JSON.stringify(log.toolCalls)}::jsonb,
            ${log.latencyMs}, ${log.inputTokens}, ${log.outputTokens})`;
}
