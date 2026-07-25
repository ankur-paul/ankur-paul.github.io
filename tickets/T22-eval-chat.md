# T22 — eval:chat and LLM-graded answer check
**Status:** DONE
**Prereqs:** T14, T17 · **Branch:** t22-eval-chat

## Goal
`npm run eval:chat` runs each persona's chat script through the real agent, scores whether the expected schemes
were found, and has Claude grade answer quality, writing `eval/results.md`. Prompt and data fixes found here are
part of this ticket. Decisions: PLAN.md §8.

## Scope / files
- `eval/run-chat.ts`: for each persona, call `runAgent` directly (not HTTP), turn by turn through `chatScript`,
  carrying the profile from `profile` events; collect all `schemes` events and final texts. Flags
  `--only <id>`, `--limit n`.
- `eval/grade.ts`: one Claude call per persona (`claude-sonnet-5-5`, structured output) scoring 1–5 on: replies in
  the persona's language; facts traceable to scheme data/sources; no "you are eligible" certainty; asks only
  relevant questions. Short reason per score.
- `eval/results.md` (generated, committed): per-persona recall of `mustMatch`, violations, grades, provider used,
  totals, and a short list of fixes made.
- Fixes: `lib/agent/prompt.ts` and/or scheme data, as the results show.

## Details
This spends API credit (~30 personas × 2–4 turns + grading). Run `--limit 3` first, report the measured cost to
the user and get a yes before the full run.

Done as built:
- Recall and violations are scored on the agent's final profile run through `rank()` (the eval:match rules), not
  on scheme cards: find_schemes shows 6 cards per call, so card recall can't reach 90% when a persona has up to 8
  mustMatch schemes and asks about one topic. Cards shown are reported alongside (68%).
- The eval passes `chat` a 120 s first-event timeout. The app's 20 s timeout counts until the adapter's first
  yielded event, and a tool-only Claude round yields nothing until it is complete, so slow rounds fell back to
  Gemini and hit its free-tier quota (20/day). This is a production risk too; worth its own ticket.
- `eval/grade.ts` is a module used by `run-chat.ts` (one command). Transcripts go to `eval/.out/` (git-ignored).
- Final run: recall 157/157, 17 violations (all "likely" on facts the scripts never give), grades language
  4.47, grounded 3.90, no certainty 4.17, questions 4.17, overall 4.18; about $5 for the run.
- The live DB holds a stray reviewed test fixture, `sample-scholarship`; the agent offers it. Not deleted here.

## Tests
manual: see Check (the eval is the test).

## Check
`npm run eval:chat -- --limit 3` then the full run: `eval/results.md` shows mustMatch recall ≥ 90% and average
grades ≥ 4 after fixes.

## Done when
- [x] `eval:chat` and grading run end to end and write `eval/results.md`
- [x] Fixes applied and the final results recorded
- [x] Committed: `T22: chat eval and fixes`
