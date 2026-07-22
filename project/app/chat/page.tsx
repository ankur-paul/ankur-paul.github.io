import { Chat } from "@/components/chat/chat";
import { SiteHeader } from "@/components/site-header";
import { getScheme } from "@/lib/db/queries";
import { getLang } from "@/lib/i18n/server";
import { t, type Lang } from "@/lib/i18n/t";

/** The first message for `/chat?ask=<slug>` (the scheme page's "Ask about this scheme"), or undefined. */
async function askText(slug: string | string[] | undefined, lang: Lang): Promise<string | undefined> {
  if (typeof slug !== "string" || slug === "") return undefined;
  try {
    const scheme = await getScheme(slug);
    if (!scheme) return undefined;
    return t(lang, "scheme.askPrefill", { name: scheme.name[lang] ?? scheme.name.en });
  } catch {
    return undefined; // database down: open the chat as usual
  }
}

// The chat itself is a client component: history and profile live in localStorage (PLAN.md §2, §6).
export default async function ChatPage({ searchParams }: PageProps<"/chat">) {
  const lang = await getLang();
  // Not awaited: the chat renders at once and the question streams in, so navigating here stays instant.
  const ask = searchParams.then((params) => askText(params.ask, lang));

  return (
    <div className="mx-auto flex w-full max-w-160 flex-1 flex-col">
      <SiteHeader lang={lang} />
      <Chat lang={lang} ask={ask} />
    </div>
  );
}
