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
