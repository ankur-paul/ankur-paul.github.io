// Provider-neutral chat types. PLAN.md §5.3: history is kept in this shape and each adapter converts it.
import type { z } from "zod";

export type Provider = "claude" | "gemini";

export type TextPart = { type: "text"; text: string };
export type ToolCallPart = {
  type: "tool_call";
  id: string;
  name: string;
  input: Record<string, unknown>;
  /** Gemini's thought signature for this call. Gemini rejects its own calls replayed without it. */
  geminiSignature?: string;
};
export type ToolResultPart = { type: "tool_result"; id: string; content: string; isError?: boolean };
export type Part = TextPart | ToolCallPart | ToolResultPart;

export type Msg = { role: "user" | "assistant"; parts: Part[] };

export type ToolDef = { name: string; description: string; input: z.ZodObject };

export type Effort = "low" | "medium" | "high";

/** `other` covers anything a provider reports that the agent loop has no special handling for. */
export type StopReason = "end_turn" | "tool_use" | "max_tokens" | "refusal" | "other";

export type Usage = { input: number; output: number };

export type LlmEvent =
  | { type: "text"; delta: string }
  | ({ type: "tool_call" } & Omit<ToolCallPart, "type">)
  | { type: "done"; provider: Provider; stopReason: StopReason; usage: Usage };

export type ChatRequest = { system: string; messages: Msg[]; tools: ToolDef[]; effort?: Effort };

/** What `chat()` hands an adapter: the request plus a signal that aborts the HTTP call. */
export type AdapterRequest = ChatRequest & { signal?: AbortSignal };

export type Adapter = (req: AdapterRequest) => AsyncIterable<LlmEvent>;
