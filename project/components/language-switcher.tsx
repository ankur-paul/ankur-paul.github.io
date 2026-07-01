"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setLang } from "@/lib/i18n/actions";
import { storeLang } from "@/lib/i18n/client";
import { LANGS, LANG_NAMES, type Lang } from "@/lib/i18n/t";

/** Compact language toggle for page headers. */
export function LanguageSwitcher({ current, label }: { current: Lang; label: string }) {
  const [pending, startTransition] = useTransition();

  function choose(lang: Lang) {
    if (lang === current) return;
    storeLang(lang);
    startTransition(() => setLang(lang));
  }

  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {LANGS.map((lang) => (
        <Button
          key={lang}
          lang={lang}
          variant={lang === current ? "secondary" : "ghost"}
          aria-pressed={lang === current}
          disabled={pending}
          onClick={() => choose(lang)}
          className="h-11 px-2.5 text-sm"
        >
          {LANG_NAMES[lang]}
        </Button>
      ))}
    </div>
  );
}
