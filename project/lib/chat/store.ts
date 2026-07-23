// The chat history and profile, kept in the browser (PLAN.md §2, §3.2): `ba.messages` and `ba.profile` in
// localStorage, next to `ba.lang`. Every read and write is guarded, so the chat still works for the session
// when storage is blocked (private mode) or full; it just won't survive a reload.
import { z } from "zod";
import type { ErrorCode, SchemeCard } from "@/lib/agent/types";
import { clearAllTicked } from "@/lib/scheme/docs";
import { ProfileSchema, type Profile } from "@/lib/schema/profile";

export const MESSAGES_KEY = "ba.messages";
export const PROFILE_KEY = "ba.profile";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  /** Cards from the last `schemes` event of this reply. */
  schemes?: SchemeCard[];
  /** Set when the reply failed; the UI shows a translated message and "Try again". */
  error?: ErrorCode;
};

export type ChatState = { messages: ChatMessage[]; profile: Profile };

const SchemeCardSchema = z.object({
  slug: z.string(),
  name: z.object({ en: z.string(), pa: z.string().optional(), hi: z.string().optional() }),
  status: z.enum(["eligible", "likely", "need_info"]),
  benefit: z.string(),
  missing: z.array(ProfileSchema.keyof()),
});

const MessagesSchema = z.array(
  z.object({
    id: z.string(),
    role: z.enum(["user", "assistant"]),
    text: z.string(),
    schemes: z.array(SchemeCardSchema).optional(),
    error: z.string().optional(),
  }),
);

function read<T>(key: string, schema: z.ZodType<T>, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Blocked or full: keep going with the in-memory copy.
  }
}

function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Blocked: nothing was stored anyway.
  }
}

export function loadState(): ChatState {
  return {
    messages: read(MESSAGES_KEY, MessagesSchema, []) as ChatMessage[],
    profile: read(PROFILE_KEY, ProfileSchema, {}),
  };
}

export const saveMessages = (messages: ChatMessage[]) => write(MESSAGES_KEY, messages);
export const saveProfile = (profile: Profile) => write(PROFILE_KEY, profile);

/** Everything Start over forgets: chat, profile and the scheme pages' document ticks (`ba.lang` stays). */
export function clearStored() {
  remove(MESSAGES_KEY);
  remove(PROFILE_KEY);
  clearAllTicked();
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * One in-memory copy of the state for `useSyncExternalStore`, loaded from localStorage on first use.
 * The server snapshot is `null` (no storage there), so the page renders its loaded state only on the client.
 */
let state: ChatState | null = null;
const listeners = new Set<() => void>();

export const chatStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get(): ChatState {
    state ??= loadState();
    return state;
  },
  getServer(): ChatState | null {
    return null;
  },
  /**
   * Applies `fn` and notifies the page. A changed profile is stored at once; messages only when
   * `persistMessages` is set, so a streamed reply is written once when it ends, not on every text delta.
   */
  update(fn: (s: ChatState) => Partial<ChatState>, persistMessages = true) {
    const prev = chatStore.get();
    const next = { ...prev, ...fn(prev) };
    state = next;
    if (persistMessages) saveMessages(next.messages);
    if (next.profile !== prev.profile) saveProfile(next.profile);
    for (const listener of listeners) listener();
  },
  /** Start over: empty chat, empty profile, nothing stored. */
  clear() {
    state = { messages: [], profile: {} };
    clearStored();
    for (const listener of listeners) listener();
  },
};
