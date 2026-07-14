# T12 — (you) Review the remaining ~40 scheme files
**Status:** BLOCKED (needs human: hand review of scheme data)
**Prereqs:** T11 · **Branch:** t12-review-rest

## Goal
Every scheme record is checked by a person. Human ticket: agents don't take it. Same procedure as T08.

## Scope / files
`data/schemes/*.json` added by T11.

## Details
As T08: check against sources, fix, set `"reviewed": true`, or delete closed/irrelevant schemes with their
`sources.ts` entries.

## Tests
manual: see Check.

## Check
`npm run validate -- --require-reviewed` passes for every file.

## Done when
- [x] Every file reviewed or deleted
- [x] Committed: `T12: review remaining schemes`
