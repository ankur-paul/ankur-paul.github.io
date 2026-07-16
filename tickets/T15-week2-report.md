# T15 — Week 2 report
**Status:** DONE
**Prereqs:** T10, T13, T14 · **Branch:** t15-week2-report

## Goal
`pdfs/Week2.pdf` exists and shows in the site's Week 2 section. Topic: "Scheme Dataset, Eligibility Engine and
Retrieval". T10 is an ordering prereq: its Next Steps must line up with this report.

## Scope / files
`reports/week2.tex` (`\reportweek{2}`), `pdfs/Week2.pdf` via `make -C reports week2`.

## Details
Source material: DONE tickets T09, T11–T14, `eval:match` results, `git log`. Same rules as T10: template
sections, first person, no dates, exactly 2 pages. Next Steps = the Week 3 plan from PLAN.md §11.
- Done as built: covers T09 and T11–T14 (T13 was built early but is Week 2 work). T16 belongs to Week 3, so
  Next Steps names the LLM module as what the agent builds on instead of as new work. Figures come from
  `npm run eval:match` (30/30 personas, 157/157 must-match, 156/156 must-not-match, 68 schemes) and `npm test`
  (129 tests) on main at e265ca6. Builds with no LaTeX warnings. The site check was done by reading
  `loadWeek()` in `index.html` (it loads `pdfs/Week${n}.pdf`), as in T10.

## Tests
manual: see Check.

## Check
`pdfinfo pdfs/Week2.pdf` → `Pages: 2`; site Week 2 shows it.

## Done when
- [x] 2-page `pdfs/Week2.pdf` builds and shows on the site
- [x] Committed: `T15: week 2 report`
