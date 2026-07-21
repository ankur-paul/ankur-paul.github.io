# Government Benefits Assistant: Implementation Plan

An AI web app that helps people in Punjab find government welfare schemes, scholarships, subsidies and financial help they may qualify for. It explains eligibility and documents, and points them to the official application portal. It works in Punjabi, Hindi and English.

This is a 4-week training project (TR-103): Mon 1 Dec to Fri 26 Dec 2026. It should be a working demo built on real, hand-checked data. It is not a production government service.

## 1. Decisions

| Area | Decision |
|---|---|
| Scope | Demo quality, about 70 hand-checked schemes (Punjab state + central schemes open to Punjab residents) |
| Data source | myScheme.gov.in and official Punjab department pages. Each scheme keeps its source URLs and a last-verified date |
| Eligibility | Hybrid: structured eligibility fields + a code filter decide matches; the LLM explains them and answers questions using RAG |
| Interaction | Chat-first. The assistant collects the user's details through conversation and shows matched schemes as cards |
| Screens | Landing (pick a language), Chat, Scheme detail. Nothing else |
| Accounts | None. The profile and chat history live in the browser. Logs on the server don't identify the user |
| Languages | Punjabi (Gurmukhi), Hindi, English, plus romanized input. Interface text is translated by hand; scheme content is translated live by the LLM; official names stay as they are |
| Application help | Guidance, a document checklist and links to the official portal. No form filling or submission |
| Voice | Stretch goal: a mic button using the browser speech API |
| Stack | One Next.js (TypeScript) app on Vercel |
| Main LLM | Claude Sonnet 5.5 (`claude-sonnet-5-5`) through `@anthropic-ai/sdk` |
| Fallback LLM | Gemini through `@google/genai` (current Flash model; confirm the ID when wiring it up) |
| LLM layer | Our own `lib/llm/` module, with no AI SDK in between. Streams to the browser over SSE |
| Embeddings | Gemini `gemini-embedding-001`, 768 dimensions (normalised), stored in pgvector |
| Database | Neon Postgres (Vercel Marketplace) with pgvector. A Neon dev branch for local work |
| UI | Tailwind + a few shadcn/ui components, Noto Sans (+ Gurmukhi, Devanagari), mobile-first, dark mode follows the system |
| Cost guard | 30 messages per IP per hour (stored in Postgres), a message length cap, monthly spend limits in both provider consoles |
| Repo | The app lives in `project/` in the tr103 repo (the public GitHub Pages site). Vercel root directory = `project/`. Day reports are LaTeX in `reports/` at the repo root, built into `pdfs/DayN.pdf` |

## 2. Architecture

```
Browser (Next.js client)
  - language choice, profile, chat history in localStorage
  - sends {messages, profile, lang} on each turn
        |  POST /api/chat  (SSE stream back)
        v
/api/chat route (Node runtime)
  - rate limit check (Postgres)
  - agent loop: lib/llm.chat() -> Claude Sonnet 5.5
        |   on 429 / 5xx / timeout before first token -> Gemini
        v
  tools (lib/agent/tools/*)
    update_profile      -> returns merged profile (streamed to client)
    find_schemes        -> lib/eligibility (pure code filter over schemes table)
    search_scheme_info  -> pgvector similarity over scheme_chunks
    get_scheme          -> schemes table
    check_documents     -> compares documents the user has with required docs
        |
        v
Neon Postgres + pgvector
  schemes, scheme_chunks, rate_limits, chat_logs

Offline pipeline (scripts/, run by hand)
  fetch official pages -> Claude extracts to JSON -> you review
  data/schemes/*.json (git) -> validate (zod) -> seed DB -> chunk + embed
```

The server keeps no state between turns. Each request carries the conversation and profile, so there are no sessions or accounts.

## 3. Data model

### 3.1 Scheme file (`data/schemes/<slug>.json`, validated by `lib/schema/scheme.ts`)

