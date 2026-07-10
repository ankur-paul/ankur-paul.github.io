// Match a profile against many schemes and order the ones still in the running. PLAN.md §4.
import type { Profile } from "@/lib/schema/profile";
import type { Scheme } from "@/lib/schema/scheme";
import { match, type MatchResult, type MatchStatus } from "./match";

export type RankedMatch = MatchResult & { scheme: Scheme };

const STATUS_ORDER: Record<MatchStatus, number> = { eligible: 0, likely: 1, need_info: 2, not_eligible: 3 };

/**
 * Drops not_eligible, then orders eligible > likely > need_info; within a status, schemes that state more
 * rules come first (a narrow scheme that fits is a better lead than a catch-all), then by slug.
 */
export function rank(profile: Profile, schemes: readonly Scheme[]): RankedMatch[] {
  return schemes
    .map((scheme) => ({ scheme, ...match(profile, scheme) }))
    .filter((m) => m.status !== "not_eligible")
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        b.checks.length - a.checks.length ||
        (a.scheme.slug < b.scheme.slug ? -1 : a.scheme.slug > b.scheme.slug ? 1 : 0),
    );
}
