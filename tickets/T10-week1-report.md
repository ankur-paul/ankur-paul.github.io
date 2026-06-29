# T10 — Week 1 report
**Status:** TODO
**Prereqs:** T01, T02, T06, T08 · **Branch:** t10-week1-report

## Goal
`pdfs/Week1.pdf` exists and shows in the site's Week 1 section. Topic: "Project Planning, Setup and Scheme Data".
Decisions: PLAN.md §Assumed (weekly reports).

## Scope / files
- `reports/week1.tex` using `reports/tr103report.sty` (`\reportweek{1}`).
- `pdfs/Week1.pdf` built with `make -C reports week1` (commit the PDF: the site serves it).

## Details
- Source material: PLAN.md, the DONE tickets T01–T08 (their Done-as-built notes), `git log`.
- Sections as in the template: Objective, Activities Performed, Learnings and Outcomes, Challenges Faced,
  Next Steps (the Week 2 plan from PLAN.md §11). First person, plain English, like the old Day reports. No dates.
- Exactly 2 pages: trim, don't shrink fonts.

## Tests
manual: see Check.

## Check
`pdfinfo pdfs/Week1.pdf` → `Pages: 2`. `python3 -m http.server` at the repo root → Week 1 shows the PDF.

## Done when
- [ ] `reports/week1.tex` builds without errors to a 2-page `pdfs/Week1.pdf`
- [ ] The site's Week 1 section shows it
- [ ] Committed: `T10: week 1 report`
