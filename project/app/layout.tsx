import type { Metadata } from "next";
import { Noto_Sans, Noto_Sans_Devanagari, Noto_Sans_Gurmukhi } from "next/font/google";
import { LangSync } from "@/components/lang-sync";
import { getCookieLang } from "@/lib/i18n/server";
import { DEFAULT_LANG, t } from "@/lib/i18n/t";
import "./globals.css";

const notoSans = Noto_Sans({ variable: "--font-noto-sans", subsets: ["latin"] });
const notoGurmukhi = Noto_Sans_Gurmukhi({ variable: "--font-noto-gurmukhi", subsets: ["gurmukhi"] });
const notoDevanagari = Noto_Sans_Devanagari({ variable: "--font-noto-devanagari", subsets: ["devanagari"] });

export const metadata: Metadata = {
  title: "Benefits Assistant",
  description: "Find government schemes, scholarships and help you may qualify for, in Punjabi, Hindi or English.",
};

// Every page reads the `lang` cookie, so no page has a static shell to validate.
export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieLang = await getCookieLang();
  const lang = cookieLang ?? DEFAULT_LANG;

  return (
    <html
      lang={lang}
      className={`${notoSans.variable} ${notoGurmukhi.variable} ${notoDevanagari.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <LangSync cookieLang={cookieLang} />
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="mx-auto w-full max-w-160 px-4 py-6 text-center text-base text-muted-foreground">
          {t(lang, "common.disclaimer")}
        </footer>
      </body>
    </html>
  );
}
