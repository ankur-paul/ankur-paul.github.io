// The browser side of /api/chat (PLAN.md §5.4): posts the turn and reads the SSE reply as AgentEvents.
import type { AgentEvent } from "@/lib/agent/types";
import type { Lang } from "@/lib/i18n/t";
import type { Profile } from "@/lib/schema/profile";

export type ChatRequest = {
  messages: { role: "user" | "assistant"; text: string }[];
  profile: Profile;
  lang: Lang;
};

/**
 * An incremental SSE parser. `push` takes raw bytes in any split (mid-line, mid-character, several events at
 * once); `onEvent` gets each complete `event:`/`data:` pair as `{ type, ...data }`.
 */
export function createSSEParser(onEvent: (e: AgentEvent) => void) {
  const decoder = new TextDecoder();
  let buffer = "";

  function dispatch(block: string) {
    let type = "message";
    const data: string[] = [];
    for (const line of block.split("\n")) {
      if (line === "" || line.startsWith(":")) continue;
      const colon = line.indexOf(":");
      const field = colon === -1 ? line : line.slice(0, colon);
      const value = colon === -1 ? "" : line.slice(colon + 1).replace(/^ /, "");
      if (field === "event") type = value;
      else if (field === "data") data.push(value);
    }
    if (data.length === 0) return;
    let payload: unknown;
    try {
      payload = JSON.parse(data.join("\n"));
    } catch {
      return; // not one of ours
    }
    if (payload && typeof payload === "object") onEvent({ ...payload, type } as AgentEvent);
  }

  function drain() {
    buffer = buffer.replace(/\r\n?/g, "\n");
    let end: number;
    while ((end = buffer.indexOf("\n\n")) !== -1) {
      dispatch(buffer.slice(0, end));
      buffer = buffer.slice(end + 2);
    }
  }

  return {
    push(chunk: Uint8Array) {
      buffer += decoder.decode(chunk, { stream: true });
      drain();
    },
    /** Flushes a last event that had no blank line after it. */
    end() {
      buffer += decoder.decode();
      drain();
      if (buffer.trim()) dispatch(buffer);
      buffer = "";
    },
  };
}

/**
 * Posts one turn to /api/chat and calls `onEvent` for each event in the reply. Never throws: a network failure,
 * a reply that isn't SSE, or a stream that stops before `done` all arrive as an `error` event. An abort through
 * `signal` ends it quietly, with no event.
 */
export async function streamChat(
  body: ChatRequest,
  onEvent: (e: AgentEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  let finished = false;
  const parser = createSSEParser((e) => {
    if (finished) return;
    if (e.type === "done" || e.type === "error") finished = true;
    onEvent(e);
  });

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.body || !res.headers.get("content-type")?.includes("text/event-stream")) {
      onEvent({ type: "error", code: "internal" });
      return;
    }
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.push(value);
    }
    parser.end();
  } catch (err) {
    if (signal?.aborted) return;
    console.error("[chat]", err);
  }
  if (!finished && !signal?.aborted) onEvent({ type: "error", code: "internal" });
}
