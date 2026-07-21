import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ErrorCode } from "@/lib/agent/types";
import type { ChatMessage } from "@/lib/chat/store";
import { t, type Lang } from "@/lib/i18n/t";
import { RichText } from "./rich-text";
import { SchemeCard } from "./scheme-card";

/** `limits.<code>` when the catalog has it (rate limit, too long, ...), else the general error. */
export function errorText(lang: Lang, code: ErrorCode | undefined): string {
  const key = `limits.${code}`;
  const text = code ? t(lang, key) : key;
  return text === key ? t(lang, "common.error") : text;
}

/** A reply that failed, or never arrived (the page was closed mid-stream). */
export const isFailed = (m: ChatMessage, streaming: boolean) =>
  m.role === "assistant" && !streaming && (!!m.error || (m.text === "" && !m.schemes?.length));

type Props = {
  lang: Lang;
  messages: ChatMessage[];
  /** The id of the reply now streaming, if any. */
  streamingId: string | null;
  onRetry: () => void;
};

export function MessageList({ lang, messages, streamingId, onRetry }: Props) {
  const last = messages.at(-1);
  // A user message with no reply after it (e.g. reloaded before the reply was saved) can be retried too.
  const orphan = !streamingId && last?.role === "user";

  return (
    <div role="log" aria-busy={!!streamingId} className="flex flex-col gap-6">
      {messages.map((m) => {
        const streaming = m.id === streamingId;
        const failed = isFailed(m, streaming);

        if (m.role === "user") {
          return (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 whitespace-pre-wrap break-words text-primary-foreground">
                <span className="sr-only">{t(lang, "chat.you")}: </span>
                {m.text}
              </p>
            </div>
          );
        }

        return (
          <div key={m.id} className="flex flex-col gap-3">
            <span className="sr-only">{t(lang, "chat.assistant")}:</span>
            {m.text && (
              <div lang={lang} className="flex flex-col gap-3 break-words">
                <RichText text={m.text} />
              </div>
            )}
            {streaming && !m.text && (
              <p className="flex items-center gap-2 text-muted-foreground">
                <span aria-hidden className="flex gap-1">
                  <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-current" />
                </span>
                {t(lang, "chat.thinking")}
              </p>
            )}
            {m.schemes && m.schemes.length > 0 && (
              <div className="flex flex-col gap-3">
                {m.schemes.map((card) => (
                  <SchemeCard key={card.slug} card={card} lang={lang} />
                ))}
              </div>
            )}
            {failed && m === last && <ErrorBox lang={lang} code={m.error} onRetry={onRetry} />}
          </div>
        );
      })}
      {orphan && <ErrorBox lang={lang} code={undefined} onRetry={onRetry} />}
    </div>
  );
}

function ErrorBox({ lang, code, onRetry }: { lang: Lang; code: ErrorCode | undefined; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
      <p>{errorText(lang, code)}</p>
      <Button variant="outline" onClick={onRetry} className="h-11 px-4 text-base">
        <RotateCcw aria-hidden />
        {t(lang, "chat.retry")}
      </Button>
    </div>
  );
}
