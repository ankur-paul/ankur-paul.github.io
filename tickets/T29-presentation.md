# T29 — Presentation and presenter's guide
**Status:** DONE
**Prereqs:** T28 · **Branch:** t29-presentation

## Goal
A short, clean slide deck for the final training presentation (about 10 minutes with a live demo), and a private
presenter's guide PDF with everything needed to answer questions about the project. Asked for by the user on
2026-11-29.

## Scope / files
- `reports/Presentation.pptx`: 11 slides, speaker notes on each, numbers and screenshots taken from the final report
  (T28).
- `presenter-guide/` (gitignored, never committed): `guide.tex` and `PresenterGuide.pdf`.
- `.gitignore`: ignore `presenter-guide/`.

## Details
- Slides: title, the problem, what the app does, live demo, "code decides, the model talks", message flow and tools,
  scheme data, the four statuses, results, what's left, thank you.
- The guide covers the talk plan and demo script, numbers to remember, the project in depth, concepts in plain words,
  a question bank and the weak spots with honest answers. Build it with `latexmk -pdf guide.tex` in its folder.
- Done as built: the deck was generated with pptxgenjs from a script kept outside the repo; edit the .pptx directly
  in PowerPoint for small changes.

## Check
- The deck opens in PowerPoint/LibreOffice with no repair prompt; every slide fits with no overflow.
- `git status` does not list `presenter-guide/`.

## Done when
- [x] `reports/Presentation.pptx` with speaker notes
- [x] `presenter-guide/PresenterGuide.pdf`, gitignored
- [x] Committed: `T29: …`
