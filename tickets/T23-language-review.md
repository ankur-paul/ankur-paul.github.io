# T23 — (you) Native-speaker check of Punjabi and Hindi text
**Status:** BLOCKED (needs human: native-speaker review)
**Prereqs:** T19, T20 · **Branch:** t23-language-review

## Goal
The interface text in `messages/pa.json` and `messages/hi.json` reads naturally to native speakers, and a few
sample chat replies in each language sound right. Human ticket: agents don't take it.

## Scope / files
`messages/pa.json`, `messages/hi.json`; notes on any reply-style issues for the prompt (Claude applies them).

## Details
Read every string in context in the running app; fix wording; try 3 chats per language and note anything
unnatural (formality, script mixing, translated scheme names that should stay official).

## Tests
`npm test` (i18n key test) still passes after edits.

## Check
Click through landing, chat, profile sheet, scheme page and error messages in ਪੰਜਾਬੀ and हिन्दी.

## Done when
- [ ] Corrections committed; reply-style notes handed to Claude
- [ ] Committed: `T23: Punjabi and Hindi text review`
