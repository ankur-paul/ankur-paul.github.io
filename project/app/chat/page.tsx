import { Chat } from "@/components/chat/chat";
import { SiteHeader } from "@/components/site-header";
import { getLang } from "@/lib/i18n/server";

// The chat itself is a client component: history and profile live in localStorage (PLAN.md §2, §6).
export default async function ChatPage() {
  const lang = await getLang();

  return (
    <div className="mx-auto flex w-full max-w-160 flex-1 flex-col">
      <SiteHeader lang={lang} />
      <Chat lang={lang} />
    </div>
  );
}
