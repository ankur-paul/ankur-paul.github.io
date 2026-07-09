// Find the scheme chunks closest to a question. Backs the agent's search_scheme_info tool (PLAN.md §5.1).
import { sql } from "@/lib/db/client";
import { embed } from "./embed";

export type ChunkHit = {
  slug: string;
  section: string;
  content: string;
  /** Cosine similarity, 1 = same direction. */
  score: number;
  /** The scheme's sources, for citing. */
  sourceUrls: string[];
};

/** The `k` chunks (default 5) closest to the query, best first, optionally from one scheme only. */
export async function searchChunks(query: string, opts: { slug?: string; k?: number } = {}): Promise<ChunkHit[]> {
  const k = opts.k ?? 5;
  const [vector] = await embed([query], "query");
  const v = JSON.stringify(vector);

  // Unfiltered, the HNSW index finds the neighbours. With a slug, the scheme's handful of rows are fetched first
  // (`materialized` keeps the planner from going through the index), because the index's candidate list is
  // filtered after the search and could drop every chunk of a scheme that isn't among the closest overall.
  const rows = opts.slug
    ? await sql`
        with candidates as materialized (
          select scheme_slug, section, ord, content, embedding from scheme_chunks
          where scheme_slug = ${opts.slug} and embedding is not null
        )
        select c.scheme_slug as slug, c.section, c.content, 1 - (c.embedding <=> ${v}::vector) as score,
               s.data -> 'sourceUrls' as "sourceUrls"
        from candidates c join schemes s on s.slug = c.scheme_slug
        order by c.embedding <=> ${v}::vector, c.ord
        limit ${k}`
    : await sql`
        select c.scheme_slug as slug, c.section, c.content, 1 - (c.embedding <=> ${v}::vector) as score,
               s.data -> 'sourceUrls' as "sourceUrls"
        from scheme_chunks c join schemes s on s.slug = c.scheme_slug
        where c.embedding is not null
        order by c.embedding <=> ${v}::vector
        limit ${k}`;

  return rows.map((r) => ({
    slug: r.slug as string,
    section: r.section as string,
    content: r.content as string,
    score: Number(r.score),
    sourceUrls: (r.sourceUrls as string[] | null) ?? [],
  }));
}
