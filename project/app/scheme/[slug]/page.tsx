import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink, MessageCircle } from "lucide-react";
import { DocChecklist } from "@/components/scheme/DocChecklist";
import { StatusPanel } from "@/components/scheme/StatusPanel";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { getScheme } from "@/lib/db/queries";
import { getLang } from "@/lib/i18n/server";
import { t, type Lang } from "@/lib/i18n/t";

// Blocks on the database read instead of streaming behind Suspense, so an unknown slug gets a real 404 status.
export const instant = false;

const DATE_LOCALES: Record<Lang, string> = { en: "en-IN", pa: "pa-IN", hi: "hi-IN" };

/** "2026-11-28" as "28 November 2026" in the UI language. Read as UTC so the day never shifts. */
function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[lang], { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function SchemePage({ params }: PageProps<"/scheme/[slug]">) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const scheme = await getScheme(slug);
  if (!scheme) notFound();

  // Scheme text is English except the name, so English blocks carry lang="en" for screen readers.
  const name = scheme.name[lang];

  return (
    <div className="mx-auto flex w-full max-w-160 flex-1 flex-col">
      <SiteHeader lang={lang} />
      <main className="flex flex-col gap-8 px-4 py-8 text-base leading-relaxed">
        <div className="flex flex-col gap-3">
          <h1 lang={name ? lang : "en"} className="text-2xl font-semibold tracking-tight">
            {name ?? scheme.name.en}
          </h1>
          <p lang="en" className="text-lg text-muted-foreground">
            {scheme.summary}
          </p>
        </div>

        <StatusPanel lang={lang} scheme={scheme} />

        <Section title={t(lang, "scheme.benefits")}>
          <p lang="en">{scheme.benefits}</p>
        </Section>

        <Section title={t(lang, "scheme.eligibility")}>
          <p lang="en">{scheme.eligibilityText}</p>
        </Section>

        {scheme.documents.length > 0 && (
          <Section title={t(lang, "scheme.documents")}>
            <DocChecklist lang={lang} slug={scheme.slug} documents={scheme.documents} />
          </Section>
        )}

        {scheme.steps.length > 0 && (
          <Section title={t(lang, "scheme.steps")}>
            <ol lang="en" className="flex list-decimal flex-col gap-1 pl-6">
              {scheme.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Section>
        )}

        {scheme.applyUrl && (
          <a
            href={scheme.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ size: "lg" }), "h-14 w-full gap-2 text-lg")}
          >
            {t(lang, "scheme.apply")}
            <ExternalLink aria-hidden />
          </a>
        )}

        <Link
          href={`/chat?ask=${encodeURIComponent(scheme.slug)}`}
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-14 w-full gap-2 text-lg")}
        >
          <MessageCircle aria-hidden />
          {t(lang, "scheme.ask")}
        </Link>

        <Section title={t(lang, "scheme.sources")}>
          <ul className="flex flex-col gap-1">
            {scheme.sourceUrls.map((url) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-primary underline underline-offset-4"
                >
                  {url}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground">
            {t(lang, "scheme.lastVerified", { date: formatDate(scheme.lastVerified, lang) })}
          </p>
        </Section>
      </main>
    </div>
  );
}
