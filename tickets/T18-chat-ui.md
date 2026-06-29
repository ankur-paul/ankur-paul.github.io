# T18 — Chat UI: streaming, scheme cards, profile sheet, start over
**Status:** TODO
**Prereqs:** T17 · **Branch:** t18-chat-ui

## Goal
`/chat` is the working assistant: the user types (or picks a suggested start), sees the reply stream in, gets
scheme cards inline, can see and edit what the assistant knows about them, and can start over. Decisions:
PLAN.md §6, §5.4.

## Scope / files
- `lib/chat/stream.ts`: `streamChat(body, onEvent)` posting to `/api/chat` and parsing SSE from the response
  `ReadableStream`.
- `lib/chat/store.ts`: localStorage keys `ba.messages`, `ba.profile` (and existing `ba.lang`), each read/write in
  try/catch; works with storage unavailable.
- `app/chat/page.tsx` + `components/chat/`: `MessageList`, `Composer` (enter to send, disabled while streaming,
  1,000-char counter), `SchemeCard` (name in current language, status badge eligible/likely/need info, one-line
  benefit, "Details" → `/scheme/<slug>`), `ProfileSheet` (shadcn Sheet: list known fields with labels, edit,
  clear one, clear all), "Start over" (clears messages and profile after an inline confirm, no `confirm()` dialog).
  Cards from a `schemes` event render under the assistant message that produced them.
- Error events: show `t("limits." + code)` if that key exists, else `common.error`, with a "Try again" button that
  resends the last user message.
- Strings: under `chat.*` and `profile.*` (labels for every profile field and enum value) in all three files;
  `common.error` ("Something went wrong. Please try again.").

## Details
- Empty state: `chat.empty` plus 3 suggested starters (`chat.starter1..3`, e.g. "I'm a student looking for a
  scholarship", "I'm a farmer", "I need a pension for my mother").
- Autoscroll to bottom while streaming unless the user scrolled up.
- Don't touch `messages` sections other than `chat`, `profile`, `common.error` (T19 and T20 edit `scheme` and
  `limits` in parallel).

## Tests
- `tests/chat/stream.test.ts`: SSE parser handles split chunks and multiple events per chunk.
- `tests/i18n.test.ts` still passes (keys in all three files).

## Check
`npm run dev`, choose ਪੰਜਾਬੀ, send "ਮੈਂ 17 ਸਾਲ ਦੀ ਹਾਂ, SC, 12ਵੀਂ ਵਿੱਚ ਪੜ੍ਹਦੀ ਹਾਂ, ਲੁਧਿਆਣਾ": Punjabi reply streams,
scholarship cards appear, the profile sheet shows age/category/education; reload keeps the chat; Start over clears it.
Also check at 375px width.

## Done when
- [ ] Streaming chat with inline scheme cards works in all three languages
- [ ] Profile sheet shows, edits and clears fields; state survives reload
- [ ] Error events show a translated message and retry
- [ ] Committed: `T18: chat UI`
