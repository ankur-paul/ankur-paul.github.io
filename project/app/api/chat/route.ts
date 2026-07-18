// POST /api/chat: runs the agent over the conversation and streams its events as SSE. PLAN.md §2, §5.4.
// Runs on the Node runtime, the default (a `runtime` export isn't allowed with cacheComponents).
import { z } from "zod";
import { AgentError, runAgent } from "@/lib/agent/loop";
import { sse } from "@/lib/agent/sse";
import type { ErrorCode } from "@/lib/agent/types";
import { ProfileSchema } from "@/lib/schema/profile";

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

export async function POST(req: Request): Promise<Response> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return errorStream("bad_request", 400);
  }
  const body = BodySchema.safeParse(json);
  if (!body.success || body.data.messages.at(-1)!.role !== "user") return errorStream("bad_request", 400);

  const events = runAgent(body.data);
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    async pull(controller) {
      try {
        const next = await events.next();
        if (cancelled) return;
        if (next.done) controller.close();
        else controller.enqueue(sse(next.value));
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
