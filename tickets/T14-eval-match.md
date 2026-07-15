# T14 — Test personas and eval:match
**Status:** DONE
**Prereqs:** T08, T09, T12 · **Branch:** t14-eval-match

## Goal
About 30 personas with the schemes each must and must not match, and `npm run eval:match` that scores the
eligibility engine on the reviewed data. Fixes found here go into the data or the engine (engine fixes test-first).
T22 reuses the personas for chat evaluation. Decisions: PLAN.md §8.

## Scope / files
- `eval/personas/<id>.json`: `{ id, lang: "en"|"pa"|"hi", description, profile: Profile, mustMatch: string[],
  mustNotMatch: string[], chatScript: string[] }`; `chatScript` = 2–4 user turns in `lang` that reveal the profile
  conversationally (romanized Punjabi/Hindi in a few). ~10 per language; cover every category, ages 16–75, SC/BC/
  General, farmers with different landholdings, students at different levels, widows, disability, BPL.
- `eval/run-match.ts`: loads reviewed schemes from `data/schemes`, runs `rank()` per persona, prints per-persona
  hits/misses/violations and a total; exit 1 on any missing `mustMatch` or present `mustNotMatch`.

## Details
`mustMatch` means status eligible or likely for the full profile. Base expectations on reading the scheme files,
not on the engine's output.

- Done as built: every persona has all 13 profile fields, so each scheme comes out eligible or not_eligible and
  "likely" never hides a gap. A `mustNotMatch` slug fails if `rank()` returns it at any status. Unknown slugs fail.
  `eval/persona.ts` holds `PersonaSchema` and `loadPersonas()` for T22 to reuse.
- Done as built, data fixes (no engine changes): `occupation` and `education` values were free text ("Owner
  cultivator farmer", "Class IX") that no profile could match, so they now use one vocabulary, written up in
  PLAN.md §3.2 (the profile.ts/scheme.ts comments point there). Scholarships now list `student` and the levels
  they cover (NMMSS used to match a 62-year-old widow). Minority added to merit-cum-means and Waqf Board
  scholarships, age 58+ to the Punjab old-age pension, and widow/divorcee/unmarried to the widow/destitute
  pension. Each one comes from the file's own text or notes. 27 files changed; re-seed the DB to pick them up.
- Done as built, open: `janani-suraksha-yojana.json` is `reviewed: true` but its `eligibilityText` and `notes`
  say `PLACEHOLDER`, `documents`/`steps` are empty and `maxLandholdingAcres` is 0. No persona checks it. It needs a
  fresh extraction and review.

## Tests
The eval is the test; engine changes go through `tests/eligibility/*`.

## Check
`npm run eval:match` → table of ~30 personas, all passing, exit 0.

## Done when
- [x] ~30 persona files across all three languages and all seven categories
- [x] `npm run eval:match` passes
- [x] Committed: `T14: personas and match eval`
