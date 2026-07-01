"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LANG_COOKIE, isLang } from "./t";

const ONE_YEAR = 60 * 60 * 24 * 365;

async function writeLangCookie(lang: unknown) {
  if (!isLang(lang)) throw new Error("Unknown language");
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
}

/** Sets the `lang` cookie; the page re-renders in the new language. */
export async function setLang(lang: unknown) {
  await writeLangCookie(lang);
}

/** Landing buttons: set the language, then open the chat. */
export async function chooseLangAndStart(lang: unknown) {
  await writeLangCookie(lang);
  redirect("/chat");
}
