import { LanguageButtons } from "@/components/language-buttons";
import { getLang } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";

export default async function LandingPage() {
  const lang = await getLang();

  return (
    <main className="mx-auto flex w-full max-w-160 flex-1 flex-col justify-center gap-10 px-4 py-12">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{t(lang, "common.appName")}</h1>
        <p className="text-lg text-muted-foreground">{t(lang, "landing.tagline")}</p>
      </div>
      <section className="flex flex-col gap-4">
        <h2 className="text-base font-medium">{t(lang, "landing.choose")}</h2>
        <LanguageButtons />
      </section>
    </main>
  );
}
