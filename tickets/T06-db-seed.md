# T06 — Database schema, seed script and basic scheme detail page
**Status:** DONE
**Prereqs:** T04, T05 · **Branch:** t06-db-seed

## Goal
Scheme files load into Postgres and `/scheme/[slug]` shows one from the database. Creates every table up front
so T13 and T20 only use them. Decisions: PLAN.md §3.3, §6, §7.

## Scope / files
- `lib/db/schema.sql` (idempotent): `create extension if not exists vector`; tables
  `schemes(slug text pk, data jsonb not null, level text, categories text[], reviewed bool, updated_at timestamptz)`,
  `scheme_chunks(id serial pk, scheme_slug text references schemes on delete cascade, section text, ord int,
  content text, embedding vector(768), unique(scheme_slug, section, ord))` with an HNSW index on
  `embedding vector_cosine_ops`,
  `rate_limits(ip_hash text, window_start timestamptz, count int, primary key(ip_hash, window_start))`,
  `chat_logs(id bigserial pk, created_at timestamptz default now(), lang text, provider text, turns jsonb,
  tool_calls jsonb, latency_ms int, input_tokens int, output_tokens int)`.
- `lib/db/client.ts`: `sql` from `@neondatabase/serverless` (`neon(process.env.DATABASE_URL!)`).
- `lib/db/queries.ts`: `getScheme(slug): Promise<Scheme | null>`, `listSchemes(): Promise<Scheme[]>`,
  `upsertScheme(s: Scheme)`.
- `scripts/migrate.ts`: runs `schema.sql`.
- `scripts/seed.ts`: validates (same rules as `validate`) and upserts every `data/schemes/*.json`, or only
  `--file <path>`. Refuses `reviewed: false` unless `--allow-unreviewed`. Prints counts. Leave a clearly marked
  spot after the upsert where T13 adds chunking + embedding.
- `app/scheme/[slug]/page.tsx` (server component): name (in the current language if present, else English),
  summary, benefits, eligibility text, documents list, steps, "Apply on official site" button (`applyUrl`),
  sources, "Last verified …". `notFound()` for an unknown slug. Strings under `scheme.*` in all three files.

## Details
- `scheme.*` keys: `benefits eligibility documents steps apply sources lastVerified notFound` ("Benefits",
  "Who can apply", "Documents needed", "How to apply", "Apply on official site", "Sources", "Last verified {date}",
  "Scheme not found").
- Status badge, checklist and "Ask about this scheme" are T19, not here.
- Done as built:
  - The per-file check moved from `scripts/validate.ts` to `lib/schema/scheme-file.ts` (`checkSchemeFile`,
    `listSchemeFiles`), so validate and seed share it. The seed's pure part is `planSeed()` in `lib/db/seed.ts`.
  - Seed: any invalid file stops it before it writes anything. Unreviewed files are skipped and listed, and the
    run exits 1, unless `--allow-unreviewed` is given.
  - `scripts/*.ts` run as CommonJS under tsx (no top-level await), so the DB scripts wrap their work in `main()`.
  - `migrate.ts` strips `--` comments from `schema.sql` and runs it one statement at a time, since Neon's HTTP
    driver takes one statement per query.
  - The page sets `export const instant = false`: it blocks on the DB read, so an unknown slug gets a real 404
    (behind Suspense it would stream with a 200). It has its own translated `not-found.tsx`.
  - English scheme text on the page carries `lang="en"`, and the name uses the UI language when the file has it.
  - The chat page's header became `components/site-header.tsx`, shared with the scheme page.

## Tests
- `tests/db/seed.test.ts`: the seed's file-loading and reviewed-filter logic (pure part, no DB).

## Check
`npm run db:migrate` (twice: no error), `npm run seed -- --file tests/fixtures/scheme-valid.json --allow-unreviewed`,
open http://localhost:3000/scheme/sample-scholarship: every section shows; `/scheme/nope` → not-found page.

## Done when
- [x] Migration creates all four tables and is safe to re-run
- [x] Seed upserts files and refuses unreviewed ones without the flag
- [x] `/scheme/[slug]` renders from the DB in all three UI languages
- [x] Committed: `T06: database, seed and scheme page`
