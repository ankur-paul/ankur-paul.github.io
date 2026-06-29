# T26 — Stretch: voice input
**Status:** TODO
**Prereqs:** T18 · **Branch:** t26-voice

## Goal
*Stretch:* a mic button in the composer that turns speech into text in the chosen language, for users who find
typing hard. Decisions: PLAN.md §1 (Voice).

## Scope / files
- `components/chat/MicButton.tsx`: browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`),
  `lang` = `pa-IN` | `hi-IN` | `en-IN`; interim text fills the composer; tap again to stop. Hidden when unsupported.
- `components/chat/Composer.tsx`: place the button.
- Strings: `chat.micStart`, `chat.micStop`, `chat.micDenied`.

## Details
Text-to-speech is out of scope. No audio leaves the browser except through the browser's own speech service.

## Tests
manual: see Check.

## Check
Chrome on Android or desktop: tap the mic, speak a Punjabi sentence, the composer fills with Gurmukhi text;
Firefox: no mic button.

## Done when
- [ ] Mic button works in Chrome for all three languages and hides where unsupported
- [ ] Committed: `T26: voice input`
