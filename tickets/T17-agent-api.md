# T17 — Agent tools, agent loop and streaming /api/chat
**Status:** DONE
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
- Done as built:
  - `ToolCtx` also has `schemes()`: every reviewed scheme, read with `listSchemes()` at most once per request.
    `get_scheme`, `check_documents` and `search_scheme_info` use it too, so unreviewed schemes never reach the model.
  - `update_profile` has its own input schema: the Profile fields without numeric bounds (Claude's strict tool
    schemas reject `minimum`/`maximum`), `education` as an enum of the PLAN.md §3.2 levels and the occupation
    words in its description, checked against `ProfileSchema` after merging. It also takes
    `clear: ProfileField[]` to remove fields. Without it the model saved `maritalStatus: unmarried` and
    `punjabDomicile: true` for the Check message in 3 of 3 runs, then said it couldn't undo them; with it, it
    mostly saves only what the user said, and in the final run it cleared its own `disabilityPercent: 0` guess.
  - `runTools` runs `update_profile` calls first, one at a time, then the other calls in parallel, so they see the
    merged profile. Results go back in call order in one user message. Unknown tools, bad input and thrown errors
    become `isError` results and the loop goes on.
  - When the model wrote text in an earlier round, the next round's text starts with a paragraph break.
  - Round 6 ending in tool calls stops the loop without running them (logged); `done` follows.
  - `done` carries the last round's provider and the usage summed over rounds. Any `chat()` failure is
    `llm_unavailable`, anything else `internal`; bad bodies get a 400 with one `error` event. A client disconnect
    stops the loop at its next event, which aborts the model request.
  - No `runtime` export in the route: Next 16 with `cacheComponents` rejects it, and Node is the default.
  - Checked live on 2026-11-28, after merging T14 and `npm run seed -- --no-embed` (Gemini embeddings returned
    429, quota): the Check gives `profile` (age 19, SC, class-12, Ludhiana), `schemes` with free coaching, NMMSS
    and Mai Bhago among the cards and income/occupation as next questions, streamed `text` and `done`, in about
    20 s. A Punjabi follow-up was answered in Punjabi; a document question gave a `docs` event; a bad body gets
    400 + `error`; a client disconnect logs nothing. The Gemini fallback isn't exercised yet (same quota).
  - Data problems found, not fixed here: 28 scheme files have an empty `documents` list (the agent then says it
    has no list and gives the sources); the dev DB still has the `sample-scholarship` test row from T13, which holds
    the only embedded chunks, so `search_scheme_info` is thin until a full `npm run seed` gets through.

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
- [x] Five tools implemented and tested
- [x] `runAgent` loops tools to a final answer, max 6 rounds
- [x] `/api/chat` streams the six event types as in Check
- [x] Committed: `T17: agent loop and chat API`
