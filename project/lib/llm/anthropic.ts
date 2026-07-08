// Claude adapter. PLAN.md §5.3; settings are explained in tickets/T16-llm.md under "Done as built".
import Anthropic from "@anthropic-ai/sdk";
import { toolJsonSchema } from "./tool-schema";
import type { Adapter, Msg, Part, StopReason, ToolDef } from "./types";

export const CLAUDE_MODEL = "claude-sonnet-5-5";
const MAX_TOKENS = 16000;

let client: Anthropic | undefined;
const getClient = () => (client ??= new Anthropic({ maxRetries: 1 }));

export function toAnthropicMessages(messages: Msg[]): Anthropic.Beta.BetaMessageParam[] {
  return messages.map((m) => ({
    role: m.role,
    content: m.parts.map((p): Anthropic.Beta.BetaContentBlockParam => {
      switch (p.type) {
        case "text":
          return { type: "text", text: p.text };
        case "tool_call":
          return { type: "tool_use", id: p.id, name: p.name, input: p.input };
        case "tool_result":
          return { type: "tool_result", tool_use_id: p.id, content: p.content, ...(p.isError ? { is_error: true } : {}) };
      }
    }),
  }));
}

/** Tool order and text come straight from the caller, so the cached prefix stays byte-stable. */
export function toAnthropicTools(tools: ToolDef[]): Anthropic.Beta.BetaTool[] {
  return tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: toolJsonSchema(t) as Anthropic.Beta.BetaTool.InputSchema,
    strict: true,
  }));
}

/**
 * The parts of a finished Claude turn that the neutral history keeps: text and tool calls. Thinking blocks
 * (the short progress notes `between_tools` returns) are dropped. With a server-side fallback, only what
 * follows the last `fallback` block is kept, as the API asks: tool calls before it belong to the model that declined.
 */
export function fromAnthropicContent(content: Anthropic.Beta.BetaContentBlock[]): Part[] {
  const lastFallback = content.findLastIndex((b) => b.type === "fallback");
  const parts: Part[] = [];
  content.forEach((b, i) => {
    if (b.type === "text") parts.push({ type: "text", text: b.text });
    else if (b.type === "tool_use" && i > lastFallback) {
      parts.push({ type: "tool_call", id: b.id, name: b.name, input: b.input as Record<string, unknown> });
    }
  });
  return parts;
}

function stopReason(reason: Anthropic.Beta.BetaStopReason | null): StopReason {
  switch (reason) {
    case "end_turn":
    case "tool_use":
    case "max_tokens":
    case "refusal":
      return reason;
    default:
      return "other";
  }
}

/** Failures worth retrying on Gemini: rate limit, 5xx/overloaded, connection errors and timeouts. */
export function isClaudeTransient(err: unknown): boolean {
  if (err instanceof Anthropic.RateLimitError) return true;
  if (err instanceof Anthropic.InternalServerError) return true;
  if (err instanceof Anthropic.APIConnectionError) return !(err instanceof Anthropic.APIUserAbortError);
  // An `error` event inside the SSE stream has no HTTP status; its body says what kind it was.
  if (err instanceof Anthropic.APIError && err.status === undefined) {
    return err.type === "overloaded_error" || err.type === "api_error" || err.type === "rate_limit_error";
  }
  return false;
}

export const claudeAdapter: Adapter = async function* (req) {
  const stream = getClient().beta.messages.stream(
    {
      model: CLAUDE_MODEL,
      max_tokens: MAX_TOKENS,
      // Refusals in the cyber and frontier_llm categories are retried server-side on Sonnet 5.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      // No extended thinking, so the neutral history (which keeps no thinking blocks) stays valid across turns.
      thinking: { type: "between_tools" },
      output_config: { effort: req.effort ?? "low" },
      system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
      tools: toAnthropicTools(req.tools),
      tool_choice: { type: "auto" },
      // A second breakpoint on the latest message caches the history for the next step of the agent loop.
      cache_control: { type: "ephemeral" },
      messages: toAnthropicMessages(req.messages),
    },
    { signal: req.signal },
  );

  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield { type: "text", delta: event.delta.text };
    }
  }

  const message = await stream.finalMessage();
  const reason = stopReason(message.stop_reason);
  // Tool calls run only on a clean tool_use stop: after max_tokens or a refusal their input may be cut off.
  if (reason === "tool_use") {
    for (const part of fromAnthropicContent(message.content)) {
      if (part.type === "tool_call") yield { ...part };
    }
  }
  const u = message.usage;
  yield {
    type: "done",
    provider: "claude",
    stopReason: reason,
    usage: {
      input: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
      output: u.output_tokens,
    },
  };
};
