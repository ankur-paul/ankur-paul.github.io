# T27 — Day reports replace week reports
**Status:** DONE
**Prereqs:** T15, T16 · **Branch:** t27-day-reports

## Goal
The training needs a report for each day, not each week. The four weeks become 20 days (PLAN.md §11), the site
shows a Day 1–20 grid, and Days 1–11 (the work built so far) have 2-page reports. Days 12–20 are written by T21
and T25 once their work is built. Asked for by the user on 2026-11-28.

## Scope / files
- `reports/tr103report.sty`: `\reportday{N}` (title "Training Report Day-N") replaces `\reportweek{N}`.
- `reports/Makefile`: targets `day1` … `day20` copy `build/dayN.pdf` to `../pdfs/DayN.pdf`; `days` builds every
  `dayN.tex` present. `reports/sample.tex` uses `\reportday`.
- `reports/day1.tex` … `reports/day11.tex` and `pdfs/Day1.pdf` … `pdfs/Day11.pdf`.
- Remove `reports/week1.tex`, `reports/week2.tex`, `pdfs/Week1.pdf`, `pdfs/Week2.pdf` (their content moves into
  the day reports).
- `index.html`: a 20-button day grid (5 columns, one row per week) replaces the week grid; one day section shows
  `pdfs/DayN.pdf` when it exists, else "Report coming soon".
- `project/PLAN.md`: §11 gives each day its work; §1 and §13 say day reports. T21 and T25 become the Day 12–15
  and Day 16–20 report tickets.

## Details
- Day → work (Days 1–11): 1 planning; 2 site and report template (T01, T02); 3 scaffold and provisioning (T03,
  T04); 4 schemas, database, seed, scheme page (T05, T06); 5 extraction and first 30 schemes (T07, T08);
  6 the remaining 38 schemes (T11); 7 their review (T12); 8 eligibility engine (T09); 9 personas and
  `eval:match` (T14); 10 retrieval (T13); 11 LLM module (T16).
- Same rules as the week reports: template sections, first person, plain English, no dates, exactly 2 pages.
  Next Steps = the next day's work.
- Done as built: the site builds the 20 day links in JS and uses one `#day` section whose heading and PDF change
  per day (instead of 20 sections). Five columns at every width, one row per week; 14px text under 600px. Checked
  in headless Chrome (Playwright via uv, system Chrome) at 1280 and 375px: Days 1 and 11 show their PDF, Day 12
  shows "Report coming soon", no horizontal scroll. All 11 PDFs are 2 pages with no LaTeX warnings.
- Done as built: the Week 1 and Week 2 PDFs are gone; their content is spread over Days 1–10. Day 7 says the 38
  files were approved as extracted (the T12 commit only flips `reviewed`). Day 10 describes T13's check on four
  throwaway schemes, as it really ran, and says the 68 reviewed schemes still need seeding: the dev database
  holds only `sample-scholarship` (re-seeding was not run here). T21 and T25 are now the Day 12–15 and Day 16–20
  report tickets (files and branch names renamed).

## Tests
manual: see Check.

## Check
`pdfinfo pdfs/DayN.pdf` → `Pages: 2` for N = 1–11. Site: Day 1 shows its PDF, Day 12 says "Report coming soon",
the grid is 5 columns at desktop and at 375px.

## Done when
- [x] `\reportday` template and `make dayN` work
- [x] 2-page `pdfs/Day1.pdf` … `pdfs/Day11.pdf` build and show on the site
- [x] Week reports removed; PLAN.md, T21 and T25 switched to days
- [x] Committed: `T27: day reports`
