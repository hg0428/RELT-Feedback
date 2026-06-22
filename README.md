# RELT Feedback

A web app for translators and reviewers to read the **Relatable Evidentiary Literal Translation (RELT)** draft, view the underlying source interlinear (Hebrew WLC / Greek LXX / Greek NT), and propose edits, alternates, additional context, or new notes for translator review.

> Status: planning. This README is the working spec — implementation tracks the phases below.

---

## 1. Goals

- Let signed-in users **read** the RELT draft with inline note markers (tap/hover to reveal).
- Let signed-in users **view and correct the interlinear** — the Hebrew/Greek source words aligned to each RELT token via `m` (Masoretic/WLC), `l` (LXX), and `g` (Greek NT) indices.
- Let users **propose** four kinds of contributions on any verse or token:
  1. **Edit** — a replacement for existing RELT wording.
  2. **Alternate** — an additional rendering offered alongside the current one.
  3. **Context** — background information relevant to translating the verse (cultural, historical, literary).
  4. **Note** — a new lexical / idiomatic / variant / crossref / theological / cultural note to attach.
- Let **reviewers** triage proposals: comment, accept, or reject. Accepted proposals are surfaced (and eventually merged into the XML draft).
- Deploy on **Vercel**; auth and data live in **Supabase**.

---

## 2. Data overview

### 2.1 RELT XML (`data/relt/*.xml`)

One file per book. Structure observed across the draft:

| Element | Meaning |
| --- | --- |
| `<book name="..." abbr="...">` | Book root. |
| `<h>...</h>` | Section heading. |
| `<v id="Gen 1:1">...</v>` | A verse; `id` is the canonical reference. |
| `<w m="1" l="1,2">In the beginning</w>` | A RELT word/phrase. `m` = WLC Hebrew word index(es); `l` = LXX Greek word index(es); `g` = Greek NT word index(es). Indices are comma-separated and may be shared across multiple `<w>` (one-to-many alignment). |
| `<pn trans="Iēsous" hebrew="Yeshua" g="3">Jesus</pn>` | Proper name with transliteration, Hebrew form, and source index. |
| `<note type="...">...</note>` | Inline note. Types in use: `lexical`, `variant`, `crossref`, `cultural`, `idiom`, `literary`, `theological`. Optional `covers="g=13"` attribute scopes a note to specific source indices. |
| `<divine>...</divine>` | Wraps words spoken by God (formatting cue). |
| `<para />` | Paragraph break. |
| `<br>` | Line break. |

### 2.2 Source texts (`data/sources/*`)

Tab-separated: `Reference<TAB>source-text`. Files:

- `wlc_WLC_he.txt` — Hebrew Masoretic (used by `m`).
- `lxx_LXX_grc.txt` — Septuagint (used by `l`).
- `gnt_OpenGNT_grc.txt`, `sblgnt_SBLGNT_grc.txt`, `n1904_Nestle1904_grc.txt` — Greek NT (used by `g`).
- Papyri / codex witnesses (`p45`, `p46`, `p66`, `p75`, `sinaiticus`, `bezae`) — variant support, not aligned per-word by default.

Source words are whitespace-separated; the `m`/`l`/`g` indices on a `<w>` are 1-based positions into that verse's source token list.

---

## 3. Architecture

```
Next.js (App Router, TypeScript)  ── deployed to Vercel
   │
   ├── /app            routes (reader, interlinear, proposals, auth)
   ├── /lib/parse      XML + source-text parsers (build-time)
   ├── /data/json      generated JSON (gitignored, built on deploy)
   └── Supabase        auth + Postgres (proposals, users, reviews, comments)
```

**Stack choices:**

- **Framework:** Next.js (App Router, TypeScript, Tailwind).
- **Auth + DB:** Supabase (Auth with GitHub/Google/email magic link; Postgres with RLS).
- **Source data:** Parsed **automatically at build time** into static JSON (see §4). No source text in the DB — only user-generated content (proposals, comments, reviews, profiles).
- **Deployment:** Vercel (Next.js) + Supabase project.

---

## 4. Build-time parsing

A Node script (`scripts/build-data.ts`) runs as part of `prebuild` / Vercel build command:

