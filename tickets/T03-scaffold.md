# T03 — App scaffold: Next.js, Tailwind, shadcn, Vitest, i18n, landing, disclaimer
**Status:** DONE
**Prereqs:** — · **Branch:** t03-scaffold

## Goal
`project/` becomes a running Next.js app: landing page with the three language buttons, an empty chat page
shell, the disclaimer footer on every page, the i18n helper with all three message files, and every dependency
and npm script the later tickets need, so they only add code files. First app ticket; everything app-side builds
on it. Decisions: project/PLAN.md §1, §6, §10, §Assumed.

## Scope / files
- Scaffold with `create-next-app` (TypeScript, Tailwind, ESLint, App Router, no `src/`, alias `@/*`, npm).
  `project/` already holds `PLAN.md` and `.claude/`, so scaffold into a temp dir and move the files in.
  Before writing Next.js code, read the bundled docs in `node_modules/next/dist/docs/`.
- `npx shadcn@latest init`, then add `button card sheet badge input`.
- Dependencies (install all now): `zod @neondatabase/serverless @anthropic-ai/sdk @google/genai`;
  dev: `tsx vitest`.
- `package.json` scripts, exactly (files that don't exist yet are created by later tickets):
  `dev build start lint` (from the scaffold), `test: vitest run`, `env:check: tsx scripts/env-check.ts`,
  `validate: tsx scripts/validate.ts`, `db:migrate: tsx scripts/migrate.ts`, `seed: tsx scripts/seed.ts`,
  `extract: tsx scripts/extract.ts`, `search: tsx scripts/search.ts`, `llm:ping: tsx scripts/llm-ping.ts`,
  `eval:match: tsx eval/run-match.ts`, `eval:chat: tsx eval/run-chat.ts`.
- `scripts/load-env.ts`: loads `.env.local` with `loadEnvConfig` from `@next/env`; every script imports it first.
- `scripts/env-check.ts`: prints present/missing for `ANTHROPIC_API_KEY GEMINI_API_KEY DATABASE_URL IP_HASH_SALT`
  (never prints values); exit 1 if any missing. `.env.example` lists the same four names.
- `messages/en.json`, `messages/pa.json`, `messages/hi.json` with top-level sections
  `common landing chat scheme profile limits` (empty objects allowed where unused yet).
- `lib/i18n/t.ts`: `type Lang = "en" | "pa" | "hi"`; `getMessages(lang)`; `t(lang, key: string, vars?)`
  with dotted keys and `{name}` interpolation; falls back to `en`, then the key.
- Language: cookie `lang` (server) + `localStorage` `ba.lang` (client). `app/layout.tsx` sets `<html lang>` from
  the cookie (default `en`) and loads `Noto_Sans`, `Noto_Sans_Gurmukhi`, `Noto_Sans_Devanagari` via `next/font/google`.
- `app/layout.tsx` footer on every page: `common.disclaimer`.
- `app/page.tsx` (landing): app name, one-line tagline, three large buttons "ਪੰਜਾਬੀ", "हिन्दी", "English" that
  set the language and go to `/chat`; disclaimer.
- `app/chat/page.tsx`: shell only: header (app name, language switcher), empty message area with
  `chat.empty` hint, disabled input with `chat.placeholder`. T18 fills it in.

## Details
- Text (en; write pa and hi equivalents, T23 reviews them):
  - `common.appName`: "Benefits Assistant" · pa "ਸਰਕਾਰੀ ਯੋਜਨਾ ਸਹਾਇਕ" · hi "सरकारी योजना सहायक"
  - `landing.tagline`: "Find government schemes, scholarships and help you may qualify for, in your language."
  - `landing.choose`: "Choose your language"
  - `common.disclaimer`: "Not an official government service. Always confirm details on the official portal."
  - `chat.empty`: "Tell me a little about yourself, and I'll find schemes that may help you."
  - `chat.placeholder`: "Type your message…"
- Look: one column, max width ~640px, neutral greys + one accent colour, mobile-first, dark mode via
  `prefers-color-scheme`, tap targets ≥ 44px, base text ≥ 16px.
- Add `vitest.config.ts` with the `@` alias.
- Done as built:
  - Next.js 16.4 scaffolds with Cache Components on. Reading the `lang` cookie in the root layout needs
    `export const instant = false` in `app/layout.tsx` (no static shell; every route is dynamic anyway).
  - The cookie is set by server actions in `lib/i18n/actions.ts` (`setLang`, `chooseLangAndStart`), so the root
    layout and `<html lang>` re-render on a switch. `components/lang-sync.tsx` copies the cookie into `ba.lang`, and
    restores the cookie from `ba.lang` if it is gone. `lib/i18n/server.ts` has `getLang()` for server components.
  - `t.ts` also exports `LANGS`, `LANG_NAMES`, `isLang` and `makeT` (used by the test for fallback cases).
    Extra key `common.language` (switcher label).
  - Added `@next/env` as a direct dependency (for `scripts/load-env.ts`) and `@types/node@^24` (vitest 5 peer).
    shadcn's `base-nova` preset uses Base UI and the `cn` package (shadcn-ui/cn) instead of clsx + tailwind-merge.
  - Dark mode: shadcn's `.dark` class block became a `prefers-color-scheme` media query. Accent: teal `oklch(… 170)`.
  - After a soft navigation Next keeps the previous route in the DOM, hidden. Browser tests must match visible
    elements only.

## Tests
- `tests/i18n.test.ts`: the three message files have identical key sets (deep); `t()` interpolates and falls back.

## Check
`cd project && npm run dev`: http://localhost:3000 shows the landing; each language button opens `/chat` with the
header, hint and footer in that language; reload keeps it. `npm test` green, `npm run lint` clean,
`npm run build` succeeds, `npm run env:check` lists the four names as missing and exits 1.

## Done when
- [x] Landing and chat shell render in all three languages; language persists across reload
- [x] All npm scripts above exist in `package.json`; all listed dependencies installed
- [x] `messages/*.json` have the six sections and identical keys; `tests/i18n.test.ts` passes
- [x] `npm run build` and `npm run lint` pass; no `.env*` file committed
- [x] Committed: `T03: Next.js scaffold with i18n and landing`
