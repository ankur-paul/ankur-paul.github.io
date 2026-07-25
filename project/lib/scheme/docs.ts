// The document checklist on a scheme page (PLAN.md §6): which listed documents the user has ticked, kept in
// localStorage as `ba.docs.<slug>` (an array of document names). Reads and writes are guarded like the chat
// store, so the checklist still works for the visit when storage is blocked.
import { z } from "zod";

const DOCS_PREFIX = "ba.docs.";
export const docsKey = (slug: string) => `${DOCS_PREFIX}${slug}`;

/** The listed documents not ticked yet, in the scheme's order. Ticks for documents no longer listed are ignored. */
export function stillNeeded(documents: readonly { name: string }[], ticked: readonly string[]): string[] {
  const have = new Set(ticked);
  return documents.map((d) => d.name).filter((name) => !have.has(name));
}

/** `ticked` with `name` added or removed. */
export function toggle(ticked: readonly string[], name: string, on: boolean): string[] {
  const rest = ticked.filter((n) => n !== name);
  return on ? [...rest, name] : rest;
}

const TickedSchema = z.array(z.string());
const EMPTY: string[] = [];

function readTicked(slug: string): string[] {
  try {
    const raw = localStorage.getItem(docsKey(slug));
    if (raw === null) return EMPTY;
    const parsed = TickedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : EMPTY;
  } catch {
    return EMPTY;
  }
}

function writeTicked(slug: string, ticked: string[]) {
  try {
    localStorage.setItem(docsKey(slug), JSON.stringify(ticked));
  } catch {
    // Blocked or full: keep the in-memory copy.
  }
}

/** Ticks per slug for `useSyncExternalStore`; each slug is loaded from localStorage on first use. */
const cache = new Map<string, string[]>();
const listeners = new Set<() => void>();

export const docsStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get(slug: string): string[] {
    let ticked = cache.get(slug);
    if (!ticked) {
      ticked = readTicked(slug);
      cache.set(slug, ticked);
    }
    return ticked;
  },
  set(slug: string, ticked: string[]) {
    cache.set(slug, ticked);
    writeTicked(slug, ticked);
    for (const listener of listeners) listener();
  },
};

/** Start over: forget every scheme's ticks, stored and in memory. */
export function clearAllTicked() {
  cache.clear();
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(DOCS_PREFIX)) keys.push(key);
    }
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    // Blocked: nothing was stored anyway.
  }
  for (const listener of listeners) listener();
}
