# T16 — LLM module with Claude→Gemini fallback
**Status:** DONE
**Prereqs:** T04 · **Branch:** t16-llm

## Goal
One `chat()` call that streams a model turn (text and tool calls) from Claude Sonnet 5.5 and falls back to Gemini
when Claude fails before its first token. The agent loop (T17) builds on it. Decisions: PLAN.md §5.3.

## Scope / files
- `lib/llm/types.ts`: provider-neutral `Msg = { role: "user" | "assistant"; parts: Part[] }`,
  `Part = { type: "text"; text } | { type: "tool_call"; id; name; input } | { type: "tool_result"; id; content;
  isError? }`; `ToolDef = { name; description; input: z.ZodObject }`;
  `LlmEvent = { type: "text"; delta } | { type: "tool_call"; id; name; input } |
  { type: "done"; provider: "claude" | "gemini"; stopReason; usage: { input; output } }`.
- `lib/llm/anthropic.ts`, `lib/llm/gemini.ts`: adapters `(req) => AsyncIterable<LlmEvent>` converting the neutral
  history and tools to each SDK's format.
- `lib/llm/index.ts`: `chat(req: { system: string; messages: Msg[]; tools: ToolDef[]; effort?: "low" | "medium" |
  "high" }, deps?)`: async generator; tries Claude; on rate limit, 5xx, timeout (no first event within 20s) or
  connection error **before any event was yielded**, retries the same request on Gemini; after the first event,
  errors propagate. Adapters injectable through `deps` for tests.
- `scripts/llm-ping.ts`: `npm run llm:ping -- "<msg>" [--force-fallback]` prints the streamed text and the provider.

## Details
- Before coding the Claude adapter, read the claude-api skill: `typescript/claude-api/README.md`,
  `streaming.md`, `tool-use.md`, and `shared/model-migration.md` → Migrating to Claude Sonnet 5.5. Then decide the
  thinking setting so plain-text history across turns stays valid (likely `thinking: { type: "between_tools" }`
  at low effort for chat; record the decision under Done as built).
- Claude: model `claude-sonnet-5-5`, streaming, `maxRetries: 1`, prompt caching on system + tools (byte-stable),
  tools with `strict: true` and `tool_choice: auto`, server-side refusal fallback (`fallbacks: "default"` with its
  beta), check `stop_reason` before running tools, typed SDK errors (no string matching).
- Gemini: the current Flash model via `@google/genai` with function declarations; confirm the model ID from the
  installed package. Tool input JSON schema from `z.toJSONSchema`.
- `--force-fallback` makes the Claude adapter throw a fake 529.

- Done as built:
  - Thinking: `thinking: { type: "between_tools" }` at effort `low` (the request's `effort`, default `low`). No
    extended thinking, so a history that keeps no thinking blocks is valid on every turn; `between_tools` also
    allows stripping the progress-note thinking blocks it returns, so the adapter drops them. Adaptive thinking
    would need those blocks replayed unchanged in the tool loop, which the neutral `Msg` can't carry.
  - `ToolCallPart` has an optional `geminiSignature`: Gemini 3 rejects its own function calls replayed without
    their thought signature. Calls Claude made are sent with Google's documented placeholder
    `skip_thought_signature_validator`. `StopReason` is `end_turn | tool_use | max_tokens | refusal | other`.
  - `eager_input_streaming` is off: tool inputs are small, and buffered input keeps the API's `strict` validation.
    Tool calls are emitted once the turn ends with `stop_reason: "tool_use"` (never after `max_tokens` or
    `refusal`), and only those after the last `fallback` block, as the server-side fallback docs require.
  - Caching: breakpoint on the system block (covers tools + system) plus top-level auto-caching for the history.
  - Gemini: `gemini-3.8-flash` (the Flash ID in `@google/genai` 3.6.1), `parametersJsonSchema` from
    `z.toJSONSchema`, `thinkingLevel` from effort. SDK retries are off (`attempts: 1`): its default of 5 attempts
    with backoff up to 60 s held a 503 open for minutes. `chat()` applies the 20 s first-event timeout to Gemini
    too, so a stalled fallback fails with `FirstEventTimeoutError` (provider `gemini`) instead of hanging.
  - SSE `error` events with no HTTP status (`overloaded_error`, `api_error`, `rate_limit_error`) count as
    transient, read from the typed `APIError.type`, not from the message.
  - Checked live on 2026-11-28: both pings pass, and a Claude tool round trip (call, result, final answer)
    works. A live Gemini tool round trip is not checked yet: Gemini returned 503 (high demand) and then 429
    (quota exceeded) for the rest of the session. The conversion is unit-tested; the first real check will be
    `eval:chat` or a forced fallback in T17.

## Tests
- `tests/llm/fallback.test.ts` with fake adapters: Claude ok → only Claude used; Claude throws before first event →
  Gemini used, `done.provider === "gemini"`; Claude throws after a text event → error propagates, no Gemini;
  first-token timeout → Gemini.
- `tests/llm/convert.test.ts`: neutral history ↔ each provider's message shape (tool call + result round-trip).

## Check
`npm run llm:ping -- "Say hello in Punjabi"` → Punjabi text, `provider: claude`.
`npm run llm:ping -- "Say hello in Punjabi" --force-fallback` → `provider: gemini`.

## Done when
- [x] `chat()` streams text and tool calls from both providers through one neutral type
- [x] Fallback rules behave as in Tests
- [x] `llm:ping` works both ways
- [x] Committed: `T16: LLM module with Gemini fallback`
