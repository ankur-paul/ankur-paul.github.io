# T20 — Rate limit, message cap, chat logs
**Status:** DONE
**Prereqs:** T17 · **Branch:** t20-limits-logs

## Goal
The public chat API can't be drained: 30 messages per IP per hour, capped message and history size, and every
request logged without personal data for debugging and evaluation. Decisions: PLAN.md §9, §3.3.

## Scope / files
- `lib/limits/rate-limit.ts`: `hashIp(ip)` = SHA-256 of `IP_HASH_SALT + ip`;
  `checkAndCount(ipHash, store = dbStore): Promise<{ allowed: boolean; remaining: number }>` with an hourly window
  (`date_trunc('hour', now())`), upsert-increment in `rate_limits`; limit 30.
- `app/api/chat/route.ts` (only edit after T17): before the agent runs: IP from the first `x-forwarded-for` entry;
  over the limit → `error` event `{ code: "rate_limited" }`; last user message over 1,000 chars →
  `{ code: "too_long" }`; keep only the last 20 messages. After `done`: insert into `chat_logs`
  (lang, provider, last user text + assistant text, tool names, latency, token usage). No IP, no profile.
- Strings: `limits.rate_limited` ("You've sent a lot of messages. Please try again in an hour."),
  `limits.too_long` ("That message is too long. Please keep it under 1,000 characters."),
  `limits.llm_unavailable` ("The assistant is busy right now. Please try again in a minute.") in all three files,
  inside `limits` only.

## Details
Logging failures must not break the response (catch and console.error).

Done as built:
- Tool names reach the route through a new optional `onToolCall(name)` in `runAgent`'s deps. Only names are
  logged: `update_profile` inputs are profile facts. The insert is `insertChatLog` in `lib/db/queries.ts`.
- `ErrorCode` gained `rate_limited` and `too_long`. Responses: `too_long` is HTTP 413, `rate_limited` 429.
  The length check runs before the rate limit, so an over-long message isn't counted. Blocked requests count.
- If `rate_limits` can't be reached, the request goes through (logged with console.error).
- The 20-message window drops leading assistant messages so the history starts on a user turn.
- The log row is written after `done` is sent but before the stream closes, so the function stays alive for it.
- Check run with curl (T18's UI isn't on main yet): limit 2, three messages from one `x-forwarded-for` gave
  200, 200, then `{ code: "rate_limited" }` with 429; 1,001 characters gave `too_long`. `chat_logs` had both
  rows (lang `pa`, provider `claude`, latency, tokens, tool names) and has no IP or profile column. The
  translated message in the UI is for T18 to show. The Punjabi and Hindi strings are for T23's review.
- Not covered: older user and assistant messages in the window have no size cap, so a hand-made request could
  still send a large history.

## Tests
- `tests/limits/rate-limit.test.ts` with an in-memory store: 30 allowed, 31st blocked, new window resets.

## Check
Temporarily set the limit to 2, send 3 messages from the UI: the third shows the translated rate-limit message.
`select lang, provider, latency_ms from chat_logs order by id desc limit 3` shows rows, no IP column.

## Done when
- [x] Rate limit, length cap and history cap enforced in `/api/chat`
- [x] `chat_logs` rows written per request without personal data
- [x] Committed: `T20: rate limit, caps and chat logs`
