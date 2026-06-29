# T19 — Full scheme detail page: status, document checklist, ask handoff
**Status:** TODO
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

## Tests
- `tests/scheme/doc-checklist.test.ts`: missing-list logic.

## Check
With a profile from chatting, open a matched scheme: status matches the chat card; tick documents → "Still
needed" shrinks; reload keeps ticks; "Ask about this scheme" opens chat with the prefilled question answered.

## Done when
- [ ] Status panel, checklist and ask handoff work in all three languages
- [ ] Committed: `T19: scheme page status, checklist and ask`
