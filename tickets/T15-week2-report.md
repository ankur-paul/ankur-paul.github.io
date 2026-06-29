# T15 — Week 2 report
**Status:** TODO
**Prereqs:** T10, T13, T14 · **Branch:** t15-week2-report

## Goal
`pdfs/Week2.pdf` exists and shows in the site's Week 2 section. Topic: "Scheme Dataset, Eligibility Engine and
Retrieval". T10 is an ordering prereq: its Next Steps must line up with this report.

## Scope / files
`reports/week2.tex` (`\reportweek{2}`), `pdfs/Week2.pdf` via `make -C reports week2`.

## Details
Source material: DONE tickets T09, T11–T14, `eval:match` results, `git log`. Same rules as T10: template
sections, first person, no dates, exactly 2 pages. Next Steps = the Week 3 plan from PLAN.md §11.

## Tests
manual: see Check.

## Check
`pdfinfo pdfs/Week2.pdf` → `Pages: 2`; site Week 2 shows it.

## Done when
- [ ] 2-page `pdfs/Week2.pdf` builds and shows on the site
- [ ] Committed: `T15: week 2 report`
