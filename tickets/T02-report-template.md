# T02 — LaTeX weekly report template and build
**Status:** TODO
**Prereqs:** — · **Branch:** t02-report-template

## Goal
A shared LaTeX template and a build that turns `reports/weekN.tex` into `pdfs/WeekN.pdf`, matching the layout of
the old Day reports. The week report tickets (T10, T15, T21, T25) only write content. Decisions: project/PLAN.md
§Assumed (weekly reports).

## Scope / files
- `reports/tr103report.sty`: page setup and macros.
- `reports/sample.tex`: a filler report using every macro (kept as the template example).
- `reports/Makefile`: targets `sample`, `week1`, `week2`, `week3`, `week4`, `clean`. Each runs
  `latexmk -pdf -interaction=nonstopmode -outdir=build <name>.tex`; `weekN` then copies `build/weekN.pdf` to
  `../pdfs/WeekN.pdf`. `sample` leaves its PDF in `build/`.
- Add `reports/build/` to the root `.gitignore`.

## Details
- Reference layout: the old Day reports. Get one with `git show e555c52:pdfs/Day1.pdf > /tmp/Day1.pdf` (T01
  deletes them from the tree). Match it: A4, pdflatex, Latin Modern/Computer Modern, centred title
  "Training Report Week-N" (large), then centred lines "Ankur (URN: 2302473)", "Department of Computer Science and
  Engineering", "Guru Nanak Dev Engineering College Ludhiana"; a bold topic heading; bold subheadings
  Objective, Activities Performed, Learnings and Outcomes, Challenges Faced, Next Steps; bullet lists with nested
  dash lists; a centred "——————————" rule at the end; page number centred at the bottom; hyperref loaded.
- No dates anywhere (the user asked to skip them).
- Macros: `\reportweek{N}` (sets the title), `\reporttopic{…}` (topic heading), `\reportsection{…}`
  (subheading), `\reportend` (closing rule). Body is plain `itemize`.
- Content stays English; no Gurmukhi/Devanagari text (avoids XeLaTeX font setup).

## Tests
manual: see Check.

## Check
`make -C reports sample` → `reports/build/sample.pdf`; `pdfinfo reports/build/sample.pdf` shows `Pages: 2` and
A4 (595.276 x 841.89 pts). Open it beside `/tmp/Day1.pdf`: same title block, heading styles and closing rule.

## Done when
- [ ] `make -C reports sample` builds a 2-page A4 PDF with no LaTeX errors
- [ ] `make -C reports week1` fails only because `week1.tex` doesn't exist yet (target wired)
- [ ] `reports/build/` is gitignored
- [ ] Committed: `T02: LaTeX weekly report template`