```ts
Scheme {
  slug: string
  name: { en: string; pa?: string; hi?: string }   // official spellings only
  level: "central" | "state"
  department: string
  categories: ("education" | "pension" | "health" | "agriculture" |
               "women_child" | "housing_food" | "jobs_loans")[]
  summary: string                // 2-3 lines, English
  benefits: string               // what the person gets
  eligibility: Eligibility       // structured, see below
  eligibilityText: string        // the original wording, for RAG and display
  documents: { name: string; note?: string }[]
  steps: string[]
  mode: "online" | "offline" | "both"
  applyUrl?: string
  sourceUrls: string[]           // at least one
  lastVerified: string           // ISO date
}

Eligibility {                    // every field optional; missing = "not stated"
  age?: { min?: number; max?: number }
  gender?: ("male" | "female" | "transgender")[]
  socialCategory?: ("SC" | "ST" | "BC" | "OBC" | "General" | "EWS" | "Minority")[]
  maxAnnualFamilyIncome?: number          // INR
  occupation?: string[]                   // farmer, student, labourer, ...
  education?: string[]                    // class-10, class-12, ug, pg, iti, ...
  punjabDomicile?: boolean
  area?: ("rural" | "urban")[]
  minDisabilityPercent?: number
  bpl?: boolean
  maxLandholdingAcres?: number
  maritalStatus?: ("widow" | "divorcee" | "unmarried" | "married")[]
  notes?: string                          // conditions too odd for the fields
}
```

### 3.2 User profile (browser only)

The same fields as `Eligibility`, from the user's side: `age, gender, district, area, socialCategory, annualFamilyIncome, occupation, education, disabilityPercent, bpl, landholdingAcres, maritalStatus, punjabDomicile`. Every field is optional and fills in as the chat goes on.

`occupation` and `education` are matched as exact words (case and surrounding spaces ignored), so scheme files and the profile use the same lowercase, hyphenated values (set in T14):

- **occupation:** `farmer` (cultivates land they own), `tenant-farmer`, `sharecropper`, `agricultural-labourer`, `labourer`, `street-vendor`, `student`, `homemaker`, `salaried`, `self-employed`, `unemployed`, `retired`, or a PM Vishwakarma trade (`carpenter`, `tailor`, `barber`, `potter`, … as listed in `pm-vishwakarma.json`). A scheme for all cultivators lists `farmer, tenant-farmer, sharecropper`; one that needs owned land lists only `farmer`. Scholarships list `student`.
- **education:** the class or course the person is in now, or the highest one finished if not studying: `none`, `pre-primary`, `class-1` … `class-12`, `iti`, `diploma`, `ug`, `pg`, `phd`. A scheme lists every level it covers (class 9 to 12 is `class-9, class-10, class-11, class-12`).

### 3.3 Tables

- `schemes`: one row per scheme. The JSON file content goes in a `jsonb` column, and the fields used for filtering are pulled out into their own columns.
- `scheme_chunks`: `scheme_slug, section (summary|eligibility|benefits|documents|steps), content, embedding vector(768)`, HNSW index.
- `rate_limits`: `ip_hash, window_start, count`.
- `chat_logs`: `id, created_at, lang, provider, turns jsonb, tool_calls jsonb, latency_ms, tokens`. No IP and no profile, kept for debugging and evaluation.

## 4. Eligibility matching (`lib/eligibility/`)

This is a pure function, `match(profile, scheme) -> { status, reasons[], missing[] }`, built test-first.

- For each stated rule: if the profile has the value, check it. If not, add the field to `missing`.
- A rule the scheme doesn't state never rules a scheme out.
- Status:
  - `not_eligible`: at least one rule fails.
  - `eligible`: every stated rule passes and nothing is missing.
  - `likely`: no failures, 1-2 fields missing.
  - `need_info`: no failures, 3 or more fields missing.
- `rank(profile, schemes)` sorts the results eligible > likely > need_info, then by how specific the scheme is. `not_eligible` schemes are left out.
- `nextQuestions(profile, candidates)` returns the missing fields that would change the most results. The agent uses it to decide what to ask next.

