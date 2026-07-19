// POST /api/chat: runs the agent over the conversation and streams its events as SSE. PLAN.md §2, §5.4, §9.
// Runs on the Node runtime, the default (a `runtime` export isn't allowed with cacheComponents).
import { z } from "zod";
import { AgentError, runAgent } from "@/lib/agent/loop";
import { sse } from "@/lib/agent/sse";
import type { ErrorCode } from "@/lib/agent/types";
import { insertChatLog, type ChatLog } from "@/lib/db/queries";
import { checkAndCount, hashIp } from "@/lib/limits/rate-limit";
import { ProfileSchema } from "@/lib/schema/profile";

const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY = 20;

const BodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string() })).min(1),
  profile: ProfileSchema,
  lang: z.enum(["en", "pa", "hi"]),
});

const HEADERS = {
  "content-type": "text/event-stream; charset=utf-8",
  "cache-control": "no-cache, no-transform",
  "x-accel-buffering": "no",
};

const errorStream = (code: ErrorCode, status: number) =>
  new Response(sse({ type: "error", code }), { status, headers: HEADERS });

/** The client's IP: the first `x-forwarded-for` entry, which Vercel sets. */
function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** A failed log write is only reported: the user already has the answer. */
async function logChat(log: ChatLog): Promise<void> {
  try {
    await insertChatLog(log);
  } catch (err) {
    console.error("[api/chat] chat log failed", err);
  }
}

export async function POST(req: Request): Promise<Response> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return errorStream("bad_request", 400);
  }
  const body = BodySchema.safeParse(json);
  if (!body.success || body.data.messages.at(-1)!.role !== "user") return errorStream("bad_request", 400);
  const { messages, profile, lang } = body.data;
  const userText = messages.at(-1)!.text;
  if (userText.length > MAX_MESSAGE_CHARS) return errorStream("too_long", 413);

  // If the counter can't be reached the request goes through: the chat itself may still work.
  try {
    if (!(await checkAndCount(hashIp(clientIp(req)))).allowed) return errorStream("rate_limited", 429);
  } catch (err) {
    console.error("[api/chat] rate limit check failed", err);
  }

  // The last 20 messages, starting on a user turn.
  const recent = messages.slice(-MAX_HISTORY);
  while (recent[0].role !== "user") recent.shift();

  const started = Date.now();
  const toolCalls: string[] = [];
  let reply = "";
  const events = runAgent({ messages: recent, profile, lang }, { onToolCall: (name) => toolCalls.push(name) });
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    async pull(controller) {
      try {
        const next = await events.next();
        if (cancelled) return;
        if (next.done) return controller.close();
        const e = next.value;
        controller.enqueue(sse(e));
        if (e.type === "text") reply += e.delta;
        // Written before the stream closes, so the function stays alive for it; the client already has `done`.
        if (e.type === "done") {
          await logChat({
            lang,
            provider: e.provider,
            turns: [
              { role: "user", text: userText },
              { role: "assistant", text: reply },
            ],
            toolCalls,
            latencyMs: Date.now() - started,
            inputTokens: e.usage.input,
            outputTokens: e.usage.output,
          });
        }
      } catch (err) {
        if (cancelled) return;
        const code: ErrorCode = err instanceof AgentError ? err.code : "internal";
        console.error("[api/chat]", err instanceof AgentError ? (err.cause ?? err) : err);
        controller.enqueue(sse({ type: "error", code }));
        controller.close();
      }
    },
    // The client went away. The loop stops at its next event, which also aborts the model request.
    cancel() {
      cancelled = true;
      events.return(undefined).catch(() => {});
    },
  });
  return new Response(stream, { headers: HEADERS });
}
