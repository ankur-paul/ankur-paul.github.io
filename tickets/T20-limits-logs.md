# T20 — Rate limit, message cap, chat logs
**Status:** IN PROGRESS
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

## Tests
- `tests/limits/rate-limit.test.ts` with an in-memory store: 30 allowed, 31st blocked, new window resets.

## Check
Temporarily set the limit to 2, send 3 messages from the UI: the third shows the translated rate-limit message.
`select lang, provider, latency_ms from chat_logs order by id desc limit 3` shows rows, no IP column.

## Done when
- [ ] Rate limit, length cap and history cap enforced in `/api/chat`
- [ ] `chat_logs` rows written per request without personal data
- [ ] Committed: `T20: rate limit, caps and chat logs`
