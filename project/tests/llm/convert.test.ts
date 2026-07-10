import { describe, expect, it } from "vitest";
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { fromAnthropicContent, toAnthropicMessages, toAnthropicTools } from "@/lib/llm/anthropic";
import { FOREIGN_SIGNATURE, fromGeminiParts, toGeminiContents, toGeminiTools } from "@/lib/llm/gemini";
import type { Msg, ToolDef } from "@/lib/llm";

const history: Msg[] = [
  { role: "user", parts: [{ type: "text", text: "Schemes for a widow in Ludhiana?" }] },
  {
    role: "assistant",
    parts: [
      { type: "text", text: "Let me check." },
      { type: "tool_call", id: "toolu_1", name: "find_schemes", input: { category: "pension" } },
    ],
  },
  {
    role: "user",
    parts: [{ type: "tool_result", id: "toolu_1", content: '{"matches":[]}' }],
  },
  {
    role: "assistant",
    parts: [{ type: "tool_call", id: "toolu_2", name: "get_scheme", input: { slug: "x" } }],
  },
  { role: "user", parts: [{ type: "tool_result", id: "toolu_2", content: "not found", isError: true }] },
  { role: "assistant", parts: [{ type: "text", text: "I found nothing." }] },
];

const tool: ToolDef = {
  name: "find_schemes",
  description: "Find schemes",
  input: z.object({ category: z.enum(["pension", "education"]).optional().describe("Filter") }),
};

describe("Claude conversion", () => {
  it("maps tool calls and results to tool_use / tool_result blocks", () => {
    const out = toAnthropicMessages(history);
    expect(out[1]).toEqual({
      role: "assistant",
      content: [
        { type: "text", text: "Let me check." },
        { type: "tool_use", id: "toolu_1", name: "find_schemes", input: { category: "pension" } },
      ],
    });
    expect(out[2].content).toEqual([{ type: "tool_result", tool_use_id: "toolu_1", content: '{"matches":[]}' }]);
    expect(out[4].content).toEqual([{ type: "tool_result", tool_use_id: "toolu_2", content: "not found", is_error: true }]);
  });

  it("round-trips an assistant turn", () => {
    for (const msg of history.filter((m) => m.role === "assistant")) {
      const [converted] = toAnthropicMessages([msg]);
      expect(fromAnthropicContent(converted.content as Anthropic.Beta.BetaContentBlock[])).toEqual(msg.parts);
    }
  });

  it("drops thinking blocks and tool calls from before a server-side fallback", () => {
    const content = [
      { type: "thinking", thinking: "note", signature: "s" },
      { type: "tool_use", id: "a", name: "get_scheme", input: {} },
      { type: "fallback" },
      { type: "text", text: "ok" },
      { type: "tool_use", id: "b", name: "get_scheme", input: { slug: "y" } },
    ] as unknown as Anthropic.Beta.BetaContentBlock[];
    expect(fromAnthropicContent(content)).toEqual([
      { type: "text", text: "ok" },
      { type: "tool_call", id: "b", name: "get_scheme", input: { slug: "y" } },
    ]);
  });

  it("writes strict tools with a plain JSON Schema", () => {
    expect(toAnthropicTools([tool])).toEqual([
      {
        name: "find_schemes",
        description: "Find schemes",
        strict: true,
        input_schema: {
          type: "object",
          properties: { category: { type: "string", enum: ["pension", "education"], description: "Filter" } },
          additionalProperties: false,
        },
      },
    ]);
  });
});

describe("Gemini conversion", () => {
  it("maps roles, calls and results, naming each result's function", () => {
    const out = toGeminiContents(history);
    expect(out.map((c) => c.role)).toEqual(["user", "model", "user", "model", "user", "model"]);
    expect(out[1].parts).toEqual([
      { text: "Let me check." },
      {
        functionCall: { id: "toolu_1", name: "find_schemes", args: { category: "pension" } },
        thoughtSignature: FOREIGN_SIGNATURE,
      },
    ]);
    expect(out[2].parts).toEqual([
      { functionResponse: { id: "toolu_1", name: "find_schemes", response: { output: '{"matches":[]}' } } },
    ]);
    expect(out[4].parts).toEqual([
      { functionResponse: { id: "toolu_2", name: "get_scheme", response: { error: "not found" } } },
    ]);
  });

  it("round-trips an assistant turn, keeping Gemini's own signature", () => {
    const msg: Msg = {
      role: "assistant",
      parts: [
        { type: "text", text: "Checking." },
        { type: "tool_call", id: "g1", name: "get_scheme", input: { slug: "x" }, geminiSignature: "sig" },
      ],
    };
    const [converted] = toGeminiContents([msg]);
    expect(converted.parts![1].thoughtSignature).toBe("sig");
    expect(fromGeminiParts(converted.parts!)).toEqual(msg.parts);
  });

  it("drops thought parts and gives id-less calls an id", () => {
    const parts = fromGeminiParts([{ text: "thinking", thought: true }, { functionCall: { name: "get_scheme", args: {} } }]);
    expect(parts).toHaveLength(1);
    expect(parts[0]).toMatchObject({ type: "tool_call", name: "get_scheme", input: {} });
    expect((parts[0] as { id: string }).id).toMatch(/^call_[0-9a-f]{32}$/);
  });

  it("declares tools with the same JSON Schema, and none when there are no tools", () => {
    expect(toGeminiTools([tool])).toEqual([
      {
        functionDeclarations: [
          {
            name: "find_schemes",
            description: "Find schemes",
            parametersJsonSchema: toAnthropicTools([tool])[0].input_schema,
          },
        ],
      },
    ]);
    expect(toGeminiTools([])).toBeUndefined();
  });
});
