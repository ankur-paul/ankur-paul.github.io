import { describe, expect, it, vi } from "vitest";
import { AgentError, MAX_ROUNDS, runAgent, runTools, type AgentInput } from "@/lib/agent/loop";
import { SYSTEM_PROMPT } from "@/lib/agent/prompt";
import { TOOLS } from "@/lib/agent/tools";
import type { AgentEvent, ToolCtx } from "@/lib/agent/types";
import type { ChatRequest, LlmEvent, Msg, ToolCallPart } from "@/lib/llm";
import { scheme } from "../eligibility/helpers";

vi.mock("@/lib/retrieval/search", () => ({ searchChunks: vi.fn() }));

type Turn = LlmEvent[];
const call = (id: string, name: string, input: Record<string, unknown>): LlmEvent => ({
  type: "tool_call",
  id,
  name,
  input,
});
const done = (stopReason: "end_turn" | "tool_use"): LlmEvent => ({
  type: "done",
  provider: "claude",
  stopReason,
  usage: { input: 10, output: 2 },
});

/** A fake chat() that plays the given turns in order and records each request's history. */
function fakeChat(turns: Turn[]) {
  const requests: Msg[][] = [];
  const chat = async function* (req: ChatRequest) {
    requests.push(structuredClone(req.messages));
    const turn = turns[requests.length - 1];
    if (!turn) throw new Error("no more turns");
    yield* turn;
  };
  return { chat, requests };
}

const schemes = [
  scheme("sc-scholarship", { socialCategory: ["SC"], age: { max: 30 } }),
  { ...scheme("draft"), reviewed: false },
];
const input: AgentInput = {
  messages: [{ role: "user", text: "I am 19, SC" }],
  profile: { district: "Ludhiana" },
  lang: "pa",
};

async function collect(gen: AsyncGenerator<AgentEvent>) {
  const out: AgentEvent[] = [];
  for await (const e of gen) out.push(e);
  return out;
}

