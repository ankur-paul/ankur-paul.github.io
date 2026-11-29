# T28 — Final training report
**Status:** DONE
**Prereqs:** T24 · **Branch:** t28-final-report

## Goal
`pdfs/FinalReport.pdf`: the four-week training report in the GNDEC format (`Four Week Training Format.pdf` at the
repo root), covering the Benefits Assistant project, and shown in the site's Final Report section. Asked for by the
user on 2026-11-29.

## Scope / files
- `reports/final.tex` (preamble, front matter, Chapter 4, references, appendix) and `reports/final/*.tex`
  (Chapters 1–3), figures in `reports/final/figures/`.
- `reports/Makefile`: target `final` builds `final.tex` and copies the PDF to `../pdfs/FinalReport.pdf`.
- `index.html`: the Final Report section shows `pdfs/FinalReport.pdf`.

## Details
- Format rules: A4, Times 12pt, double spacing, margins left 3.5 cm, top 2.5 cm, right and bottom 1.25 cm;
  chapter titles bold capitals 16pt centred, headings bold 14pt, subheadings bold 12pt; tables 10pt single
  spaced with the caption on top; figure captions below; captions italic 10pt; British English; numbering 1.1,
  Figure 1.1, Table 1.1; IEEE-style references as in the GNDEC citation sheet; conclusion at most one page.
- Front matter order (from the format): title page, certificate, declaration, abstract, acknowledgement, about
  the company, list of figures, list of tables, abbreviations, contents.
- Title page and declaration: Ankur, URN 2302473; A2IT InternEdge, Mohali; 22 June 2026 to 22 July 2026
  (the certificate's dates). Acknowledgement names HOD Dr. Kiran Jyoti and the training coordinators
  Prof. Jaswant Singh, Gagneet Kaur, Kuljit Kaur and Lakhvir Kaur Grewal.
- Prose edited with the no-ai-slop skill.
- Done as built: 80 pages, A4, no LaTeX errors, overfull boxes or undefined references. Chapters 1-3 were drafted
  by four agents (Ch 2 in two halves) from the repo, tickets and day reports; front matter, Ch 4, abstract and the
  appendix (all 68 schemes, the PM-KISAN record, the system prompt, generated from the repo) were written here.
  References are numbered in first-citation order. Screenshots in `reports/final/figures/` were taken from the live
  app with Playwright (5 chat messages).
- Done as built: the report states what is not done or wrong, from evidence: T23 (native-speaker review) not done;
  the chat eval (T22) ran before the embeddings were seeded (T24), so it did not test retrieval; the app's 20 s
  first-event timeout can move a tool-only round to Gemini; a live Punjabi chat leaked a profile note into the reply,
  saved `punjabDomicile: false` for a Bathinda resident, and showed the widow pension as "appears to qualify" for a
  68-year-old because its age rule is only in `notes`; `janani-suraksha-yojana.json` is marked reviewed but holds
  placeholder text. Ch 2.1.2 says most code was written in sessions with an AI coding assistant (Claude Code),
  which the git log's co-author lines show.

## Tests
manual: see Check.

## Check
`make -C reports final` builds with no LaTeX errors or undefined references; the site's Final Report button shows
the PDF.

## Done when
- [x] `pdfs/FinalReport.pdf` builds in the GNDEC format
- [x] Site Final Report section shows it
- [x] Committed: `T28: final report`
