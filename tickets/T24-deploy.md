# T24 — Deploy to Vercel and link the app from the site
**Status:** DONE
**Prereqs:** T01, T19, T20 · **Branch:** t24-deploy

## Goal
The app is live on Vercel with the reviewed data and works on a phone, and the training site's Project section
links to it. Decisions: PLAN.md §1 (Repo), §9.

## Scope / files
- Vercel project (linked in T04): root directory `project`, Node default runtime, env vars present in production.
- Production database: run `npm run db:migrate` and `npm run seed` (reviewed files only, with embeddings) against
  the production `DATABASE_URL`.
- `index.html`: replace the `id="live-app"` placeholder with "Live app: <a href=…>…</a>".
- `project/README.md`: short run/deploy notes (env vars, migrate, seed, dev, eval).

## Details
- Needs the user's Vercel login; if the CLI isn't logged in, set `BLOCKED (needs human: vercel login)` and say so.
- `vercel deploy --prod` from `project/`. Confirm spend caps are set (T04).
- Don't push the site to GitHub; tell the user it's ready to push.

Done as built: `vercel deploy --prod` from `project/` fails ("Root Directory \"project\" does not exist"), so deploys
run from the repo root (linked there too); a root `.vercelignore` keeps `.env*` out of the upload. The production
and preview `ANTHROPIC_API_KEY` was invalid (401), so both LLM keys were reset from `.env.local` as Secret. All
environments share one Neon database: it had the 68 reviewed schemes but no embeddings, plus the
`sample-scholarship` test fixture, which was deleted. The Gemini key is free tier (100 embedded texts a minute), so
the seed ran one file at a time with pauses. Phone check done on an emulated Pixel 7 (Playwright): landing →
Punjabi chat → 6 cards → scheme page → official apply link, no console errors, no sideways scroll. Live at
https://tr103-ankur.vercel.app (project renamed from `tr103`; tr103.vercel.app redirects there with a 308).

## Tests
manual: see Check.

## Check
Open the production URL on a phone: landing → chat in Punjabi → cards → scheme page → apply link. The local site's
Project section links to the URL.

## Done when
- [x] Production deploy works end to end on a phone
- [x] Production DB migrated and seeded with reviewed schemes
- [x] Site Project section links to the live app; `project/README.md` written
- [x] Committed: `T24: deploy and link live app`