1. Parse each `data/relt/*.xml` into a JSON document per book with the shape:
   ```ts
   type Verse = {
     id: string;                 // "Gen 1:1"
     book: string;               // abbreviation from verse id ("Gen") — matches source-map keys
     chapter: number;
     verse: number;
     headingBefore?: string;     // nearest preceding <h>
     paraBefore?: boolean;       // <para /> immediately before
     tokens: Token[];            // ordered
     notes: Note[];              // inline notes, with anchor token index
   };
   type Token = {
     i: number;                  // token index in verse
     kind: "w" | "pn";
     text: string;
     m?: number[];               // WLC indices
     l?: number[];               // LXX indices
     g?: number[];               // GNT indices
     trans?: string;             // pn only
     hebrew?: string;            // pn only
     divine?: boolean;           // wrapped in <divine>
   };
   type Note = {
     i: number;                  // note index in verse
     type: "lexical" | "variant" | "crossref" | "cultural" | "idiom" | "literary" | "theological";
     body: string;
     covers?: string;            // e.g. "g=13"
     anchorToken: number;        // token index this note follows
   };
   ```
2. Parse each source file into a map `reference -> string[]` (whitespace-split tokens), then resolve each token's `m`/`l`/`g` indices into actual source words and store them on the token (so the client never re-parses sources).
3. Emit:
   - `src/data/json/books/<book>.json` — full book (slugified, e.g. `genesis.json`).
   - `src/data/json/index.json` — book list + chapter/verse counts (for navigation).
4. Source JSON is **regenerated on every build** (`npm run build-data`, wired into `prebuild` and `npm run dev`); the `data/relt` and `data/sources` directories remain the source of truth. `src/data/json/` is gitignored.

---

## 5. Database schema (Supabase Postgres)

```sql
profiles (
  id uuid primary key references auth.users,
  display_name text,
  role text not null default 'contributor'  -- contributor | reviewer | admin
);

-- A proposal targets either a whole verse or a specific token.
proposals (
  id uuid primary key default gen_random_uuid(),
  verse_id text not null,            -- "Gen 1:1"
  token_index int,                   -- null = verse-level
  kind text not null,                -- edit | alternate | context | note
  proposed_text text,                -- for edit/alternate
  note_type text,                    -- for kind=note
  note_body text,                    -- for kind=note or context
  rationale text,                    -- why the proposer suggests this
  status text not null default 'open', -- open | accepted | rejected | merged
  created_by uuid references profiles,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Interlinear corrections: a user thinks an m/l/g alignment is wrong.
interlinear_corrections (
  id uuid primary key default gen_random_uuid(),
  verse_id text not null,
  token_index int not null,
  field text not null,               -- m | l | g
  current_value text not null,       -- what's in the draft
  proposed_value text not null,      -- corrected indices
  rationale text,
  status text not null default 'open',
  created_by uuid references profiles,
  created_at timestamptz default now()
);

comments (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid references proposals on delete cascade,
  body text not null,
  created_by uuid references profiles,
  created_at timestamptz default now()
);

review_actions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid references proposals on delete cascade,
  action text not null,              -- accepted | rejected | merged
  note text,
  performed_by uuid references profiles,
  created_at timestamptz default now()
);
```

**Row Level Security:**

- `profiles`: read all; update own row; `role` changes restricted to `admin`.
- `proposals` / `interlinear_corrections` / `comments`: read all (signed-in); insert own; update/delete own; status changes only via `reviewer`/`admin` (enforced by RLS + a trigger that checks `review_actions` writes too).
- `review_actions`: insert only by `reviewer`/`admin`; read all.

---

## 6. App routes (MVP — full workflow)

| Route | Purpose |
| --- | --- |
| `/` | Landing / book index. |
| `/b/[book]` | Chapter list for a book. |
| `/b/[book]/[chapter]` | **Reader view**: RELT text with inline note markers, verse anchors, "propose" affordances per verse/token. |
| `/b/[book]/[chapter]?interlinear=1` | **Interlinear view**: each RELT token with its aligned Hebrew/Greek source words; "correct alignment" affordance. |
| `/v/[verseId]` | Verse detail: text + all proposals/corrections/comments for that verse, with diffs. |
| `/proposals` | Global proposals queue (filter by status, kind, book, reviewer). |
| `/proposals/[id]` | Single proposal thread: diff, comments, review actions (accept/reject/merge for reviewers). |
| `/me` | User profile + my proposals. |
| `/admin` | (admin) manage roles. |

### 6.1 Reader view details

- Tokens render inline; notes render as a small superscript marker (e.g. `•`) immediately after their anchor token. Hover (desktop) or tap (mobile) opens a popover with the note body and type badge.
- Each verse has a verse-number badge and a kebab menu: *Propose edit / Propose alternate / Add context / Add note / View interlinear / Open verse page*.
- Each token is hover/tap selectable to scope a proposal to that token.
- Existing open proposals on a verse are indicated by a small badge so reviewers can find them.

