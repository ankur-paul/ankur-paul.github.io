import en from "@/messages/en.json";
import pa from "@/messages/pa.json";
import hi from "@/messages/hi.json";

export type Lang = "en" | "pa" | "hi";
export type Messages = { [key: string]: string | Messages };
type Vars = Record<string, string | number>;

export const LANGS: readonly Lang[] = ["pa", "hi", "en"];
export const DEFAULT_LANG: Lang = "en";
/** Cookie the server reads; localStorage key the client keeps in sync. */
export const LANG_COOKIE = "lang";
export const LANG_STORAGE_KEY = "ba.lang";
/** Each language's name in its own script, for the language buttons. */
export const LANG_NAMES: Record<Lang, string> = { pa: "ਪੰਜਾਬੀ", hi: "हिन्दी", en: "English" };

const catalog: Record<Lang, Messages> = { en, pa, hi };

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "pa" || value === "hi";
}

export function getMessages(lang: Lang): Messages {
  return catalog[lang];
}

function lookup(messages: Messages, key: string): string | undefined {
  let node: string | Messages | undefined = messages;
  for (const part of key.split(".")) {
    if (typeof node !== "object") return undefined;
    node = node[part];
  }
  return typeof node === "string" ? node : undefined;
}

function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** Builds a `t` over the given catalog. Exported for tests; the app uses `t`. */
export function makeT(messages: Record<Lang, Messages>) {
  return (lang: Lang, key: string, vars?: Vars): string =>
    interpolate(lookup(messages[lang], key) ?? lookup(messages.en, key) ?? key, vars);
}

/** `t("pa", "common.appName")`; `{name}` placeholders are filled from `vars`. Falls back to en, then the key. */
export const t = makeT(catalog);
