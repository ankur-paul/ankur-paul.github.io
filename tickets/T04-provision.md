# T04 — (you) Add API keys and Neon database
**Status:** BLOCKED (needs human: API keys, Vercel login, Neon)
**Prereqs:** T03 · **Branch:** t04-provision

## Goal
The app has its four secrets locally and on Vercel: Claude, Gemini, Postgres, IP hash salt. Human ticket: agents
don't take it; the user does the steps (Claude can walk through them), then sets DONE. Decisions: PLAN.md §1, §9.

## Scope / files
No code. Only `project/.env.local` (gitignored) changes, plus this ticket's Status.

## Details
1. `npm i -g vercel`, `vercel login`, then in `project/`: `vercel link` (new project; root directory `project`).
2. Neon via the Vercel Marketplace (`vercel integration add neon`, or the dashboard: Storage → Neon), connected
   to this project. This adds `DATABASE_URL`.
3. Anthropic key at console.anthropic.com; set a monthly spend limit. `vercel env add ANTHROPIC_API_KEY` for
   development, preview and production.
4. Gemini key at aistudio.google.com; set a budget/cap. `vercel env add GEMINI_API_KEY` (all environments).
5. `openssl rand -hex 32` → `vercel env add IP_HASH_SALT` (all environments).
6. `vercel env pull .env.local`.
7. Sort out card billing for both providers now (Indian cards can be refused).

## Tests
manual: see Check.

## Check
`cd project && npm run env:check` → all four present, exit 0.

## Done when
- [ ] `npm run env:check` passes locally
- [ ] Spend limits set in both consoles
- [ ] Committed: `T04: provisioned keys and database` (Status DONE only)
