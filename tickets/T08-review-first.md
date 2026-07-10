# T08 — (you) Review the first 30 scheme files
**Status:** DONE
**Prereqs:** T07 · **Branch:** t08-review-first

## Goal
The first 30 scheme records are checked by a person against their sources, so matching and answers rest on
correct data. Human ticket: agents don't take it. Decisions: PLAN.md §7 step 3.

## Scope / files
`data/schemes/*.json` from T07 only.

## Details
For each file, open it beside its `sourceUrls`: fix wrong or missing eligibility fields, documents, steps and the
apply link; remove anything the source doesn't say; set `"reviewed": true`. A scheme that turns out closed or
not open to Punjab residents: delete its file and its `scripts/sources.ts` entry. Claude can help by
re-checking a file against its source on request.
- Done as built: the user approved all 30 files as extracted; none edited or deleted. Left as extracted (flagged in
  T07): punjab-old-age-pension has its age rule (women 58+, men 65+) only in `eligibility.notes`, pm-yasasvi has
  no `socialCategory`, and pm-kisan's sources are two PIB press releases.

## Tests
manual: see Check.

## Check
`npm run validate -- --require-reviewed` passes for every file.

## Done when
- [x] Every T07 file is reviewed (`reviewed: true`) or deleted
- [x] Committed: `T08: review first 30 schemes`
