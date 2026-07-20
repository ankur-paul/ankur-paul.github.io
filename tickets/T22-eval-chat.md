# T22 — eval:chat and LLM-graded answer check
**Status:** IN PROGRESS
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

## Tests
manual: see Check (the eval is the test).

## Check
`npm run eval:chat -- --limit 3` then the full run: `eval/results.md` shows mustMatch recall ≥ 90% and average
grades ≥ 4 after fixes.

## Done when
- [ ] `eval:chat` and grading run end to end and write `eval/results.md`
- [ ] Fixes applied and the final results recorded
- [ ] Committed: `T22: chat eval and fixes`
