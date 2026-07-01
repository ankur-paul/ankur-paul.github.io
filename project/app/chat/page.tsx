import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Input } from "@/components/ui/input";
import { getLang } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";

// Shell only: T18 adds the messages, streaming and the working input.
export default async function ChatPage() {
  const lang = await getLang();

  return (
    <div className="mx-auto flex w-full max-w-160 flex-1 flex-col">
      <header className="flex items-center justify-between gap-2 border-b px-4 py-2">
        <Link href="/" className="flex min-h-11 items-center text-lg font-semibold">
          {t(lang, "common.appName")}
        </Link>
        <LanguageSwitcher current={lang} label={t(lang, "common.language")} />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <p className="max-w-sm text-center text-lg text-muted-foreground">{t(lang, "chat.empty")}</p>
      </main>
      <div className="border-t px-4 py-3">
        <Input
          disabled
          placeholder={t(lang, "chat.placeholder")}
          aria-label={t(lang, "chat.placeholder")}
          className="h-12 text-base md:text-base"
        />
      </div>
    </div>
  );
}
