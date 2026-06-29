# T17 — Agent tools, agent loop and streaming /api/chat
**Status:** TODO
**Prereqs:** T09, T13, T16 · **Branch:** t17-agent-api

## Goal
`POST /api/chat` runs the agent over the user's conversation and profile and streams SSE events: text, profile
updates, scheme matches, document checks. The chat UI (T18) renders them. Decisions: PLAN.md §2, §5.

## Scope / files
- `lib/agent/prompt.ts`: `SYSTEM_PROMPT` (byte-stable constant) with the rules in PLAN.md §5.2.
  The language and current profile go in a context text block at the start of the latest user turn
  (`<context>lang=pa; profile={…}</context>`), not in the system prompt, so caching holds.
- `lib/agent/tools/`: one file per tool, each `{ def: ToolDef; run(input, ctx): Promise<unknown> }`,
  `ctx = { profile: Profile; lang: Lang; emit(e: AgentEvent): void }`:
  - `update_profile` (partial Profile) → merges into `ctx.profile`, emits `profile`, returns the merged profile.
  - `find_schemes` (`{ category?: Category }`) → `rank()` over all reviewed schemes from the DB, top 6 +
    `nextQuestions`; emits `schemes` (slug, names, status, one-line benefit, missing).
  - `search_scheme_info` (`{ query: string; slug?: string }`) → `searchChunks`, returns chunks with source URLs.
  - `get_scheme` (`{ slug }`) → full record.
  - `check_documents` (`{ slug; have: string[] }`) → required vs have (case-insensitive contains), emits `docs`.
- `lib/agent/loop.ts`: `runAgent({ messages, profile, lang }): AsyncIterable<AgentEvent>`; calls `chat()`,
  runs tool calls (in parallel when several), appends results, repeats until no tool calls or 6 rounds; streams
  `text` deltas as they arrive; ends with `done` (provider, usage).
- `app/api/chat/route.ts`: Node runtime; body `{ messages: {role, text}[]; profile: Profile; lang: Lang }`
  validated with zod; responds `text/event-stream` with `event: <type>` / `data: <json>` lines for
  `text profile schemes docs error done` (PLAN.md §5.4). Errors → one `error` event with
  `{ code: "llm_unavailable" | "bad_request" | "internal" }` then close.

## Details
- Client messages carry plain text only; tool calls/results live only inside one request's loop.
- `find_schemes` reads schemes once per request (`listSchemes()`), reviewed only.
- No rate limiting or logging here (T20 adds both to this route).

## Tests
- `tests/agent/tools.test.ts`: each tool's `run` with stubbed DB/search (profile merge, ranking output shape,
  document diff).
- `tests/agent/loop.test.ts`: with a fake `chat()` that requests `update_profile` then `find_schemes` then answers:
  events arrive in order and the loop stops.

## Check
`npm run dev`, then
`curl -N -X POST localhost:3000/api/chat -H 'content-type: application/json' -d '{"messages":[{"role":"user","text":"I am 19, SC, studying in class 12 in Ludhiana"}],"profile":{},"lang":"en"}'`
→ `profile` event with age/socialCategory/education, `schemes` event listing scholarships, streamed `text`, `done`.

## Done when
- [ ] Five tools implemented and tested
- [ ] `runAgent` loops tools to a final answer, max 6 rounds
- [ ] `/api/chat` streams the six event types as in Check
- [ ] Committed: `T17: agent loop and chat API`
