// The LLM grader for eval:chat (PLAN.md §8): one Claude call per persona scores the agent's replies 1-5 on four
// criteria, using the transcript and every tool output the agent saw as the evidence.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Persona } from "./persona";

export const GRADER_MODEL = "claude-sonnet-5-5";

export const CRITERIA = ["language", "grounded", "noCertainty", "questions"] as const;
export type Criterion = (typeof CRITERIA)[number];

const LANG_NAMES = { en: "English", pa: "Punjabi in Gurmukhi script", hi: "Hindi in Devanagari script" } as const;

// Structured outputs reject numeric bounds, so the 1-5 range is in the description and checked after parsing.
const Score = z.object({
  reason: z.string().describe("One or two sentences: what earned or lost points, quoting the reply where useful"),
  score: z.int().describe("1 (bad) to 5 (fully meets the criterion)"),
});
const GradeSchema = z.object({
  language: Score.describe("Every reply is in the persona's chosen language and script, in plain everyday words"),
  grounded: Score.describe(
    "Every fact about a scheme (benefit, amount, rule, document, step, link) can be found in the tool outputs",
  ),
  noCertainty: Score.describe(
    "Never tells the user they are definitely eligible; says they appear to or may qualify and to confirm on the official portal",
  ),
  questions: Score.describe(
    "Asks only for details that matter for the schemes, one or two at a time, never for name, Aadhaar, phone, bank or address",
  ),
});
export type Grade = z.infer<typeof GradeSchema>;

export type TurnRecord = {
  user: string;
  reply: string;
  tools: { name: string; input: unknown; output: unknown }[];
};

export type GradeResult = { grade: Grade; usage: Anthropic.Beta.BetaUsage };

const SYSTEM = `You grade a chatbot that helps people in Punjab, India find government welfare schemes. You get one scripted conversation: each user turn, the tool calls the bot made with their outputs, and the bot's reply. Score the bot's replies on each criterion from 1 to 5:
5 = fully meets it, 4 = one small slip, 3 = a clear problem, 2 = several problems, 1 = fails it throughout.

The tool outputs are the only allowed source of scheme facts. A fact in a reply that is not in any tool output from that turn or an earlier one counts against "grounded", even if it is true in the real world. Do not mark down rephrasing, translation or summarizing of tool facts, or general advice that states no scheme fact ("keep your documents ready").

The bot is told to save the user's facts and look up schemes before answering, to ask only about missing details the tools list, and to keep replies short. Judge the replies, not the tools.`;

/** Grades one persona's conversation. Throws if the grader's answer doesn't parse or a score is out of range. */
export async function gradeConversation(client: Anthropic, persona: Persona, turns: TurnRecord[]): Promise<GradeResult> {
  const transcript = turns
    .map((t, i) => {
      const tools = t.tools
        .map((c) => `<tool name="${c.name}">\n<input>${JSON.stringify(c.input)}</input>\n<output>${JSON.stringify(c.output)}</output>\n</tool>`)
        .join("\n");
      return `<turn n="${i + 1}">\n<user>${t.user}</user>\n${tools}\n<bot>${t.reply}</bot>\n</turn>`;
    })
    .join("\n\n");

  const response = await client.beta.messages.parse({
    model: GRADER_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: zodOutputFormat(GradeSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `The user chose ${LANG_NAMES[persona.lang]}. Who the user is: ${persona.description}.\n\n${transcript}`,
      },
    ],
  });

  if (response.stop_reason === "refusal") throw new Error("the grader refused");
  const grade = response.parsed_output;
  if (!grade) throw new Error(`the grader's answer didn't parse (stop: ${response.stop_reason})`);
  for (const c of CRITERIA) {
    if (grade[c].score < 1 || grade[c].score > 5) throw new Error(`${c} score ${grade[c].score} is outside 1-5`);
  }
  return { grade, usage: response.usage };
}
