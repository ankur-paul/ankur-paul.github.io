import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { chat, FirstEventTimeoutError, type Adapter, type ChatDeps, type ChatRequest, type LlmEvent } from "@/lib/llm";

const req: ChatRequest = { system: "sys", messages: [{ role: "user", parts: [{ type: "text", text: "hi" }] }], tools: [] };

const apiError = (status: number, type: string) =>
  Anthropic.APIError.generate(status, { type: "error", error: { type, message: type } }, type, new Headers());

function reply(provider: "claude" | "gemini", text: string): Adapter {
  return async function* () {
    yield { type: "text", delta: text };
    yield { type: "done", provider, stopReason: "end_turn", usage: { input: 1, output: 1 } };
  };
}

const failing = (err: unknown): Adapter => async function* () {
  throw err;
};

async function collect(deps: ChatDeps): Promise<LlmEvent[]> {
  const out: LlmEvent[] = [];
  for await (const e of chat(req, { onFallback: () => {}, ...deps })) out.push(e);
  return out;
}

const done = (events: LlmEvent[]) => events.find((e) => e.type === "done");

describe("chat() fallback", () => {
  it("uses only Claude when Claude works", async () => {
    const gemini = vi.fn(reply("gemini", "no"));
    const events = await collect({ claude: reply("claude", "hello"), gemini });
    expect(events[0]).toEqual({ type: "text", delta: "hello" });
    expect(done(events)).toMatchObject({ provider: "claude" });
    expect(gemini).not.toHaveBeenCalled();
  });

  it.each([
    ["rate limit", apiError(429, "rate_limit_error")],
    ["overloaded", apiError(529, "overloaded_error")],
    ["500", apiError(500, "api_error")],
    ["overloaded event inside the stream", apiError(undefined as unknown as number, "overloaded_error")],
    ["connection error", new Anthropic.APIConnectionError({ message: "socket hang up" })],
    ["connection timeout", new Anthropic.APIConnectionTimeoutError()],
  ])("moves to Gemini when Claude throws before its first event: %s", async (_name, err) => {
    const onFallback = vi.fn();
    const events = await collect({ claude: failing(err), gemini: reply("gemini", "hola"), onFallback });
    expect(events[0]).toEqual({ type: "text", delta: "hola" });
    expect(done(events)).toMatchObject({ provider: "gemini" });
    expect(onFallback).toHaveBeenCalledWith(err);
  });

  it("does not fall back on a request error", async () => {
    const gemini = vi.fn(reply("gemini", "no"));
    await expect(collect({ claude: failing(apiError(400, "invalid_request_error")), gemini })).rejects.toBeInstanceOf(
      Anthropic.BadRequestError,
    );
    expect(gemini).not.toHaveBeenCalled();
  });

  it("lets an error after the first event propagate, without Gemini", async () => {
    const gemini = vi.fn(reply("gemini", "no"));
    const claude: Adapter = async function* () {
      yield { type: "text", delta: "partial" };
      throw apiError(529, "overloaded_error");
    };
    const seen: LlmEvent[] = [];
    await expect(
      (async () => {
        for await (const e of chat(req, { claude, gemini })) seen.push(e);
      })(),
    ).rejects.toBeInstanceOf(Anthropic.InternalServerError);
    expect(seen).toEqual([{ type: "text", delta: "partial" }]);
    expect(gemini).not.toHaveBeenCalled();
  });

  it("moves to Gemini when Claude sends nothing before the timeout, and aborts Claude", async () => {
    let signal: AbortSignal | undefined;
    const stalled: Adapter = async function* (r) {
      signal = r.signal;
      await new Promise(() => {});
    };
    const onFallback = vi.fn();
    const events = await collect({ claude: stalled, gemini: reply("gemini", "hola"), firstEventTimeoutMs: 20, onFallback });
    expect(done(events)).toMatchObject({ provider: "gemini" });
    expect(onFallback.mock.calls[0][0]).toBeInstanceOf(FirstEventTimeoutError);
    expect(signal?.aborted).toBe(true);
  });

  it("fails with Gemini's error when both providers fail before their first event", async () => {
    const geminiErr = new Error("gemini 503");
    await expect(collect({ claude: failing(apiError(529, "overloaded_error")), gemini: failing(geminiErr) })).rejects.toBe(
      geminiErr,
    );
  });

  it("gives Gemini the same first-event timeout", async () => {
    const stalled: Adapter = async function* () {
      await new Promise(() => {});
    };
    const err = await collect({ claude: failing(apiError(429, "rate_limit_error")), gemini: stalled, firstEventTimeoutMs: 20 }).catch(
      (e) => e,
    );
    expect(err).toBeInstanceOf(FirstEventTimeoutError);
    expect(err.provider).toBe("gemini");
  });

  it("passes the same request to Gemini", async () => {
    const gemini = vi.fn(reply("gemini", "hola"));
    await collect({ claude: failing(apiError(429, "rate_limit_error")), gemini });
    expect(gemini).toHaveBeenCalledWith({ ...req, signal: expect.any(AbortSignal) });
  });
});
