// Server-sent events for /api/chat (PLAN.md §5.4).
import type { AgentEvent } from "./types";

const encoder = new TextEncoder();

/** One SSE event: `event: <type>`, then the rest of the event as JSON. */
export function sse({ type, ...data }: AgentEvent): Uint8Array<ArrayBuffer> {
  return encoder.encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
}
