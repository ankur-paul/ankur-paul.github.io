// One streamed model turn: Claude first, Gemini when Claude fails before its first event. PLAN.md §5.3.
import { claudeAdapter, isClaudeTransient } from "./anthropic";
import { geminiAdapter } from "./gemini";
import type { Adapter, ChatRequest, LlmEvent, Provider } from "./types";

export * from "./types";

export const FIRST_EVENT_TIMEOUT_MS = 20_000;

export class FirstEventTimeoutError extends Error {
  constructor(
    readonly provider: Provider,
    ms: number,
  ) {
    super(`${provider} sent nothing within ${ms} ms`);
    this.name = "FirstEventTimeoutError";
  }
}

export type ChatDeps = {
  claude?: Adapter;
  gemini?: Adapter;
  firstEventTimeoutMs?: number;
  /** Called with Claude's error when the turn moves to Gemini. Defaults to a console warning. */
  onFallback?: (err: unknown) => void;
};

const warnFallback = (err: unknown) => {
  const what = err instanceof Error ? `${err.name}${"status" in err && err.status ? ` ${err.status}` : ""}` : String(err);
  console.warn(`[llm] Claude failed before its first event (${what}); using Gemini`);
};

/**
 * Streams one model turn. Rate limits, 5xx, connection errors and a first-event timeout from Claude move the
 * turn to Gemini, but only before Claude has yielded anything; after that, errors propagate. Gemini gets the
 * same first-event timeout, so a stalled fallback fails instead of hanging.
 */
export async function* chat(req: ChatRequest, deps: ChatDeps = {}): AsyncGenerator<LlmEvent> {
  const { claude = claudeAdapter, gemini = geminiAdapter, firstEventTimeoutMs = FIRST_EVENT_TIMEOUT_MS } = deps;
  try {
    yield* await start("claude", claude, req, firstEventTimeoutMs);
  } catch (err) {
    if (!(err instanceof StartError)) throw err;
    if (!(err.reason instanceof FirstEventTimeoutError) && !isClaudeTransient(err.reason)) throw err.reason;
    (deps.onFallback ?? warnFallback)(err.reason);
    try {
      yield* await start("gemini", gemini, req, firstEventTimeoutMs);
    } catch (geminiErr) {
      throw geminiErr instanceof StartError ? geminiErr.reason : geminiErr;
    }
  }
}

/** Marks an error thrown before the adapter's first event, the only point where falling back is safe. */
class StartError extends Error {
  constructor(readonly reason: unknown) {
    super("adapter failed before its first event");
  }
}

/**
 * Waits up to `ms` for the adapter's first event, then returns a stream of all its events. Errors before the
 * first event are thrown as StartError; later ones propagate unchanged from the returned stream.
 */
async function start(provider: Provider, adapter: Adapter, req: ChatRequest, ms: number) {
  const abort = new AbortController();
  const events = adapter({ ...req, signal: abort.signal })[Symbol.asyncIterator]();
  let first: IteratorResult<LlmEvent>;
  try {
    first = await withTimeout(events.next(), ms, () => new FirstEventTimeoutError(provider, ms));
  } catch (err) {
    abort.abort();
    // Not awaited: a stalled generator would never let return() settle.
    events.return?.().catch(() => {});
    throw new StartError(err);
  }
  return (async function* () {
    let finished = first.done === true;
    try {
      if (!first.done) yield first.value;
      while (!finished) {
        const next = await events.next();
        finished = next.done === true;
        if (!next.done) yield next.value;
      }
    } finally {
      // The caller stopped reading early: cancel the HTTP request.
      if (!finished) abort.abort();
    }
  })();
}

function withTimeout<T>(promise: Promise<T>, ms: number, error: () => Error): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(error()), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
