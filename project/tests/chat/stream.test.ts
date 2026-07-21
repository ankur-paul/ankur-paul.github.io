import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentEvent } from "@/lib/agent/types";
import { sse } from "@/lib/agent/sse";
import { createSSEParser, streamChat } from "@/lib/chat/stream";

const encoder = new TextEncoder();

function collect() {
  const events: AgentEvent[] = [];
  return { events, parser: createSSEParser((e) => events.push(e)) };
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const EVENTS: AgentEvent[] = [
  { type: "text", delta: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! " },
  { type: "profile", profile: { age: 17, socialCategory: "SC", education: "class-12" } },
  { type: "text", delta: "नमस्ते\n\nline two" },
  { type: "done", provider: "claude", usage: { input: 10, output: 5 } },
];
const BYTES = concat(...EVENTS.map((e) => sse(e)));

describe("createSSEParser", () => {
  it("reads several events from one chunk", () => {
    const { events, parser } = collect();
    parser.push(BYTES);
    expect(events).toEqual(EVENTS);
  });

  it("reads events split at every possible byte, including inside Gurmukhi characters", () => {
    for (let cut = 1; cut < BYTES.length; cut++) {
      const { events, parser } = collect();
      parser.push(BYTES.slice(0, cut));
      parser.push(BYTES.slice(cut));
      expect(events, `cut at ${cut}`).toEqual(EVENTS);
    }
  });

  it("reads events fed one byte at a time", () => {
    const { events, parser } = collect();
    for (const byte of BYTES) parser.push(Uint8Array.of(byte));
    expect(events).toEqual(EVENTS);
  });

  it("handles CRLF line ends, comments and multi-line data", () => {
    const { events, parser } = collect();
    parser.push(encoder.encode(': ping\r\n\r\nevent: text\r\ndata: {"delta":\r\ndata: "hi"}\r\n\r\n'));
    expect(events).toEqual([{ type: "text", delta: "hi" }]);
  });

  it("skips data that isn't JSON and flushes a last event with no blank line", () => {
    const { events, parser } = collect();
    parser.push(encoder.encode('event: text\ndata: not json\n\nevent: error\ndata: {"code":"internal"}'));
    expect(events).toEqual([]);
    parser.end();
    expect(events).toEqual([{ type: "error", code: "internal" }]);
  });
});

describe("streamChat", () => {
  afterEach(() => vi.unstubAllGlobals());

  const BODY = { messages: [{ role: "user" as const, text: "hi" }], profile: {}, lang: "en" as const };

  function stubFetch(chunks: Uint8Array[], contentType = "text/event-stream; charset=utf-8") {
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        for (const chunk of chunks) c.enqueue(chunk);
        c.close();
      },
    });
    const fetchMock = vi.fn(async () => new Response(stream, { headers: { "content-type": contentType } }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("posts the body and passes every event through", async () => {
    const fetchMock = stubFetch([BYTES.slice(0, 7), BYTES.slice(7)]);
    const events: AgentEvent[] = [];
    await streamChat(BODY, (e) => events.push(e));
    expect(events).toEqual(EVENTS);
    expect(fetchMock).toHaveBeenCalledWith("/api/chat", expect.objectContaining({ method: "POST" }));
    expect(JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual(BODY);
  });

  it("reports an error when the stream stops before done", async () => {
    stubFetch([sse({ type: "text", delta: "half" })]);
    const events: AgentEvent[] = [];
    await streamChat(BODY, (e) => events.push(e));
    expect(events).toEqual([{ type: "text", delta: "half" }, { type: "error", code: "internal" }]);
  });

  it("passes the server's error event through once", async () => {
    stubFetch([sse({ type: "error", code: "bad_request" })]);
    const events: AgentEvent[] = [];
    await streamChat(BODY, (e) => events.push(e));
    expect(events).toEqual([{ type: "error", code: "bad_request" }]);
  });

  it("reports an error for a reply that isn't SSE, or a network failure", async () => {
    stubFetch([encoder.encode("<html>")], "text/html");
    const events: AgentEvent[] = [];
    await streamChat(BODY, (e) => events.push(e));

    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await streamChat(BODY, (e) => events.push(e));
    expect(events).toEqual([
      { type: "error", code: "internal" },
      { type: "error", code: "internal" },
    ]);
  });

  it("ends quietly when aborted", async () => {
    const ctrl = new AbortController();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        ctrl.abort();
        throw new DOMException("aborted", "AbortError");
      }),
    );
    const events: AgentEvent[] = [];
    await streamChat(BODY, (e) => events.push(e), ctrl.signal);
    expect(events).toEqual([]);
  });
});
