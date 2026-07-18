# T25 — Day 16–20 reports
**Status:** TODO
**Prereqs:** T20, T21, T22, T23, T24 · **Branch:** t25-day-reports

## Goal
`pdfs/Day16.pdf` … `pdfs/Day20.pdf` exist and show in the site's day grid, one report per day of the quality,
deploy and polish work. Was the Week 4 report until T27 switched to day reports. T21 is an ordering prereq (Next
Steps continuity).

## Scope / files
`reports/day16.tex` … `reports/day20.tex` (`\reportday{N}`), `pdfs/Day16.pdf` … `pdfs/Day20.pdf` via
`make -C reports day16` and so on.

## Details
Day → work as in PLAN.md §11: 16 rate limit, message cap and chat logs (T20); 17 `eval:chat` and the LLM-graded
check (T22); 18 fixes from the eval results and the native-speaker language review (T22, T23); 19 deploy (T24);
20 voice input (T26, stretch). If T26 isn't built, Day 20 covers the final checks and fixes after the deploy.
Source material: those DONE tickets, `eval/results.md`, `git log`. Same rules as T27. Day 20's Next Steps =
future work (more schemes, voice, scheme updates, final report).

## Tests
manual: see Check.

## Check
`pdfinfo pdfs/DayN.pdf` → `Pages: 2` for N = 16–20; the site's Day 16–20 buttons show them.

## Done when
- [ ] 2-page `pdfs/Day16.pdf` … `pdfs/Day20.pdf` build and show on the site
- [ ] Committed: `T25: day 16–20 reports`
