"use client";

import { useState, type KeyboardEvent } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "cn";
import { t, type Lang } from "@/lib/i18n/t";

export const MAX_CHARS = 1000;

/**
 * The message box. Enter sends, Shift+Enter adds a line. While a reply streams the user can keep typing,
 * but sending waits until the reply ends.
 */
export function Composer({ lang, busy, onSend }: { lang: Lang; busy: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const canSend = !busy && text.trim() !== "";

  function submit() {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // isComposing: Enter that confirms a Gurmukhi/Devanagari IME candidate isn't a send.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          maxLength={MAX_CHARS}
          rows={1}
          placeholder={t(lang, "chat.placeholder")}
          aria-label={t(lang, "chat.placeholder")}
          aria-describedby="composer-count"
          className="field-sizing-content max-h-40 min-h-12 w-full resize-none rounded-lg border border-input bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        />
        <span
          id="composer-count"
          className={cn(
            "self-end text-xs tabular-nums text-muted-foreground",
            text.length >= MAX_CHARS * 0.9 && "text-destructive",
          )}
        >
          {t(lang, "chat.counter", { count: text.length, max: MAX_CHARS })}
        </span>
      </div>
      <Button
        type="submit"
        disabled={!canSend}
        aria-label={t(lang, "chat.send")}
        className="mb-5 size-12 shrink-0 [&_svg:not([class*='size-'])]:size-5"
      >
        <SendHorizontal aria-hidden />
      </Button>
    </form>
  );
}