## 5. Agent (`lib/agent/`)

### 5.1 Tools

| Tool | Input | Does |
|---|---|---|
| `update_profile` | partial profile | Merges facts the user stated. The merged profile is streamed to the client |
| `find_schemes` | optional category filter | Runs `rank()` and returns the top matches with status, reasons, missing fields and `nextQuestions` |
| `search_scheme_info` | query, optional slug | Embeds the query and returns the top 5 chunks with their source URLs |
| `get_scheme` | slug | Returns the full record |
| `check_documents` | slug, documents the user has | Returns what's missing, with notes |

Tools use `strict: true` schemas and `tool_choice: auto`. Each tool definition is written once as zod/JSON Schema, and an adapter converts it to Claude's and Gemini's formats.

### 5.2 System prompt rules

- Reply in the user's chosen language. Keep official scheme names as they are. Understand romanized Punjabi and Hindi.
- Ask one or two questions at a time, only the ones `nextQuestions` says matter. Never ask for a name, Aadhaar number, phone number or address.
- Never say "you are eligible". Say "you appear to qualify, confirm on the official portal".
- Every scheme fact must come from tool output, with its source link. If retrieval returns nothing relevant, say so.
- Decline topics that aren't about schemes or benefits, politely.
- Plain, short language. Many users are first-time internet users.

The system prompt and tools are kept byte-stable so prompt caching works.

### 5.3 LLM module (`lib/llm/`)