describe("runAgent", () => {
  it("runs update_profile, then find_schemes, then answers, streaming events in order", async () => {
    const { chat, requests } = fakeChat([
      [call("c1", "update_profile", { age: 19, socialCategory: "SC" }), done("tool_use")],
      [{ type: "text", delta: "Let me look." }, call("c2", "find_schemes", {}), done("tool_use")],
      [{ type: "text", delta: "You appear " }, { type: "text", delta: "to qualify." }, done("end_turn")],
    ]);
    const loadSchemes = vi.fn(async () => schemes);
    const events = await collect(runAgent(input, { chat, loadSchemes }));

    expect(events.map((e) => e.type)).toEqual(["profile", "text", "schemes", "text", "text", "done"]);
    expect(events[0]).toEqual({ type: "profile", profile: { district: "Ludhiana", age: 19, socialCategory: "SC" } });
    const schemesEvent = events[2];
    if (schemesEvent.type !== "schemes") throw new Error("expected schemes");
    expect(schemesEvent.schemes.map((s) => s.slug)).toEqual(["sc-scholarship"]); // the unreviewed one is left out
    expect(events[3]).toEqual({ type: "text", delta: "\n\nYou appear " });
    expect(events.at(-1)).toEqual({ type: "done", provider: "claude", usage: { input: 30, output: 6 } });
    expect(loadSchemes).toHaveBeenCalledTimes(1);

    // History: the context block leads the latest user turn; each round appends the call and its result.
    expect(requests).toHaveLength(3);
    expect(requests[0]).toEqual([
      {
        role: "user",
        parts: [
          { type: "text", text: '<context>lang=pa; profile={"district":"Ludhiana"}</context>' },
          { type: "text", text: "I am 19, SC" },
        ],
      },
    ]);
    const last = requests[2];
    expect(last[1]).toEqual({
      role: "assistant",
      parts: [{ type: "tool_call", id: "c1", name: "update_profile", input: { age: 19, socialCategory: "SC" } }],
    });
    expect(last[2].parts[0]).toMatchObject({ type: "tool_result", id: "c1" });
    expect(last[3].parts.map((p) => p.type)).toEqual(["text", "tool_call"]);
    expect(last[4].parts[0]).toMatchObject({ type: "tool_result", id: "c2" });
  });

  it(`stops after ${MAX_ROUNDS} rounds even if the model keeps calling tools`, async () => {
    const loop = Array.from({ length: MAX_ROUNDS + 2 }, (_, i) => [
      call(`c${i}`, "find_schemes", {}),
      done("tool_use"),
    ]);
    const { chat, requests } = fakeChat(loop);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const events = await collect(runAgent(input, { chat, loadSchemes: async () => schemes }));
    warn.mockRestore();
    expect(requests).toHaveLength(MAX_ROUNDS);
    expect(events.at(-1)?.type).toBe("done");
  });

  it("reports each tool call's name to onToolCall", async () => {
    const { chat } = fakeChat([
      [call("c1", "update_profile", { age: 19 }), call("c2", "find_schemes", {}), done("tool_use")],
      [{ type: "text", delta: "Done." }, done("end_turn")],
    ]);
    const names: string[] = [];
    await collect(runAgent(input, { chat, loadSchemes: async () => schemes, onToolCall: (n) => names.push(n) }));
    expect(names).toEqual(["update_profile", "find_schemes"]);
  });

  it("doesn't run tool calls from a turn that didn't end with tool_use", async () => {
    const { chat, requests } = fakeChat([[call("c1", "update_profile", { age: 19 }), done("end_turn")]]);
    const events = await collect(runAgent(input, { chat, loadSchemes: async () => schemes }));
    expect(requests).toHaveLength(1);
    expect(events.map((e) => e.type)).toEqual(["done"]);
  });

  it("sends the byte-stable system prompt and the tools in a fixed order", async () => {
    const seen: ChatRequest[] = [];
    const chat = async function* (req: ChatRequest) {
      seen.push(req);
      yield done("end_turn");
    };
    await collect(runAgent(input, { chat }));
    expect(seen[0].system).toBe(SYSTEM_PROMPT);
    expect(seen[0].tools.map((t) => t.name)).toEqual([
      "update_profile",
      "find_schemes",
      "search_scheme_info",
      "get_scheme",
      "check_documents",
    ]);
  });

  it("wraps a model failure as llm_unavailable", async () => {
    const chat = async function* (): AsyncGenerator<LlmEvent> {
      throw new Error("529");
    };
    const err = await collect(runAgent(input, { chat })).catch((e) => e);
    expect(err).toBeInstanceOf(AgentError);
    expect(err.code).toBe("llm_unavailable");
  });

  it("rejects a conversation that doesn't end with the user", async () => {
    const bad = { ...input, messages: [{ role: "assistant" as const, text: "hi" }] };
    const err = await collect(runAgent(bad, { chat: fakeChat([]).chat })).catch((e) => e);
    expect(err).toMatchObject({ code: "bad_request" });
  });
});

describe("runTools", () => {
  const ctx = (): ToolCtx => ({ profile: {}, lang: "en", emit: () => {}, schemes: async () => schemes });
  const tc = (id: string, name: string, input: Record<string, unknown>): ToolCallPart => ({
    type: "tool_call",
    id,
    name,
    input,
  });

  it("runs update_profile before the other tools and returns results in call order", async () => {
    const c = ctx();
    const results = await runTools(
      [tc("a", "find_schemes", {}), tc("b", "update_profile", { socialCategory: "ST" })],
      TOOLS,
      c,
    );
    expect(results.map((r) => r.id)).toEqual(["a", "b"]);
    // find_schemes saw the ST profile, so the SC-only scheme is gone.
    expect(JSON.parse(results[0].content).matches.map((m: { slug: string }) => m.slug)).not.toContain("sc-scholarship");
  });

  it("turns unknown tools, bad input and thrown errors into error results", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const results = await runTools(
      [tc("a", "nope", {}), tc("b", "get_scheme", { slug: 5 }), tc("c", "get_scheme", { slug: "missing" })],
      TOOLS,
      ctx(),
    );
    warn.mockRestore();
    expect(results.every((r) => r.isError)).toBe(true);
    expect(results[0].content).toMatch(/unknown tool/);
    expect(results[1].content).toMatch(/invalid input/);
    expect(results[2].content).toMatch(/no scheme with slug/);
  });
});
