"use client";

import { useSyncExternalStore } from "react";
import { Check, CircleHelp, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { chatStore } from "@/lib/chat/store";
import { fieldLabel, formatValue } from "@/lib/chat/profile-fields";
import { match, type MatchStatus, type RuleCheck } from "@/lib/eligibility/match";
import { t, type Lang } from "@/lib/i18n/t";
import type { Profile } from "@/lib/schema/profile";
import type { Scheme } from "@/lib/schema/scheme";

// Same badge styles as the chat's scheme cards, so the two read the same.
const BADGE: Record<MatchStatus, "default" | "secondary" | "outline" | "destructive"> = {
  eligible: "default",
  likely: "secondary",
  need_info: "outline",
  not_eligible: "destructive",
};

const statusLabel = (lang: Lang, status: MatchStatus) =>
  status === "not_eligible" ? t(lang, "scheme.statusNotEligible") : t(lang, `chat.status.${status}`);

/** The match status for the profile in `ba.profile` and how each stated rule came out (PLAN.md §4, §6). */
export function StatusPanel({ lang, scheme }: { lang: Lang; scheme: Scheme }) {
  // null on the server: the profile is in localStorage, so the panel fills in once the page hydrates.
  const state = useSyncExternalStore(chatStore.subscribe, chatStore.get, chatStore.getServer);
  if (!state) return <div className="min-h-24" />;

  const { status, checks } = match(state.profile, scheme);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t(lang, "scheme.statusTitle")}</h2>
        <Badge variant={BADGE[status]} className="h-7 px-3 text-sm">
          {statusLabel(lang, status)}
        </Badge>
      </div>
      {checks.length > 0 && (
        <ul className="flex flex-col gap-2">
          {checks.map((check) => (
            <CheckRow key={check.field} lang={lang} check={check} profile={state.profile} />
          ))}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">{t(lang, "scheme.statusHint")}</p>
    </div>
  );
}

function CheckRow({ lang, check, profile }: { lang: Lang; check: RuleCheck; profile: Profile }) {
  const value = profile[check.field];
  const [Icon, color, result] =
    check.ok === true
      ? [Check, "text-primary", "scheme.statusMet"]
      : check.ok === false
        ? [X, "text-destructive", "scheme.statusNotMet"]
        : [CircleHelp, "text-muted-foreground", "scheme.statusUnknown"];

  return (
    <li className="flex items-start gap-3">
      <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${color}`} />
      <span className="flex flex-col">
        <span>
          {fieldLabel(lang, check.field)}
          {value !== undefined && value !== null && <>: {formatValue(lang, check.field, value)}</>}
        </span>
        <span className={`text-sm ${color}`}>{t(lang, result)}</span>
      </span>
    </li>
  );
}
