import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import type { SchemeCard as Card } from "@/lib/agent/types";
import { t, type Lang } from "@/lib/i18n/t";

const BADGE: Record<Card["status"], "default" | "secondary" | "outline"> = {
  eligible: "default",
  likely: "secondary",
  need_info: "outline",
};

/** One matched scheme under the assistant reply that found it (PLAN.md §6). */
export function SchemeCard({ card, lang }: { card: Card; lang: Lang }) {
  const name = card.name[lang];

  return (
    <article className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
        <h3 lang={name ? lang : "en"} className="min-w-0 flex-1 basis-48 text-base font-semibold">
          {name ?? card.name.en}
        </h3>
        <Badge variant={BADGE[card.status]} className="h-6 px-2.5 text-sm">
          {t(lang, `chat.status.${card.status}`)}
        </Badge>
      </div>
      <p lang="en" className="text-muted-foreground">
        {card.benefit}
      </p>
      <Link
        href={`/scheme/${card.slug}`}
        className={cn(buttonVariants({ variant: "outline" }), "mt-1 h-11 self-start px-4 text-base")}
      >
        {t(lang, "chat.details")}
        <ChevronRight aria-hidden />
      </Link>
    </article>
  );
}
