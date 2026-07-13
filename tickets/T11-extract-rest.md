# T11 — Remaining ~40 schemes
**Status:** DONE
**Prereqs:** T07 · **Branch:** t11-extract-rest

## Goal
The dataset reaches about 70 schemes across all seven categories, extracted and valid, ready for review (T12).
Decisions: PLAN.md §7 (category targets).

## Scope / files
- `scripts/sources.ts`: append 38–40 entries after the T07 ones: education 6, women_child 8, housing_food 8,
  health 6, jobs_loans 10 (e.g. PMAY, NFSA ration/Atta-Dal, Ujjwala, Ayushman Bharat PM-JAY, Punjab's state health
  insurance scheme, Ashirwad, Sukanya Samriddhi, maternity benefit, PM Mudra, PMEGP, Punjab skill/employment
  schemes). Official URLs only; no duplicates of existing slugs.
- `data/schemes/*.json`: the new files via `npm run extract -- --all`.

## Details
Same extraction rules as T07 (the script skips existing files). Don't edit T07's files.
- Done as built: 38 new entries, giving 68 in all (education 18, pension 8, agriculture 10, jobs_loans 10,
  women_child 8, housing_food 8, health 6). Pension stays at 8 because this ticket's Scope added none; PLAN.md §7
  targets 10. All 93 new URLs fetched (57 HTML, 36 PDF, the largest 5.8 MB); all 38 extracted `ok`;
  `npm run validate` gives 68 `ok`.
- Done as built, swaps: `mgnrega` → `vb-g-ram-g` (MGNREGA was repealed by the VB-G RAM G Act, 2025; Punjab's
  scheme started 1 July 2026). `inspire-she-scholarship` → `scholarship-students-with-disabilities`
  (online-inspire.gov.in fails TLS and dst.gov.in is JS-only). `punjab-balri-rakshak-yojana` →
  `punjab-mawan-dheeyan-satkar-yojana` (no current source for Balri Rakshak). The eighth housing_food entry is
  `pm-poshan-mid-day-meal`.
- For T12, check these closely:
  - Sources conflict: mission-vatsalya-sponsorship (Punjab page, pre-2022: Rs 2,000/month and income Rs 24k/30k;
    central 2022 guidelines: Rs 4,000 and Rs 72k/96k), punjab-sc-finance-corporation-loans (FAQ gives older
    limits than the scheme page), punjab-backfinco-loans (income limit Rs 1 lakh vs 3 lakh), nikshay-poshan-yojana
    (Rs 500 in the 2018 PDF, Rs 1,000 from Nov 2024; the file has Rs 1,000).
  - Weak or single sources: punjab-free-electricity (one PSPCL circular, rule in a scanned annexure),
    punjab-free-bus-travel-women, punjab-ghar-ghar-rozgar (punjabrozgar.punjab.gov.in is JS-only; district pages
    used), punjab-mawan-dheeyan-satkar-yojana (IPR press releases only), ashirwad-scheme (scanned Punjabi PDF).
  - Other states' copies or non-ministry hosts, as a last resort: pmegp (Delhi KVIB PDF), rashtriya-arogya-nidhi
    (AIIMS Bhubaneswar page), pmkvy (PMKVY 4.0 guidelines hosted by PSSCIVE), pm-poshan (ssapunjab.org).
  - Possibly superseded or lapsing: punjab-cancer-raahat-kosh (may be folded into MMSY), pmegp (approved to
    31.03.2026, extension pending), pm-poshan (term to 30.09.2026).
  - backfinco.punjab.gov.in pages carry injected spam links at the bottom; the extracted file has none of it.

## Tests
manual: see Check.

## Check
`ls data/schemes/*.json | wc -l` ≈ 70; `npm run validate` all `ok`.

## Done when
- [x] `scripts/sources.ts` covers all seven categories (~70 entries)
- [x] New files extracted, valid, `reviewed: false`
- [x] Committed: `T11: remaining schemes extracted`
