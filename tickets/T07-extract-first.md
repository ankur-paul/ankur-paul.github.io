# T07 — Extraction script and first 30 schemes
**Status:** IN PROGRESS
**Prereqs:** T04, T05 · **Branch:** t07-extract-first

## Goal
`npm run extract` turns official scheme pages into `data/schemes/<slug>.json` files using Claude, and the first 30
schemes (education, pensions, agriculture) are extracted and valid, ready for the user's review (T08).
Data track: T07 → T08, T11 → T12. Decisions: PLAN.md §7, §3.1.

## Scope / files
- `scripts/sources.ts`: `export const sources: { slug: string; category: Category; urls: string[] }[]`.
  30 entries: education 12, pension 8, agriculture 10. Punjab state schemes plus central schemes open to Punjab
  residents. Find the official URLs yourself (myscheme.gov.in scheme pages, Punjab department sites such as
  punjab.gov.in, scholarships.gov.in, pmkisan.gov.in). Slugs: kebab-case English short names.
- `scripts/extract.ts`: `npm run extract -- <slug>` or `-- --all`; skips existing files unless `--force`.
  For each source: fetch every URL (plain `fetch`, HTML → text: strip scripts/styles/tags, collapse whitespace,
  cap ~60k chars per scheme); PDF URLs are skipped with a warning. Call Claude through `@anthropic-ai/sdk`
  (model `claude-sonnet-5-5`, effort `high`, structured output via `output_config.format` with the JSON schema
  from `z.toJSONSchema(SchemeSchema)`), check `stop_reason` before reading, then write the file with
  `reviewed: false`, `lastVerified` = today, `sourceUrls` = the fetched URLs. Prints one line per scheme.
- `data/schemes/*.json`: the 30 extracted files.

## Details
- Before writing the Claude call, read the claude-api skill's `typescript/claude-api/README.md` and its
  structured-outputs section; follow its defaults (server-side refusal fallbacks enabled, no `budget_tokens`,
  no prefill).
- Prompt rules: use only facts in the provided text; leave an eligibility field out when the text doesn't state it
  (never guess); put odd conditions in `eligibility.notes`; `eligibilityText` keeps the source wording;
  official names in Punjabi/Hindi only if the source gives them.
- A site that blocks automated fetches: note it in the run output and in `eligibility.notes`
  ("source fetch failed: …"); don't scrape around blocks.
- `lib/llm` (T16) doesn't exist yet: call the SDK directly here; this script is offline tooling.

## Tests
- `tests/extract.test.ts`: the HTML-to-text helper (scripts/styles removed, whitespace collapsed, cap applied).

## Check
`npm run extract -- --all` then `npm run validate`: 30 `ok` lines, exit 0. Spot-check 3 files against their sources.

## Done when
- [ ] `scripts/sources.ts` has 30 entries with official URLs
- [ ] `npm run extract` works for one slug and `--all`, and skips existing files
- [ ] 30 files in `data/schemes/`, all valid, all `reviewed: false`
- [ ] Committed: `T07: extraction script and first 30 schemes`
