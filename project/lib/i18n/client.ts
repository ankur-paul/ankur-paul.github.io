import { LANG_STORAGE_KEY, isLang, type Lang } from "./t";

/** Mirrors the language into `ba.lang` in localStorage (the cookie is set by a server action). */
export function storeLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Storage can be blocked (private mode); the cookie is enough.
  }
}

export function readStoredLang(): Lang | undefined {
  try {
    const value = localStorage.getItem(LANG_STORAGE_KEY);
    return isLang(value) ? value : undefined;
  } catch {
    return undefined;
  }
}
