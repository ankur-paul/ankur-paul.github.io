// Gemini adapter: the fallback when Claude fails before its first token. PLAN.md §5.3.
import { randomUUID } from "node:crypto";
import { FinishReason, GoogleGenAI, ThinkingLevel, type Content, type Part as GeminiPart } from "@google/genai";
import { toolJsonSchema } from "./tool-schema";
import type { Adapter, Effort, Msg, Part, StopReason, ToolCallPart, ToolDef } from "./types";

export const GEMINI_MODEL = "gemini-3.8-flash";
const MAX_TOKENS = 16000;

/**
 * Gemini wants a thought signature on the function calls it replays. Calls Claude made have none; this is
 * the value Google documents for history that Gemini didn't produce.
 */
export const FOREIGN_SIGNATURE = "skip_thought_signature_validator";

const THINKING: Record<Effort, ThinkingLevel> = {
  low: ThinkingLevel.LOW,
  medium: ThinkingLevel.MEDIUM,
  high: ThinkingLevel.HIGH,
};

let client: GoogleGenAI | undefined;
// No SDK retries: the SDK default (5 attempts, backoff up to 60 s) held a 503 open for minutes in testing,
// and Gemini is already the fallback. chat() bounds the wait for its first event.
const getClient = () =>
  (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { retryOptions: { attempts: 1 } } }));

export function toGeminiContents(messages: Msg[]): Content[] {
  // A function response must name its function; the neutral tool_result only carries the call id.
  const names = new Map<string, string>();
  for (const m of messages) for (const p of m.parts) if (p.type === "tool_call") names.set(p.id, p.name);

  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: m.parts.map((p): GeminiPart => {
      switch (p.type) {
        case "text":
          return { text: p.text };
        case "tool_call":
          return {
            functionCall: { id: p.id, name: p.name, args: p.input },
            thoughtSignature: p.geminiSignature ?? FOREIGN_SIGNATURE,
          };
        case "tool_result":
          return {
            functionResponse: {
              id: p.id,
              name: names.get(p.id) ?? "unknown",
              response: p.isError ? { error: p.content } : { output: p.content },
            },
          };
      }
    }),
  }));
}

export function toGeminiTools(tools: ToolDef[]) {
  if (tools.length === 0) return undefined;
  return [
    {
      functionDeclarations: tools.map((t) => ({
        name: t.name,
        description: t.description,
        parametersJsonSchema: toolJsonSchema(t),
      })),
    },
  ];
}

/** The parts of a Gemini turn the neutral history keeps. Thought summaries are dropped. */
export function fromGeminiParts(parts: GeminiPart[]): Part[] {
  const out: Part[] = [];
  for (const p of parts) {
    if (p.functionCall) out.push(toToolCall(p));
    else if (p.text && !p.thought) out.push({ type: "text", text: p.text });
  }
  return out;
}

function toToolCall(p: GeminiPart): ToolCallPart {
  const call = p.functionCall!;
  return {
    type: "tool_call",
    // Claude needs an id to pair a result with its call; Gemini doesn't always send one.
    id: call.id || `call_${randomUUID().replaceAll("-", "")}`,
    name: call.name ?? "",
    input: call.args ?? {},
    ...(p.thoughtSignature ? { geminiSignature: p.thoughtSignature } : {}),
  };
}

function stopReason(reason: FinishReason | undefined, calledTools: boolean): StopReason {
  if (calledTools && (reason === undefined || reason === FinishReason.STOP)) return "tool_use";
  switch (reason) {
    case FinishReason.STOP:
      return "end_turn";
    case FinishReason.MAX_TOKENS:
      return "max_tokens";
    case FinishReason.SAFETY:
    case FinishReason.PROHIBITED_CONTENT:
    case FinishReason.BLOCKLIST:
    case FinishReason.SPII:
    case FinishReason.RECITATION:
      return "refusal";
    default:
      return "other";
  }
}

export const geminiAdapter: Adapter = async function* (req) {
  const stream = await getClient().models.generateContentStream({
    model: GEMINI_MODEL,
    contents: toGeminiContents(req.messages),
    config: {
      systemInstruction: req.system,
      tools: toGeminiTools(req.tools),
      thinkingConfig: { thinkingLevel: THINKING[req.effort ?? "low"] },
      maxOutputTokens: MAX_TOKENS,
      abortSignal: req.signal,
    },
  });

  const calls: ToolCallPart[] = [];
  let finish: FinishReason | undefined;
  let usage = { input: 0, output: 0 };
  for await (const chunk of stream) {
    const candidate = chunk.candidates?.[0];
    for (const p of candidate?.content?.parts ?? []) {
      if (p.functionCall) calls.push(toToolCall(p));
      else if (p.text && !p.thought) yield { type: "text", delta: p.text };
    }
    finish = candidate?.finishReason ?? finish;
    const m = chunk.usageMetadata;
    if (m) usage = { input: m.promptTokenCount ?? 0, output: (m.candidatesTokenCount ?? 0) + (m.thoughtsTokenCount ?? 0) };
  }

  const reason = stopReason(finish, calls.length > 0);
  if (reason === "tool_use") for (const call of calls) yield { ...call, type: "tool_call" };
  yield { type: "done", provider: "gemini", stopReason: reason, usage };
};
