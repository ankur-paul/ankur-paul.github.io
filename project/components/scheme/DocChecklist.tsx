"use client";

import { useCallback, useSyncExternalStore } from "react";
import { t, type Lang } from "@/lib/i18n/t";
import { docsStore, stillNeeded, toggle } from "@/lib/scheme/docs";
import type { Scheme } from "@/lib/schema/scheme";

const NOTHING_TICKED: string[] = [];

/** A checkbox per required document, kept in `ba.docs.<slug>`, and what's still missing (PLAN.md §6). */
export function DocChecklist({ lang, slug, documents }: { lang: Lang; slug: string; documents: Scheme["documents"] }) {
  const get = useCallback(() => docsStore.get(slug), [slug]);
  // Nothing ticked on the server; the stored ticks appear once the page hydrates.
  const ticked = useSyncExternalStore(docsStore.subscribe, get, () => NOTHING_TICKED);
  const missing = stillNeeded(documents, ticked);

  return (
    <>
      <p className="text-muted-foreground">{t(lang, "scheme.docsHint")}</p>
      <ul className="flex flex-col">
        {documents.map((doc) => (
          <li key={doc.name}>
            <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2">
              <input
                type="checkbox"
                checked={ticked.includes(doc.name)}
                onChange={(e) => docsStore.set(slug, toggle(ticked, doc.name, e.target.checked))}
                className="mt-0.5 size-6 shrink-0 accent-primary"
              />
              <span lang="en">
                {doc.name}
                {doc.note && <span className="text-muted-foreground"> ({doc.note})</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="rounded-xl border bg-muted/50 p-4">
        {missing.length === 0 ? (
          t(lang, "scheme.haveAll")
        ) : (
          <>
            <span className="font-semibold">{t(lang, "scheme.stillNeeded")}</span>{" "}
            <span lang="en">{missing.join(", ")}</span>
          </>
        )}
      </p>
    </>
  );
}
