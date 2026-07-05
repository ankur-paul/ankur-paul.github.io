import { SiteHeader } from "@/components/site-header";
import { getLang } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";

export default async function SchemeNotFound() {
  const lang = await getLang();

  return (
    <div className="mx-auto flex w-full max-w-160 flex-1 flex-col">
      <SiteHeader lang={lang} />
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <h1 className="text-2xl font-semibold">{t(lang, "scheme.notFound")}</h1>
      </main>
    </div>
  );
}