- `chat({system, messages, tools, onEvent})` keeps history in a format that isn't tied to either provider (text, tool calls, tool results). Separate adapters convert it for each provider.
- Claude adapter: `claude-sonnet-5-5`, streaming, `maxRetries: 1`, prompt caching on the system prompt and tools. Server-side refusal fallback is turned on (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`). Check `stop_reason` before running any tools.
- Thinking and effort: chat runs at low effort. **Before writing the loop (week 3), check the Sonnet 5.5 preserved-thinking rules** in the claude-api skill's migration guide. Plain-text history across turns has to be valid, which probably means `thinking: {type: "between_tools"}` for the chat route.
- Gemini adapter: used when Claude fails with 429, 5xx, a timeout or a connection error **before the first token arrives**. If a failure happens mid-stream, the user sees an error and a retry button.
- The provider used is logged in `chat_logs.provider`.

### 5.4 Stream events to the client (SSE)

`text` (token delta), `profile` (merged profile), `schemes` (match cards), `docs` (checklist result), `error`, `done`.

## 6. Frontend

Kept clean and minimal: one column, generous spacing, one accent colour, no dashboard.

- **`/` Landing:** title, one line on what the app does, three big language buttons (ਪੰਜਾਬੀ · हिन्दी · English), the "not an official government service" note. Choosing a language opens the chat.
- **`/chat`:** message list, input box (mic button later), and a small "Your details" chip that opens a sheet where the user can view, edit or clear their profile. Scheme cards appear inline in the chat with the name, a status badge (eligible / likely / need info), one-line benefit and a "Details" link. A "Start over" button clears localStorage.
- **`/scheme/[slug]`:** name, status for the current profile, benefits, eligibility, a document checklist the user can tick (showing what's missing), steps, an "Apply on official site" button, sources and the last-verified date. "Ask about this scheme" returns to the chat with that scheme as context.
- **i18n:** `messages/{en,pa,hi}.json` for every interface string, plus a small `t()` helper (no library). The language is stored in a cookie and in localStorage.
- **Accessibility:** large tap targets, a readable base size of 16px or more, the `lang` attribute set correctly, keyboard-usable controls, good contrast.

## 7. Data pipeline (`scripts/`)

1. `scripts/sources.ts`: the list of about 70 schemes with their official URLs, filled in by hand.
2. `scripts/extract.ts <slug>`: fetches the source pages, asks Claude (higher effort) to fill the `Scheme` schema through structured output, and writes `data/schemes/<slug>.json` marked `"reviewed": false`.
3. **Hand review:** you check each file against the source, fix it and set `reviewed: true`. Git is the admin tool.
4. `scripts/seed.ts`: validates every file with zod, refuses unreviewed files in production, upserts `schemes`, splits each scheme into chunks by section, embeds them with Gemini and upserts `scheme_chunks`. Running it twice does no harm.

Starting categories and target counts: education and scholarships 18, pensions and social security 10, agriculture 10, jobs, skills and loans 10, women and child 8, housing, food and utilities 8, health 6. Collect education, pensions and agriculture first.

## 8. Testing and evaluation

- **Unit tests (Vitest):** the eligibility filter (written test-first), profile merging, i18n key coverage (every key exists in all three languages), and schema validation of every data file.
- **Persona eval (`eval/personas/*.json`):** about 30 personas across Punjabi, Hindi and English (a farmer with 3 acres, an SC student in class 12, a 62-year-old widow in Bathinda, and so on). Each one lists the slugs it must match and must not match. `npm run eval:match` scores the filter directly. `npm run eval:chat` runs a scripted conversation through the agent and checks what it found.
- **Answer quality:** an LLM grader checks a sample of answers for correct language, citations and no made-up facts. The results go into the report.

## 9. Safety, privacy and cost

- No identity fields are collected. The prompt tells the assistant to refuse to ask for them.
- IPs are stored only as a salted hash, in `rate_limits` alone.
- Rate limit is 30 messages per IP per hour and 1,000 characters per message. Spend caps are set in the Anthropic and Google consoles.
- A disclaimer in all three languages appears on every page. Every scheme shows when it was last verified.
- API keys stay on the server only (`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`).

## 10. Project structure

```
project/
  app/
    page.tsx                 landing
    chat/page.tsx
    scheme/[slug]/page.tsx
    api/chat/route.ts
  components/                chat/, scheme-card, profile-sheet, ui/ (shadcn)
  lib/
    llm/                     index.ts, anthropic.ts, gemini.ts, types.ts
    agent/                   loop.ts, prompt.ts, tools/*.ts
    eligibility/             match.ts, rank.ts, next-questions.ts
    retrieval/               chunk.ts, embed.ts, search.ts
    db/                      client.ts, schema.sql, queries.ts
    schema/                  scheme.ts, profile.ts (zod)
    i18n/                    t.ts
  messages/                  en.json, pa.json, hi.json
  data/schemes/              *.json (reviewed scheme records)
  scripts/                   sources.ts, extract.ts, seed.ts
  eval/                      personas/, run-match.ts, run-chat.ts
  PLAN.md
```

At the repo root: `index.html` + `pdfs/` (the training site), `reports/` (LaTeX day reports), `tickets/` (the work).

## 11. Schedule

The work is tracked as tickets in `tickets/` at the repo root (`python3 tickets/board.py`). This schedule is the overview.

Each of the 20 working days gets a report (`pdfs/DayN.pdf`) on that day's work, so each week below lists its
days. Days 1-11 are written (T27); T21 writes Days 12-15 and T25 Days 16-20 once their work is built.

### Week 1 (1-5 Dec): foundation and first data
- [ ] Day 1: plan, architecture, data model and tickets
- [ ] Day 2: training site restructure and the LaTeX report template (T01, T02)
- [ ] Day 3: Next.js scaffold, i18n in 3 languages, Vercel, Neon and API keys (T03, T04)
- [ ] Day 4: Zod schemas and validate, `schema.sql`, `seed.ts` (without embeddings), scheme detail page (T05, T06)
- [ ] Day 5: `extract.ts` and the first 30 schemes (education, pensions, agriculture), reviewed (T07, T08)

### Week 2 (8-12 Dec): data and matching
- [ ] Day 6: extract the remaining ~40 schemes (about 70 in total) (T11)
- [ ] Day 7: review them (all `reviewed: true`) (T12)
- [ ] Day 8: eligibility `match` / `rank` / `nextQuestions`, test-first (T09)
- [ ] Day 9: the persona set and `eval:match`; fix the data and filter until the eval passes (T14)
- [ ] Day 10: chunking + Gemini embeddings in `seed.ts`, plus `search_scheme_info` retrieval with a quick relevance check (T13)

### Week 3 (15-19 Dec): agent and chat
- [ ] Day 11: check the Sonnet 5.5 thinking and history rules, then build `lib/llm` (Claude adapter, Gemini adapter, fallback) with tests for the fallback logic (T16)
- [ ] Day 12: tools + agent loop + system prompt (T17)
- [ ] Day 13: `/api/chat` streaming over SSE (T17)
- [ ] Day 14: chat UI with streaming text, scheme cards and the profile sheet (T18)
- [ ] Day 15: document checklist on the detail page and through `check_documents`; "Ask about this scheme" handoff from the detail page to the chat (T19)

### Week 4 (22-26 Dec): quality, deploy, report
- [ ] Day 16: rate limiting, input caps, `chat_logs`, disclaimer (T20)
- [ ] Day 17: `eval:chat` + LLM-graded answer check (T22)
- [ ] Day 18: fix the prompts and data based on the results; language polish (native-speaker read of the Punjabi and Hindi strings) (T22, T23)
- [ ] Day 19: deploy to Vercel (root `project/`), set env vars and spend caps, smoke test on a phone (T24)
- [ ] Day 20: stretch: voice input (T26)
- [ ] Final report and presentation: later, not planned yet

## 12. Risks

| Risk | Mitigation |
|---|---|
| Scheme pages are inconsistent, outdated or PDF-only | Hand review is mandatory; add the PDF text to the source manually when needed; the last-verified date is shown |
| Punjabi output quality | Check with a native speaker in week 4; keep official names untranslated; the persona eval includes Punjabi |
| Paying for APIs from India (card acceptance) | Sort out billing in week 1 before anything depends on it |
| Hand review takes longer than planned | 30 schemes in week 1 is the minimum. Cut the target to about 50 before cutting any review |
| Wrong eligibility claims | Code filter + "appears to qualify" wording + source links + persona eval |

## 13. Assumed (approved 2026-11-28)

- **Database access:** `@neondatabase/serverless` with plain SQL, no ORM. One idempotent `lib/db/schema.sql` run by `npm run db:migrate`. Scripts run with `tsx` and load `.env.local` through `scripts/load-env.ts`.
- **Env vars:** `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`, `IP_HASH_SALT`. `npm run env:check` reports them without printing values.
- **npm scripts (all defined in T03):** `dev build start lint test env:check validate db:migrate seed extract search llm:ping eval:match eval:chat`.
- **i18n:** `messages/{en,pa,hi}.json` with top-level sections `common landing chat scheme profile limits`. A ticket adds keys only inside the sections it owns. Language lives in the `lang` cookie and `ba.lang` in localStorage. Other localStorage keys: `ba.messages`, `ba.profile`, `ba.docs.<slug>`.
- **App name:** "Benefits Assistant" / ਸਰਕਾਰੀ ਯੋਜਨਾ ਸਹਾਇਕ / सरकारी योजना सहायक (working name).
- **Human tickets** (T04, T08, T12, T23) start as `BLOCKED (needs human: …)`, so agents don't take them. The user sets them DONE.
- **Site:** TR-102 day PDFs and the old final report are removed; the certificate stays. Final Report and Presentation say "coming later". A Day 1-20 grid shows `pdfs/DayN.pdf` when it exists, so report tickets never edit `index.html` (T27; it replaced the first Week 1-4 grid).
- **Day reports** (T27; they replaced the first weekly reports): pdflatex, shared `reports/tr103report.sty` (`\reportday{N}`). Same layout and sections as the old Day reports (Objective, Activities Performed, Learnings and Outcomes, Challenges Faced, Next Steps), 2 pages, English, first person, no dates. Each covers its day's work in §11; Next Steps is the next day's work.
- **Git:** each ticket is committed on its own branch and merged into `main` locally. Nothing is pushed until the user says so.
