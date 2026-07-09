# T13 — Retrieval: chunking, embeddings, search
**Status:** DONE
**Prereqs:** T06 · **Branch:** t13-retrieval

## Goal
Scheme text is chunked and embedded into `scheme_chunks`, and `searchChunks()` returns the most relevant chunks
for a question in any of the three languages. Backs the agent's `search_scheme_info` tool (T17).
Decisions: PLAN.md §1 (embeddings), §3.3, §5.1.

## Scope / files
- `lib/retrieval/chunk.ts`: `chunkScheme(s: Scheme): { section; ord; content }[]`; sections `summary`
  (summary + benefits), `eligibility` (eligibilityText + notes), `documents`, `steps`; each content starts with the
  scheme's English name; split sections over 1,500 chars on paragraph/bullet boundaries.
- `lib/retrieval/embed.ts`: `embed(texts: string[], kind: "document" | "query"): Promise<number[][]>` with the
  Gemini embedding model through `@google/genai`, 768 output dimensions, batched. Confirm the current model ID and
  the dimension/task-type parameters from the installed package's docs/types.
- `scripts/seed.ts`: at T06's marked spot, for each upserted scheme delete its chunks and insert fresh ones with
  embeddings; `--no-embed` skips this.
- `lib/retrieval/search.ts`: `searchChunks(query: string, opts?: { slug?: string; k?: number }):
  Promise<{ slug; section; content; score; sourceUrls }[]>` (cosine distance, default k = 5).
- `scripts/search.ts`: `npm run search -- "<query>" [--slug x]` prints score, slug, section, first 120 chars.

## Details
Re-running seed must not duplicate chunks (delete-then-insert per scheme inside one transaction or batch).

Done as built:
- Model is `gemini-embedding-001`. The key also offers `gemini-embedding-2`, but in `@google/genai` 3.6.1 it folds
  a list of texts into one embedding, so batching would need a request per text. 001 batches 100 texts a request,
  takes `RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY` task types, and ranked English, Punjabi and Hindi queries
  correctly in a probe. Its 768-dim output isn't unit length, so `embed()` normalises it.
- Chunks start with `<English name> — <section label>` (e.g. "Documents needed"), so the section's topic is in
  the embedded text too. Empty sections (no documents or steps) give no chunk.
- `seed.ts` chunks and embeds every scheme before its first write, so a Gemini error leaves the database as it
  was, and ~70 schemes cost a few requests instead of one each. Rows are replaced by `replaceSchemeChunks()` in
  `lib/db/queries.ts`, one transaction per scheme.
- `searchChunks()` with a slug reads that scheme's rows through a materialized CTE instead of the HNSW index,
  which filters after its search and could return none of a scheme's chunks. `npm run search` also takes `--k`.
- The Check ran on four throwaway schemes (widow pension, old-age pension, housing, health) because no scheme
  files exist yet (T07). The widow-pension documents chunk came first for the English, Punjabi and Hindi
  queries; re-seeding kept 4 chunks per scheme; `--no-embed` left chunks alone. The throwaway schemes were then
  deleted. Rerun the Check once T07's files are seeded.

## Tests
- `tests/retrieval/chunk.test.ts`: sections present, name prefix, long-section splitting.

## Check
`npm run seed -- --allow-unreviewed` (embeds), then `npm run search -- "widow pension documents"` and
`npm run search -- "ਵਿਧਵਾ ਪੈਨਸ਼ਨ ਲਈ ਕਿਹੜੇ ਕਾਗਜ਼"`: top results are pension-scheme document chunks.

## Done when
- [x] Seed fills `scheme_chunks` with 768-dim embeddings, idempotently
- [x] `npm run search` returns relevant chunks for English and Punjabi queries
- [x] Chunk tests pass
- [x] Committed: `T13: chunking, embeddings and search`
