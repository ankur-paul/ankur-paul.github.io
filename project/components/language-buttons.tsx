"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { chooseLangAndStart } from "@/lib/i18n/actions";
import { storeLang } from "@/lib/i18n/client";
import { LANGS, LANG_NAMES, type Lang } from "@/lib/i18n/t";

/** The three large landing buttons: pick a language and open the chat. */
export function LanguageButtons() {
  const [pending, startTransition] = useTransition();

  function choose(lang: Lang) {
    storeLang(lang);
    startTransition(() => chooseLangAndStart(lang));
  }

  return (
    <div className="flex flex-col gap-3">
      {LANGS.map((lang) => (
        <Button
          key={lang}
          lang={lang}
          size="lg"
          disabled={pending}
          onClick={() => choose(lang)}
          className="h-14 w-full text-lg"
        >
          {LANG_NAMES[lang]}
        </Button>
      ))}
    </div>
  );
}
