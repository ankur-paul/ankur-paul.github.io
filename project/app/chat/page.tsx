import { SiteHeader } from "@/components/site-header";
import { Input } from "@/components/ui/input";
import { getLang } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";

// Shell only: T18 adds the messages, streaming and the working input.
export default async function ChatPage() {
  const lang = await getLang();

  return (
    <div className="mx-auto flex w-full max-w-160 flex-1 flex-col">
      <SiteHeader lang={lang} />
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
