import { afterEach, describe, expect, it, vi } from "vitest";
import { MESSAGES_KEY, PROFILE_KEY, clearStored, loadState, saveMessages, saveProfile } from "@/lib/chat/store";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}

describe("chat store", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("round-trips messages and profile", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    const messages = [{ id: "1", role: "user" as const, text: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ" }];
    saveMessages(messages);
    saveProfile({ age: 17, socialCategory: "SC" });
    expect(loadState()).toEqual({ messages, profile: { age: 17, socialCategory: "SC" } });
    clearStored();
    expect(loadState()).toEqual({ messages: [], profile: {} });
  });

  it("ignores stored data that is corrupt or the wrong shape", () => {
    const storage = memoryStorage();
    storage.data.set(MESSAGES_KEY, "{not json");
    storage.data.set(PROFILE_KEY, JSON.stringify({ age: -3 }));
    vi.stubGlobal("localStorage", storage);
    expect(loadState()).toEqual({ messages: [], profile: {} });
  });

  it("works when storage throws", () => {
    const boom = () => {
      throw new Error("SecurityError");
    };
    vi.stubGlobal("localStorage", { getItem: boom, setItem: boom, removeItem: boom });
    expect(() => saveMessages([])).not.toThrow();
    expect(() => clearStored()).not.toThrow();
    expect(loadState()).toEqual({ messages: [], profile: {} });
  });
});
