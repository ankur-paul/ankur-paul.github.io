"use client";

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { chatStore, newId, type ChatMessage } from "@/lib/chat/store";
import { streamChat, type ChatRequest } from "@/lib/chat/stream";
import { t, type Lang } from "@/lib/i18n/t";
import type { Profile } from "@/lib/schema/profile";
import { Composer } from "./composer";
import { MessageList, isFailed } from "./message-list";
import { ProfileSheet } from "./profile-sheet";

/**
 * The turns to send: failed or empty replies left out, and back-to-back messages from one side (a question
 * re-sent after a failed reply) joined, so the API gets clean alternating turns ending with the user's.
 */
function toApi(messages: ChatMessage[]): ChatRequest["messages"] {
  const out: ChatRequest["messages"] = [];
  for (const m of messages) {
    if (m.error || !m.text.trim()) continue;
    const prev = out.at(-1);
    if (prev?.role === m.role) prev.text += `\n\n${m.text}`;
    else out.push({ role: m.role, text: m.text });
  }
  return out;
}

/** Within this many pixels of the bottom counts as "at the bottom" for autoscroll. */
const STICK_PX = 96;

const scrollToBottom = () => window.scrollTo({ top: document.documentElement.scrollHeight });

/** `ask`: a question to send once the chat loads (from a scheme page's "Ask about this scheme"), if any. */
export function Chat({ lang, ask }: { lang: Lang; ask?: Promise<string | undefined> }) {
  // null during the server render and hydration: the history is in localStorage, which only the browser has.
  const state = useSyncExternalStore(chatStore.subscribe, chatStore.get, chatStore.getServer);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const stick = useRef(true);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const run = useCallback(
    async (history: ChatMessage[]) => {
      const id = newId();
      chatStore.update(() => ({ messages: [...history, { id, role: "assistant", text: "" }] }));
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setStreamingId(id);
      stick.current = true;

      const patch = (fn: (m: ChatMessage) => ChatMessage) =>
        chatStore.update((s) => ({ messages: s.messages.map((m) => (m.id === id ? fn(m) : m)) }), false);
      // Text written before and after a tool call arrives as one run of deltas; keep them as two paragraphs.
      let afterTool = false;
      const append = (delta: string) => (m: ChatMessage) => {
        const gap = afterTool && m.text !== "" && !/\s$/.test(m.text) ? "\n\n" : "";
        afterTool = false;
        return { ...m, text: m.text + gap + delta };
      };

      await streamChat(
        { messages: toApi(history), profile: chatStore.get().profile, lang },
        (e) => {
          if (e.type !== "text") afterTool = true;
          if (e.type === "text") patch(append(e.delta));
          else if (e.type === "schemes") patch((m) => ({ ...m, schemes: e.schemes }));
          else if (e.type === "error") patch((m) => ({ ...m, error: e.code }));
          else if (e.type === "profile") chatStore.update(() => ({ profile: e.profile }), false);
        },
        ctrl.signal,
      );

      if (abortRef.current !== ctrl) return; // Start over cleared everything meanwhile
      abortRef.current = null;
      setStreamingId(null);
      chatStore.update(() => ({})); // store the finished reply
    },
    [lang],
  );

  function send(text: string) {
    if (streamingId) return;
    // A failed reply is replaced by the next one; its question is still in the history.
    const kept = chatStore.get().messages.filter((m) => !isFailed(m, false));
    void run([...kept, { id: newId(), role: "user", text }]);
  }

  function retry() {
    if (streamingId) return;
    const messages = chatStore.get().messages;
    const lastUser = messages.findLastIndex((m) => m.role === "user");
    if (lastUser !== -1) void run(messages.slice(0, lastUser + 1));
  }

  function startOver() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreamingId(null);
    setConfirming(false);
    chatStore.clear();
  }

  const setProfile = (profile: Profile) => chatStore.update(() => ({ profile }), false);

  // Send the scheme page's question once. `?ask=` in the address bar is the one-time token: it's dropped when
  // sending, so a reload or Back doesn't send it again. The timer lets Strict Mode's mount-unmount-mount pass
  // first; sending at once would have the unmount cleanup below abort the request.
  const loaded = state !== null;
  const sendAsk = useEffectEvent((live: () => boolean) => {
    if (!ask || !new URLSearchParams(window.location.search).has("ask")) return;
    window.history.replaceState(null, "", window.location.pathname);
    void ask.then((text) => {
      if (text && live()) send(text);
    });
  });
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    const timer = setTimeout(() => sendAsk(() => live), 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [loaded]);

  // Stop the request if the user leaves the page mid-reply.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Autoscroll follows the reply unless the user has scrolled up to read.
  useEffect(() => {
    const onScroll = () => {
      stick.current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - STICK_PX;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const messages = state?.messages;
  useLayoutEffect(() => {
    if (messages?.length && stick.current) scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  if (!state) return <div className="flex-1" />;

  const hasAnything = state.messages.length > 0 || Object.keys(state.profile).length > 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <ProfileSheet lang={lang} profile={state.profile} onChange={setProfile} />
        {hasAnything && !confirming && (
          <Button variant="ghost" className="h-11 gap-2 px-3 text-base" onClick={() => setConfirming(true)}>
            <RotateCcw aria-hidden />
            {t(lang, "chat.startOver")}
          </Button>
        )}
      </div>
      {confirming && (
        <div
          role="group"
          aria-label={t(lang, "chat.startOver")}
          className="mx-4 mt-3 flex flex-col gap-3 rounded-xl border bg-muted/50 p-4"
        >
          <p>{t(lang, "chat.startOverConfirm")}</p>
          <div className="flex gap-2">
            <Button ref={confirmRef} variant="destructive" className="h-11 flex-1 text-base" onClick={startOver}>
              {t(lang, "chat.startOverYes")}
            </Button>
            <Button variant="outline" className="h-11 flex-1 text-base" onClick={() => setConfirming(false)}>
              {t(lang, "chat.cancel")}
            </Button>
          </div>
        </div>
      )}

      <main className="flex flex-1 flex-col px-4 py-6">
        {state.messages.length === 0 ? (
          <EmptyState lang={lang} onPick={send} />
        ) : (
          <MessageList lang={lang} messages={state.messages} streamingId={streamingId} onRetry={retry} />
        )}
      </main>

      <div className="sticky bottom-0 border-t bg-background px-4 pt-3 pb-1">
        <Composer lang={lang} busy={!!streamingId} onSend={send} />
      </div>
    </>
  );
}

function EmptyState({ lang, onPick }: { lang: Lang; onPick: (text: string) => void }) {
  const starters = [1, 2, 3].map((n) => t(lang, `chat.starter${n}`));
  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <p className="text-center text-lg text-muted-foreground">{t(lang, "chat.empty")}</p>
      <div role="group" aria-label={t(lang, "chat.startersLabel")} className="flex flex-col gap-2">
        {starters.map((text) => (
          <Button
            key={text}
            variant="outline"
            onClick={() => onPick(text)}
            className="h-auto min-h-12 justify-start px-4 py-3 text-left text-base whitespace-normal"
          >
            {text}
          </Button>
        ))}
      </div>
    </div>
  );
}
