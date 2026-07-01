import { cookies } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, isLang, type Lang } from "./t";

/** The `lang` cookie if it holds a known language. */
export async function getCookieLang(): Promise<Lang | undefined> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(value) ? value : undefined;
}

/** The language from the `lang` cookie, or `en`. */
export async function getLang(): Promise<Lang> {
  return (await getCookieLang()) ?? DEFAULT_LANG;
}
