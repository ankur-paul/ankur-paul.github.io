# T21 — Day 12–15 reports
**Status:** DONE
**Prereqs:** T17, T18, T19, T27 · **Branch:** t21-day-reports

## Goal
`pdfs/Day12.pdf` … `pdfs/Day15.pdf` exist and show in the site's day grid, one report per day of the agent and
chat work. Was the Week 3 report until T27 switched to day reports. T27 is an ordering prereq: Day 11's Next
Steps must line up with Day 12.

## Scope / files
`reports/day12.tex` … `reports/day15.tex` (`\reportday{N}`), `pdfs/Day12.pdf` … `pdfs/Day15.pdf` via
`make -C reports day12` and so on.

## Details
Day → work as in PLAN.md §11: 12 agent tools, loop and system prompt (T17); 13 streaming `/api/chat` (T17);
14 chat UI (T18); 15 scheme page status, document checklist and ask handoff (T19). Source material: those DONE
tickets' Done-as-built notes, `git log`. Same rules as T27: template sections, first person, no dates, exactly 2
pages each. Next Steps = the next day's work; Day 15's is Day 16's.
- Done as built: T17 is split over two days: Day 12 has the tools, loop and system prompt (with the
  `update_profile` schema and clear-field fixes); Day 13 has the SSE route, the T14 vocabulary change and the live
  check with its data findings (Gemini quota, 28 empty document lists). Day 15 covers the scheme page only, since
  `check_documents` was built on Day 12. All four PDFs are 2 pages with no LaTeX warnings; checked in headless
  Chrome that Days 12–15 show their PDF and Day 16 still says "Report coming soon".

## Tests
manual: see Check.

## Check
`pdfinfo pdfs/DayN.pdf` → `Pages: 2` for N = 12–15; the site's Day 12–15 buttons show them.

## Done when
- [x] 2-page `pdfs/Day12.pdf` … `pdfs/Day15.pdf` build and show on the site
- [x] Committed: `T21: day 12–15 reports`
