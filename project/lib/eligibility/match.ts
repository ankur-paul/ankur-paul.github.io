// Does a profile meet a scheme's stated rules? PLAN.md §4. Pure: no I/O, no clock.
import type { Profile, ProfileField } from "@/lib/schema/profile";
import type { Eligibility, Scheme } from "@/lib/schema/scheme";

export type MatchStatus = "eligible" | "likely" | "need_info" | "not_eligible";

/** One stated rule, checked. `ok: null` means the profile doesn't have the field yet. */
export type RuleCheck = { field: ProfileField; ok: boolean | null };

export type MatchResult = { status: MatchStatus; checks: RuleCheck[]; missing: ProfileField[] };

type Rule = {
  field: ProfileField;
  /** False when the scheme doesn't state this rule, so it isn't checked. */
  stated: (e: Eligibility) => boolean;
  /** Called only when the rule is stated and the profile has the field. */
  passes: (e: Eligibility, p: Required<Profile>) => boolean;
};

const isListed = <T>(list: readonly T[] | undefined): list is readonly T[] => list !== undefined && list.length > 0;
const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Every rule the matcher knows, in the order its checks are reported. */
const RULES: Rule[] = [
  {
    field: "age",
    stated: (e) => e.age?.min !== undefined || e.age?.max !== undefined,
    passes: (e, p) => (e.age!.min === undefined || p.age >= e.age!.min) && (e.age!.max === undefined || p.age <= e.age!.max),
  },
  { field: "gender", stated: (e) => isListed(e.gender), passes: (e, p) => e.gender!.includes(p.gender) },
  {
    field: "socialCategory",
    stated: (e) => isListed(e.socialCategory),
    passes: (e, p) => e.socialCategory!.includes(p.socialCategory),
  },
  {
    field: "annualFamilyIncome",
    stated: (e) => e.maxAnnualFamilyIncome !== undefined,
    passes: (e, p) => p.annualFamilyIncome <= e.maxAnnualFamilyIncome!,
  },
  {
    field: "occupation",
    stated: (e) => isListed(e.occupation),
    passes: (e, p) => e.occupation!.some((o) => sameText(o, p.occupation)),
  },
  {
    field: "education",
    stated: (e) => isListed(e.education),
    passes: (e, p) => e.education!.some((o) => sameText(o, p.education)),
  },
  { field: "punjabDomicile", stated: (e) => e.punjabDomicile === true, passes: (_, p) => p.punjabDomicile === true },
  { field: "area", stated: (e) => isListed(e.area), passes: (e, p) => e.area!.includes(p.area) },
  {
    field: "disabilityPercent",
    stated: (e) => e.minDisabilityPercent !== undefined,
    passes: (e, p) => p.disabilityPercent >= e.minDisabilityPercent!,
  },
  { field: "bpl", stated: (e) => e.bpl === true, passes: (_, p) => p.bpl === true },
  {
    field: "landholdingAcres",
    stated: (e) => e.maxLandholdingAcres !== undefined,
    passes: (e, p) => p.landholdingAcres <= e.maxLandholdingAcres!,
  },
  {
    field: "maritalStatus",
    stated: (e) => isListed(e.maritalStatus),
    passes: (e, p) => e.maritalStatus!.includes(p.maritalStatus),
  },
];

export function match(profile: Profile, scheme: Scheme): MatchResult {
  const checks: RuleCheck[] = [];
  for (const rule of RULES) {
    if (!rule.stated(scheme.eligibility)) continue;
    const known = profile[rule.field] !== undefined && profile[rule.field] !== null;
    checks.push({
      field: rule.field,
      ok: known ? rule.passes(scheme.eligibility, profile as Required<Profile>) : null,
    });
  }

  const missing = checks.filter((c) => c.ok === null).map((c) => c.field);
  return { status: statusOf(checks, missing.length), checks, missing };
}

function statusOf(checks: RuleCheck[], missingCount: number): MatchStatus {
  if (checks.some((c) => c.ok === false)) return "not_eligible";
  if (missingCount === 0) return "eligible";
  if (missingCount <= 2) return "likely";
  return "need_info";
}