### 6.2 Interlinear view details

- For each `<w>`/`<pn>` token, show: RELT text, transliteration/Hebrew (for `pn`), and the resolved source words from WLC (`m`), LXX (`l`), GNT (`g`) with their indices.
- A "correct alignment" action opens a form to propose new `m`/`l`/`g` indices (writes to `interlinear_corrections`).
- Reviewers can accept corrections; accepted corrections are tracked for the next XML draft merge.

### 6.3 Proposal thread

- For `edit`/`alternate`: show a side-by-side or inline diff between current token/verse text and `proposed_text`.
- For `context`/`note`: show the proposed body and (for notes) the type.
- Comments thread at the bottom.
- Reviewer actions: **Accept**, **Reject**, **Merge** (merge = accepted and folded into the next XML draft — out of scope for v1 UI, just marks status).

---

## 7. Auth

- Supabase Auth with GitHub OAuth (primary) + Google + email magic link.
- On first sign-in, a trigger creates a `profiles` row with `role='contributor'`.
- Admins promote users to `reviewer` via `/admin`.
- All app pages require auth except `/` and `/b/[book]/[chapter]` (read-only public preview of the draft).

---

## 8. Phased plan

### Phase 0 — Repo & tooling
- `package.json`, Next.js + TypeScript + Tailwind init.
- `scripts/build-data.ts` parser + tests against the 5 existing books.
- Generated `/data/json` gitignored; build script wired into `prebuild`.
- ESLint/Prettier, Vitest for parser tests.

### Phase 1 — Read views (no auth)
- Book/chapter navigation from `index.json`.
- Reader view rendering tokens, headings, `<para>`, `<divine>`, with inline note markers + popovers.
- Interlinear view rendering resolved source words per token.

### Phase 2 — Auth + profiles
- Supabase client + server utilities.
- Sign-in page (GitHub + Google + magic link).
- `profiles` table + trigger; middleware to gate authenticated routes.
- `/me` page.

### Phase 3 — Proposing
- Verse/token proposal forms for all four kinds.
- `proposals` + `interlinear_corrections` tables + RLS.
- Verse badges showing open proposal counts.
- `/v/[verseId]` page listing all proposals for a verse.

### Phase 4 — Review workflow
- `/proposals` queue with filters.
- `/proposals/[id]` thread with diff, comments, review actions.
- `comments` + `review_actions` tables + RLS.
- Reviewer role gating.

### Phase 5 — Polish & deploy
- Vercel project + Supabase project + env vars.
- Build command runs `scripts/build-data.ts` then `next build`.
- Mobile responsiveness pass on note popovers and interlinear.
- Loading/empty states, error boundaries.

## Deployment

### Prerequisites
1. A Supabase project (https://supabase.com).
2. The schema applied: run `supabase/schema.sql` in the Supabase SQL editor or via `psql`.
3. Auth redirect URLs configured in Supabase: add your local + production callback URLs (e.g. `http://localhost:3000/auth/callback` and `https://your-app.vercel.app/auth/callback`).

### Vercel
1. Import the GitHub repo at https://vercel.com/new.
2. Vercel auto-detects Next.js — no build config needed (see `vercel.json`).
3. Add environment variables in Project Settings → Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` — your project URL (`https://<ref>.supabase.co`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — the publishable key (`sb_publishable_...`)
   - `SUPABASE_SERVICE_ROLE_KEY` — the secret key (`sb_secret_...`, server-only)
4. Deploy. The `prebuild` hook runs `npm run build-data` to parse the XML + sources into JSON before `next build`.

### Local development
```bash
cp .env.example .env.local   # fill in your Supabase values
npm install
npm run dev                  # runs build-data then next dev
```

### Phase 6 (post-MVP) — Draft merge tooling
- Script to apply accepted proposals/corrections back into `data/relt/*.xml` for the next draft release.
- Proposal versioning / superseding.
- Search across notes and proposals.

---

## 9. Open questions

- Which Greek NT source is canonical for `g` — `gnt`, `sblgnt`, or `n1904`? (Affects which file the parser resolves `g` against. Default proposal: `gnt_OpenGNT_grc.txt` unless told otherwise.)
- Should public (logged-out) readers see proposals, or only the draft text? (Default: draft text only.)
- Magic-link email or OAuth-only for v1? (Default: both, OAuth primary.)
