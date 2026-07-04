// Which profile questions are worth asking next. PLAN.md §4; the agent asks one or two at a time (§5.2).
import type { Profile, ProfileField } from "@/lib/schema/profile";
import type { RankedMatch } from "./rank";

/** Tie-break order: the questions people answer most easily and that split schemes the most come first. */
const FIELD_ORDER: ProfileField[] = [
  "age",
  "socialCategory",
  "annualFamilyIncome",
  "occupation",
  "education",
  "gender",
  "area",
  "punjabDomicile",
  "bpl",
  "maritalStatus",
  "disabilityPercent",
  "landholdingAcres",
  "district",
];

/** The missing fields that appear in the most ranked matches, most first; ties by FIELD_ORDER. */
export function nextQuestions(profile: Profile, ranked: readonly RankedMatch[], limit = 2): ProfileField[] {
  const counts = new Map<ProfileField, number>();
  for (const { missing } of ranked) {
    for (const field of missing) {
      if (profile[field] !== undefined && profile[field] !== null) continue;
      counts.set(field, (counts.get(field) ?? 0) + 1);
    }
  }

  return [...counts.keys()]
    .sort((a, b) => counts.get(b)! - counts.get(a)! || FIELD_ORDER.indexOf(a) - FIELD_ORDER.indexOf(b))
    .slice(0, limit);
}
