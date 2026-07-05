# T13 — Retrieval: chunking, embeddings, search
**Status:** IN PROGRESS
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

## Tests
- `tests/retrieval/chunk.test.ts`: sections present, name prefix, long-section splitting.

## Check
`npm run seed -- --allow-unreviewed` (embeds), then `npm run search -- "widow pension documents"` and
`npm run search -- "ਵਿਧਵਾ ਪੈਨਸ਼ਨ ਲਈ ਕਿਹੜੇ ਕਾਗਜ਼"`: top results are pension-scheme document chunks.

## Done when
- [ ] Seed fills `scheme_chunks` with 768-dim embeddings, idempotently
- [ ] `npm run search` returns relevant chunks for English and Punjabi queries
- [ ] Chunk tests pass
- [ ] Committed: `T13: chunking, embeddings and search`
