# T11 — Remaining ~40 schemes
**Status:** IN PROGRESS
**Prereqs:** T07 · **Branch:** t11-extract-rest

## Goal
The dataset reaches about 70 schemes across all seven categories, extracted and valid, ready for review (T12).
Decisions: PLAN.md §7 (category targets).

## Scope / files
- `scripts/sources.ts`: append 38–40 entries after the T07 ones: education 6, women_child 8, housing_food 8,
  health 6, jobs_loans 10 (e.g. PMAY, NFSA ration/Atta-Dal, Ujjwala, Ayushman Bharat PM-JAY, Punjab's state health
  insurance scheme, Ashirwad, Sukanya Samriddhi, maternity benefit, PM Mudra, PMEGP, Punjab skill/employment
  schemes). Official URLs only; no duplicates of existing slugs.
- `data/schemes/*.json`: the new files via `npm run extract -- --all`.

## Details
Same extraction rules as T07 (the script skips existing files). Don't edit T07's files.

## Tests
manual: see Check.

## Check
`ls data/schemes/*.json | wc -l` ≈ 70; `npm run validate` all `ok`.

## Done when
- [ ] `scripts/sources.ts` covers all seven categories (~70 entries)
- [ ] New files extracted, valid, `reviewed: false`
- [ ] Committed: `T11: remaining schemes extracted`
