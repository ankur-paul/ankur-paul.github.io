# T25 — Week 4 report
**Status:** TODO
**Prereqs:** T21, T22, T23, T24 · **Branch:** t25-week4-report

## Goal
`pdfs/Week4.pdf` exists and shows in the site's Week 4 section. Topic: "Evaluation, Deployment and Polish".
T21 is an ordering prereq (Next Steps continuity).

## Scope / files
`reports/week4.tex` (`\reportweek{4}`), `pdfs/Week4.pdf` via `make -C reports week4`.

## Details
Source material: DONE tickets T22–T24 (and T26 if done), `eval/results.md`, `git log`. Same rules as T10.
Next Steps = future work (more schemes, voice, scheme updates, final report).

## Tests
manual: see Check.

## Check
`pdfinfo pdfs/Week4.pdf` → `Pages: 2`; site Week 4 shows it.

## Done when
- [ ] 2-page `pdfs/Week4.pdf` builds and shows on the site
- [ ] Committed: `T25: week 4 report`
