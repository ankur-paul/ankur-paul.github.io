# Benefits assistant

A chat assistant that helps people in Punjab find government welfare schemes they qualify for, in Punjabi, Hindi
or English. Live at <https://tr103-ankur.vercel.app>. The plan is in [PLAN.md](PLAN.md).

## Env vars

Copy `.env.example` to `.env.local` (or run `vercel env pull .env.local`) and fill in:

| Name | What |
|---|---|
| `ANTHROPIC_API_KEY` | Claude, the main LLM |
| `GEMINI_API_KEY` | Gemini, the fallback LLM and the embeddings for search |
| `DATABASE_URL` | Neon Postgres with pgvector |
| `IP_HASH_SALT` | salt for hashing IPs in the rate limit (`openssl rand -hex 32`) |

`npm run env:check` says which are missing. The Vercel project has all four in every environment, and all
environments share one database.

## Run locally

```bash
npm ci
npm run db:migrate   # create the tables; safe to rerun
npm run seed         # upsert the reviewed schemes in data/schemes/ and embed their chunks
npm run dev          # http://localhost:3000
```

`npm run seed -- --file data/schemes/<slug>.json` seeds one scheme. The Gemini key is on the free tier, which
embeds 100 texts a minute, and a full seed embeds about 300, so seed a few files at a time if it hits a 429.

## Check

```bash
npm test             # unit tests
npm run lint
npm run validate     # every scheme file against the schema
npm run eval:match   # eligibility engine against the test personas
npm run eval:chat -- --limit 3   # the real agent on persona chats, graded by Claude; spends API credit
```

## Deploy

The Vercel project `tr103-ankur` has Root Directory `project`, so deploy from the repo root, not from `project/`:

```bash
cd ..                # repo root, linked with `vercel link --project tr103-ankur`
vercel deploy --prod
```

`.vercelignore` at the root keeps `.env*` files out of the upload. The project is also connected to the GitHub
repo, so a push to `main` deploys production too. After changing schema or scheme files, run `db:migrate` and
`seed` against the shared `DATABASE_URL`.
