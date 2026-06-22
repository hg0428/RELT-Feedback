# RELT Feedback — agent notes

## Commands
- `npm run dev` — regenerate source JSON then start Next.js dev server.
- `npm run build` — runs `prebuild` (build-data) then `next build`. Deployed on Vercel.
- `npm run build-data` — parse `data/relt/*.xml` + `data/sources/*` into `src/data/json/` (gitignored).
- `npm test` / `npm run test:watch` — Vitest, parser tests in `src/lib/parse/parse.test.ts`.
- `npm run lint` — ESLint.

## Data flow
- Source of truth: `data/relt/*.xml` (RELT draft) and `data/sources/*` (WLC/LXX/GNT, tab-separated).
- Build-time parser: `scripts/build-data.ts` → `src/lib/parse/{types,sax,relt-xml,sources,resolve}.ts`.
- Output: `src/data/json/index.json` + `src/data/json/books/<slug>.json`. Regenerated every build; never committed.

## XML element reference
- `<book name abbr>` root; `<h>` heading; `<v id="Gen 1:1">` verse.
- `<w m l g>` word token; `<pn trans hebrew m l g>` proper name. `m`=WLC Hebrew idx, `l`=LXX idx, `g`=GNT idx (1-based, comma-separated).
- `<note type covers>` inline note. Types: lexical, variant, crossref, cultural, idiom, literary, theological.
- `<divine>` wraps God's words → token.divine=true (render as red letters).
- `<para />` paragraph break (applies to next verse); `<br />` line break (becomes a break token).

## Conventions
- `Verse.book` holds the abbreviation from the verse id (e.g. "Gen"), matching source-map keys. `Book.name` holds the full name ("Genesis").
- Canonical Greek NT for `g` resolution: `gnt_OpenGNT_grc.txt` (see README §9 open questions).

## Supabase setup
- Env vars: see `.env.example`. When not set, the app degrades to read-only with "Sign in (soon)".
- Schema: `supabase/schema.sql` — run in Supabase SQL editor. Creates tables, enums, RLS policies, triggers (auto-profile on signup, auto-status on review action).
- Server client: `src/lib/supabase-server.ts` (returns null when unconfigured). Browser client: `src/lib/supabase-browser.ts`.
- Session helper: `src/lib/session.ts` — `getSession()` returns `{ user, configured }`.
- Server actions: `src/lib/actions.ts` — `submitProposal`, `submitInterlinearCorrection`, `submitComment`, `submitReviewAction`.
- Proxy (middleware): `src/proxy.ts` — refreshes Supabase session on every request. (Next 16 renamed middleware→proxy.)

## Routes
- `/` — book index (public).
- `/b/[book]` — chapter list (public).
- `/b/[book]/[chapter]` — reader view with note markers + interlinear toggle (public). Open-proposal count badges per verse.
- `/v/[verseId]` — verse detail with proposal form, interlinear table + correction forms, existing proposals list (public read, auth-gated forms).
- `/auth/sign-in` — GitHub/Google OAuth + email magic link.
- `/auth/callback` — OAuth/OTP callback handler.
- `/me` — profile + my proposals/corrections (auth-gated).
- `/proposals` — proposals queue with status/kind/book filters (auth-gated).
- `/proposals/[id]` — proposal thread with diff, comments, review actions (auth-gated; review actions reviewer-only).
