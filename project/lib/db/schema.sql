-- Every table the app uses (PLAN.md §3.3). Safe to re-run: `npm run db:migrate`.
-- scripts/migrate.ts splits this file on semicolons, so keep them out of comments and strings.

create extension if not exists vector;

-- One row per scheme file. `data` is the whole validated file, the other columns are copies used for filtering.
create table if not exists schemes (
  slug text primary key,
  data jsonb not null,
  level text,
  categories text[],
  reviewed bool,
  updated_at timestamptz
);

-- Scheme text split by section, with Gemini embeddings (filled by T13).
create table if not exists scheme_chunks (
  id serial primary key,
  scheme_slug text references schemes on delete cascade,
  section text,
  ord int,
  content text,
  embedding vector(768),
  unique (scheme_slug, section, ord)
);

create index if not exists scheme_chunks_embedding_idx on scheme_chunks using hnsw (embedding vector_cosine_ops);

-- Requests per hashed IP per time window (T20).
create table if not exists rate_limits (
  ip_hash text,
  window_start timestamptz,
  count int,
  primary key (ip_hash, window_start)
);

-- One row per chat request, for debugging and evaluation (T20). No IP and no profile.
create table if not exists chat_logs (
  id bigserial primary key,
  created_at timestamptz default now(),
  lang text,
  provider text,
  turns jsonb,
  tool_calls jsonb,
  latency_ms int,
  input_tokens int,
  output_tokens int
);
