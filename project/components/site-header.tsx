import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { t, type Lang } from "@/lib/i18n/t";

/** App name (links home) and the language toggle, for every page after the landing. */
export function SiteHeader({ lang }: { lang: Lang }) {
  return (
    <header className="flex items-center justify-between gap-2 border-b px-4 py-2">
      <Link href="/" className="flex min-h-11 items-center text-lg font-semibold">
        {t(lang, "common.appName")}
      </Link>
      <LanguageSwitcher current={lang} label={t(lang, "common.language")} />
    </header>
  );
}
