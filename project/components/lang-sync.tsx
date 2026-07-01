"use client";

import { useEffect } from "react";
import { setLang } from "@/lib/i18n/actions";
import { readStoredLang, storeLang } from "@/lib/i18n/client";
import type { Lang } from "@/lib/i18n/t";

/**
 * Keeps the `lang` cookie and `ba.lang` in localStorage in step. The cookie wins when set;
 * if it has gone (cleared or expired) but localStorage still has a language, the cookie is restored.
 */
export function LangSync({ cookieLang }: { cookieLang: Lang | undefined }) {
  useEffect(() => {
    if (cookieLang) {
      storeLang(cookieLang);
      return;
    }
    const stored = readStoredLang();
    if (stored) void setLang(stored);
  }, [cookieLang]);
  return null;
}
