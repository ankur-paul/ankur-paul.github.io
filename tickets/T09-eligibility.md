# T09 — Eligibility engine (match, rank, nextQuestions), test-first
**Status:** DONE
**Prereqs:** T05 · **Branch:** t09-eligibility

## Goal
Pure functions that decide which schemes a profile matches, rank them, and pick the next questions worth asking.
The agent's `find_schemes` tool (T17), the scheme page status (T19) and `eval:match` (T14) all use them.
Decisions: PLAN.md §4. Write each test before its code.

## Scope / files
- `lib/eligibility/match.ts`:
  `type MatchStatus = "eligible" | "likely" | "need_info" | "not_eligible"`;
  `type RuleCheck = { field: ProfileField; ok: boolean | null }` (null = unknown);
  `match(profile: Profile, scheme: Scheme): { status: MatchStatus; checks: RuleCheck[]; missing: ProfileField[] }`.
- `lib/eligibility/rank.ts`: `rank(profile, schemes): RankedMatch[]` (`RankedMatch = { scheme, status, checks,
  missing }`), dropping `not_eligible`, ordered eligible > likely > need_info, then more stated rules first, then slug.
- `lib/eligibility/next-questions.ts`: `nextQuestions(profile, ranked, limit = 2): ProfileField[]`: the missing
  fields that appear in the most ranked matches; ties by a fixed field order (age, socialCategory,
  annualFamilyIncome, occupation, education, gender, area, punjabDomicile, …).

## Details
Rule → profile field:
- `age{min,max}` → `age`, inclusive bounds.
- `gender[]`, `socialCategory[]`, `area[]`, `maritalStatus[]` → profile value must be in the list.
- `maxAnnualFamilyIncome` → `annualFamilyIncome <=` it.
- `occupation[]`, `education[]` → case-insensitive membership of the profile's single value.
- `punjabDomicile: true` → profile `punjabDomicile === true`; `bpl: true` likewise.
- `minDisabilityPercent` → `disabilityPercent >=` it.
- `maxLandholdingAcres` → `landholdingAcres <=` it.
- A rule the scheme leaves out is not checked. Unknown profile value → `ok: null`, field goes in `missing`.
Status: any `ok: false` → not_eligible; else 0 missing → eligible; 1–2 → likely; ≥3 → need_info.

Done as built:
- An empty list (`gender: []`) and an age rule with neither bound count as unstated, so a scheme file with an
  empty list can't silently rule everyone out. `punjabDomicile: false` and `bpl: false` are not checked either.
- `checks` come out in a fixed rule order: age, gender, socialCategory, income, occupation, education,
  punjabDomicile, area, disability, bpl, land, maritalStatus. Occupation and education also ignore surrounding spaces.
- `nextQuestions` skips any field the profile already has, so a stale `ranked` list can't make it re-ask.
  After `punjabDomicile` the tie order is bpl, maritalStatus, disabilityPercent, landholdingAcres.

## Tests
`tests/eligibility/match.test.ts`, `rank.test.ts`, `next-questions.test.ts`: each rule pass/fail/unknown;
inclusive boundaries (age = max, income = max); unstated rule never excludes; empty profile → need_info or likely
by count; ranking order; nextQuestions picks the field shared by most matches and respects `limit`.

## Check
`npm test -- eligibility` green.

## Done when
- [x] The three modules exist with the signatures above
- [x] Tests cover every rule type, boundaries, unknowns and ordering, and pass
- [x] Committed: `T09: eligibility engine`
