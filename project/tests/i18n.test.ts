import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import pa from "@/messages/pa.json";
import hi from "@/messages/hi.json";
import { getMessages, makeT, t, type Messages } from "@/lib/i18n/t";

const SECTIONS = ["common", "landing", "chat", "scheme", "profile", "limits"];

/** Every key path, including section objects, so empty sections count too. */
function keyPaths(node: Messages, prefix = ""): string[] {
  return Object.entries(node).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? [path] : [path, ...keyPaths(value, path)];
  });
}

describe("message files", () => {
  it("have the six top-level sections", () => {
    for (const messages of [en, pa, hi]) {
      expect(Object.keys(messages).sort()).toEqual([...SECTIONS].sort());
    }
  });

  it("have identical key sets in all three languages", () => {
    const enKeys = keyPaths(en).sort();
    expect(keyPaths(pa).sort()).toEqual(enKeys);
    expect(keyPaths(hi).sort()).toEqual(enKeys);
  });

  it("have no empty strings", () => {
    for (const lang of ["en", "pa", "hi"] as const) {
      const messages = getMessages(lang);
      for (const path of keyPaths(messages)) {
        const value = path.split(".").reduce<unknown>((n, k) => (n as Messages)[k], messages);
        if (typeof value === "string") expect(value.trim(), `${lang}:${path}`).not.toBe("");
      }
    }
  });
});

describe("t()", () => {
  it("looks up dotted keys in the chosen language", () => {
    expect(t("en", "common.appName")).toBe("Benefits Assistant");
    expect(t("pa", "common.appName")).toBe("ਸਰਕਾਰੀ ਯੋਜਨਾ ਸਹਾਇਕ");
    expect(t("hi", "common.appName")).toBe("सरकारी योजना सहायक");
  });

  const tt = makeT({
    en: { greet: { hello: "Hello, {name}! You have {count} matches." }, onlyEn: "English only" },
    pa: { greet: { hello: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, {name}!" } },
    hi: {},
  });

  it("fills {name} placeholders and leaves unknown ones alone", () => {
    expect(tt("en", "greet.hello", { name: "Gurpreet", count: 3 })).toBe("Hello, Gurpreet! You have 3 matches.");
    expect(tt("pa", "greet.hello", { name: "ਗੁਰਪ੍ਰੀਤ" })).toBe("ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਗੁਰਪ੍ਰੀਤ!");
    expect(tt("en", "greet.hello", { name: "A" })).toBe("Hello, A! You have {count} matches.");
  });

  it("falls back to English, then to the key", () => {
    expect(tt("hi", "onlyEn")).toBe("English only");
    expect(tt("hi", "greet.hello", { name: "Asha", count: 1 })).toBe("Hello, Asha! You have 1 matches.");
    expect(tt("pa", "no.such.key")).toBe("no.such.key");
    expect(tt("en", "greet")).toBe("greet"); // a section, not a string
  });
});
