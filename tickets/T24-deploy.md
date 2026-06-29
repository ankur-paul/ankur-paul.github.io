# T24 — Deploy to Vercel and link the app from the site
**Status:** TODO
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

## Tests
manual: see Check.

## Check
Open the production URL on a phone: landing → chat in Punjabi → cards → scheme page → apply link. The local site's
Project section links to the URL.

## Done when
- [ ] Production deploy works end to end on a phone
- [ ] Production DB migrated and seeded with reviewed schemes
- [ ] Site Project section links to the live app; `project/README.md` written
- [ ] Committed: `T24: deploy and link live app`
