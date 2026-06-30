# T01 — Site restructure for TR-103
**Status:** DONE
**Prereqs:** — · **Branch:** t01-site

## Goal
The GitHub Pages site at the repo root shows only TR-103 material: Home, Training Certificate, Final Report,
Project, Presentation and Week 1–4. Week sections show `pdfs/WeekN.pdf` once it exists and "Report coming soon"
until then, so the report tickets (T10, T15, T21, T25) never edit `index.html`. Part of the site track:
T01 → T10/T15/T21/T25, T24. Decisions: project/PLAN.md §Assumed.

## Scope / files
- `index.html` (repo root): restructure; keep the look (background `BG.webp`, overlay, glass container, GNDEC logo,
  header "Training TR-103 Report", home text, footer).
- Delete with `git rm`: `pdfs/Day1.pdf` … `pdfs/Day20.pdf`, `pdfs/final_report.pdf`. Keep `pdfs/certificate.jpeg`.
- `README.md`: keep the heading, add one line: "Project: AI-Powered Government Benefits Assistant (source in `project/`)."

## Details
- Top menu stays: Home, Training Certificate, Final Report, Project, Presentation.
- Replace the 20-button day grid with a 4-button week grid (Week 1 … Week 4). Desktop: 4 columns. Under 600px:
  2 columns, button text ≥ 14px. Remove the 768/480/320px "keep 4x4" media queries.
- Week sections: one `<section id="weekN">` each with heading "Training Report Week N" and an empty container.
  When a week section is shown, JS runs `fetch('pdfs/WeekN.pdf', {method: 'HEAD'})`: ok → insert the iframe
  (existing `.pdf-container` style); otherwise → `<p>Report coming soon.</p>`. Cache the result per week.
- Final Report and Presentation sections: `<p>Coming later.</p>` (no iframe; `tr102_ppt.pdf` doesn't exist).
- Certificate section unchanged.
- Project section: heading "AI-Powered Government Benefits Assistant"; one paragraph (4–5 sentences) from the
  project brief: helps citizens in Punjab find welfare schemes, scholarships and subsidies they may qualify for;
  uses LLMs, RAG and an AI agent; explains eligibility, documents and application steps; works in Punjabi, Hindi
  and English. Then "Live app: coming soon" in an element with `id="live-app"` (T24 replaces it) and
  "Source code: https://github.com/ankur-paul/ankur-paul.github.io/tree/main/project".
- Remove the gallery JS (`showSlide`, `nextSlide`, `setInterval`) and the `.gallery` and `.project-buttons` CSS:
  there is no gallery markup.
- No build step, no frameworks: plain HTML/CSS/JS as now.
- Done as built: also fixed the `<title>` (it still said TR-102). Week links are added to `index.html` as
  `.week-grid` (renamed from `.day-grid`). Checked with headless Chrome (Playwright via uv): every menu item and
  week shows its section, Week1.pdf present → iframe, missing → "Report coming soon", 375px → 2 columns at 15px.
  The GNDEC logo overlaps the title under 768px; that predates this ticket.

## Tests
manual: see Check.

## Check
`python3 -m http.server 8000` at the repo root, open http://localhost:8000 (the HEAD fetch needs http, not
file://). Click every menu item and Week 1–4: each shows its section; weeks show "Report coming soon". At 375px
width (devtools) the week grid is 2 columns and readable. `git status` shows the Day PDFs deleted.

## Done when
- [x] `index.html` has no `day1`…`day20` sections and no gallery script
- [x] Week 1–4 sections show "Report coming soon" when the PDF is missing and the PDF when present (test by copying any PDF to `pdfs/Week1.pdf` temporarily)
- [x] Project section describes the benefits assistant with `id="live-app"` placeholder
- [x] Day PDFs and old `final_report.pdf` removed; certificate kept
- [x] Committed: `T01: restructure site for TR-103`
