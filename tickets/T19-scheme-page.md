# T19 — Full scheme detail page: status, document checklist, ask handoff
**Status:** DONE
**Prereqs:** T18 · **Branch:** t19-scheme-page

## Goal
The scheme page tells the user where they stand and what they still need: their match status, a document
checklist showing what's missing, the apply link, and a button that takes the scheme back into the chat.
Decisions: PLAN.md §6.

## Scope / files
- `app/scheme/[slug]/page.tsx`: add a client component `components/scheme/StatusPanel.tsx` that reads
  `ba.profile`, runs `match()` and shows the status badge plus which rules passed/failed/are unknown (labels from
  `profile.*`).
- `components/scheme/DocChecklist.tsx`: checkbox per required document, persisted in `ba.docs.<slug>`; below it
  "Still needed: …" or "You have everything listed".
- "Ask about this scheme" button → `/chat?ask=<slug>`. In `app/chat/page.tsx`, on load with `ask`, send
  `t("scheme.askPrefill", { name })` as the user's first message (one-time; remove the param after). No change to
  `/api/chat`.
- Strings under `scheme.*` only (`status*`, `stillNeeded`, `haveAll`, `ask`, `askPrefill`:
  "Tell me about {name}. Am I eligible, and what do I need?").

## Details
Ordering note: T19 waits for T18 because both touch `app/chat/page.tsx`.

Done as built:
- The checklist logic and its localStorage store are in `lib/scheme/docs.ts` (`stillNeeded`, `toggle`, `docsStore`).
- The status badge reuses `chat.status.*` for eligible / likely / need info, so it reads exactly like the chat card;
  only `scheme.statusNotEligible` is new. Extra strings: `statusTitle`, `statusMet`, `statusNotMet`,
  `statusUnknown`, `statusHint`, `docsHint`.
- `app/chat/page.tsx` doesn't await the prefill: it passes `Chat` a promise of the question, so the page shell
  stays instant (awaiting `searchParams` and the DB at the top tripped Next 16's instant-navigation check). `?ask=`
  in the address bar is the one-time token: `Chat` drops it with `history.replaceState` before sending, so reload
  or Back never resends. An unknown slug opens the chat as usual.
- "Start over" in the chat also clears every `ba.docs.*` key and the in-memory ticks (`clearAllTicked()`, called
  from `clearStored()`), so the next person on a shared phone starts with an empty checklist. Added on request
  after the ticket was merged.

## Tests
- `tests/scheme/doc-checklist.test.ts`: missing-list logic.

## Check
With a profile from chatting, open a matched scheme: status matches the chat card; tick documents → "Still
needed" shrinks; reload keeps ticks; "Ask about this scheme" opens chat with the prefilled question answered.

## Done when
- [x] Status panel, checklist and ask handoff work in all three languages
- [x] Committed: `T19: scheme page status, checklist and ask`
