# T05 — Scheme and profile schemas, plus validate
**Status:** DONE
**Prereqs:** T03 · **Branch:** t05-schemas

## Goal
The shared types every data and app ticket uses: `Scheme`, `Eligibility`, `Profile` as zod schemas, and
`npm run validate` that checks scheme files. Contract ticket: T06, T07, T09 build against it in parallel.
Decisions: PLAN.md §3.1, §3.2.

## Scope / files
- `lib/schema/scheme.ts`: `EligibilitySchema`, `SchemeSchema` exactly per PLAN.md §3.1, plus `reviewed: boolean`.
  Export `type Scheme`, `type Eligibility`, the category and social-category enums.
- `lib/schema/profile.ts`: `ProfileSchema` per PLAN.md §3.2, every field optional:
  `age gender district area socialCategory annualFamilyIncome occupation education disabilityPercent bpl
  landholdingAcres maritalStatus punjabDomicile` (`occupation` and `education` are single strings on the profile).
  Export `type Profile`, `type ProfileField = keyof Profile`.
- `scripts/validate.ts`: no args → every `data/schemes/*.json`; or the paths given. Prints `ok <file>` or
  `FAIL <file>: <zod path>: <message>` per issue; `--require-reviewed` also fails `reviewed: false`; exit 1 on any
  failure; slug must equal the file name.
- `data/schemes/.gitkeep`.
- `tests/fixtures/scheme-valid.json` (a realistic made-up scheme, slug `sample-scholarship`),
  `tests/fixtures/scheme-broken.json` (missing `sourceUrls`, bad `level`).

## Details
- `sourceUrls` min 1, each a URL; `lastVerified` ISO date string; `applyUrl` optional URL.
- Use `z.toJSONSchema()` compatibility in mind: T07 turns `SchemeSchema` into a JSON schema for Claude's
  structured output, so avoid transforms/refinements that don't convert (keep the slug=filename check in the script).
- Done as built: the slug=filename check applies only to files in `data/schemes/`, so `scheme-valid.json` (slug
  `sample-scholarship`) can print `ok` as Check asks. `SchemeSchema`, `EligibilitySchema` and `name` are strict
  objects (unknown keys fail, and JSON schema gets `additionalProperties: false`, which structured output wants);
  `ProfileSchema` is a plain object. Also exported: the gender, area, marital-status, level and mode enums, which
  the profile reuses. With no scheme files, `npm run validate` prints `no scheme files in data/schemes/` and exits 0.

## Tests
- `tests/schema.test.ts`: valid fixture parses; broken fixture fails on both fields; profile accepts `{}`.

## Check
`npm run validate -- tests/fixtures/scheme-valid.json` → `ok …`, exit 0.
`npm run validate -- tests/fixtures/scheme-broken.json` → two `FAIL` lines, exit 1.

## Done when
- [x] `lib/schema/scheme.ts` and `lib/schema/profile.ts` export the schemas and types
- [x] `npm run validate` behaves as in Check
- [x] `tests/schema.test.ts` passes
- [x] Committed: `T05: scheme and profile schemas`
