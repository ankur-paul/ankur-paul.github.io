// The agent loop: model turn, tools, model turn ... until the model answers without tools. PLAN.md §5.
import { listSchemes } from "@/lib/db/queries";
import type { Lang } from "@/lib/i18n/t";
import {
  chat as llmChat,
  type Msg,
  type Provider,
  type ToolCallPart,
  type ToolResultPart,
  type Usage,
} from "@/lib/llm";
import type { Profile } from "@/lib/schema/profile";
import type { Scheme } from "@/lib/schema/scheme";
import { contextBlock, SYSTEM_PROMPT } from "./prompt";
import { TOOLS } from "./tools";
import type { AgentEvent, ErrorCode, Tool, ToolCtx } from "./types";

export const MAX_ROUNDS = 6;

/** Client messages carry plain text only; tool calls and results live inside one request's loop. */
export type ClientMessage = { role: "user" | "assistant"; text: string };
export type AgentInput = { messages: ClientMessage[]; profile: Profile; lang: Lang };

export type AgentDeps = {
  chat?: typeof llmChat;
  tools?: Tool[];
  /** Every scheme in the DB; the loop keeps the reviewed ones. */
  loadSchemes?: () => Promise<Scheme[]>;
  /** Called with each tool call's name as it runs, for chat_logs. Inputs are left out: they hold profile facts. */
  onToolCall?: (name: string) => void;
};

/** A failure the route turns into one `error` event. */
export class AgentError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly cause: unknown,
  ) {
    super(`${code}: ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = "AgentError";
  }
}

/** The neutral history for the model, with the context block at the start of the latest user turn. */
export function toHistory({ messages, profile, lang }: AgentInput): Msg[] {
  const history: Msg[] = messages
    .filter((m) => m.text.trim() !== "")
    .map((m) => ({ role: m.role, parts: [{ type: "text", text: m.text }] }));
  const last = history.at(-1);
  if (!last || last.role !== "user") throw new AgentError("bad_request", "the last message must be from the user");
  last.parts.unshift({ type: "text", text: contextBlock(lang, profile) });
  return history;
}

/**
 * Streams the agent's events for one user turn: text deltas as they arrive, profile/schemes/docs as tools
 * emit them, then `done`. Throws AgentError; the caller turns it into an `error` event.
 */
export async function* runAgent(input: AgentInput, deps: AgentDeps = {}): AsyncGenerator<AgentEvent> {
  const { chat = llmChat, tools = TOOLS, loadSchemes = listSchemes, onToolCall } = deps;
  const history = toHistory(input);
  const defs = tools.map((t) => t.def);

  const queued: AgentEvent[] = [];
  let schemes: Promise<Scheme[]> | undefined;
  const ctx: ToolCtx = {
    profile: { ...input.profile },
    lang: input.lang,
    emit: (e) => queued.push(e),
    schemes: () => (schemes ??= loadSchemes().then((all) => all.filter((s) => s.reviewed))),
  };

  const usage: Usage = { input: 0, output: 0 };
  let provider: Provider = "claude";
  let wroteText = false;

  for (let round = 1; ; round++) {
    let text = "";
    const calls: ToolCallPart[] = [];
    let stopReason: string | undefined;

    try {
      for await (const e of chat({ system: SYSTEM_PROMPT, messages: history, tools: defs })) {
        if (e.type === "text") {
          // Text from an earlier round ("Let me check…") gets a paragraph break before the next round's.
          const delta = wroteText && text === "" ? `\n\n${e.delta}` : e.delta;
          text += e.delta;
          yield { type: "text", delta };
        } else if (e.type === "tool_call") {
          calls.push({ ...e, type: "tool_call" });
        } else {
          provider = e.provider;
          stopReason = e.stopReason;
          usage.input += e.usage.input;
          usage.output += e.usage.output;
        }
      }
    } catch (err) {
      throw new AgentError("llm_unavailable", err);
    }
    wroteText ||= text !== "";

    if (stopReason !== "tool_use" || calls.length === 0) break;
    if (round === MAX_ROUNDS) {
      console.warn(`[agent] stopped after ${MAX_ROUNDS} rounds with tool calls still pending`);
      break;
    }

    history.push({ role: "assistant", parts: [...(text ? [{ type: "text" as const, text }] : []), ...calls] });
    calls.forEach((c) => onToolCall?.(c.name));
    const results = await runTools(calls, tools, ctx);
    yield* queued.splice(0);
    history.push({ role: "user", parts: results });
  }

  yield { type: "done", provider, usage };
}

/**
 * Runs one model turn's tool calls and returns their results in call order. update_profile calls go first,
 * one at a time, so the other tools (run in parallel) see the merged profile.
 */
export async function runTools(calls: ToolCallPart[], tools: Tool[], ctx: ToolCtx): Promise<ToolResultPart[]> {
  const byName = new Map(tools.map((t) => [t.def.name, t]));
  const runOne = async (call: ToolCallPart): Promise<ToolResultPart> => {
    const fail = (message: string): ToolResultPart => {
      console.warn(`[agent] ${call.name} failed: ${message}`);
      return { type: "tool_result", id: call.id, content: message, isError: true };
    };
    const tool = byName.get(call.name);
    if (!tool) return fail(`unknown tool ${call.name}`);
    const parsed = tool.def.input.safeParse(call.input);
    if (!parsed.success) return fail(`invalid input: ${parsed.error.message}`);
    try {
      return { type: "tool_result", id: call.id, content: JSON.stringify(await tool.run(parsed.data, ctx)) };
    } catch (err) {
      return fail(err instanceof Error ? err.message : String(err));
    }
  };

  const results = new Map<string, ToolResultPart>();
  for (const call of calls.filter((c) => c.name === "update_profile")) results.set(call.id, await runOne(call));
  const rest = calls.filter((c) => c.name !== "update_profile");
  (await Promise.all(rest.map(runOne))).forEach((r) => results.set(r.id, r));
  return calls.map((c) => results.get(c.id)!);
}
