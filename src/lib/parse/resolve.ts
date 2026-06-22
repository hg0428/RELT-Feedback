import type { Book, SourceField, SourceMap, Token, Verse } from "./types";

/**
 * Resolve m/l/g indices on each token to actual source words from the
 * provided source maps. Mutates tokens in place (sets `src`).
 *
 * - `m` -> WLC Hebrew (sourceMapM)
 * - `l` -> LXX Greek (sourceMapL)
 * - `g` -> Greek NT (sourceMapG)
 *
 * Indices are 1-based. Missing references or out-of-range indices are
 * silently skipped (the resolver is best-effort; corrections are filed
 * via the app's interlinear-correction flow).
 */
export function resolveSources(
  book: Book,
  sourceMapM?: SourceMap,
  sourceMapL?: SourceMap,
  sourceMapG?: SourceMap,
): void {
  for (const verse of book.verses) {
    for (const token of verse.tokens) {
      token.src = {
        m: resolveField(token, "m", verse.id, sourceMapM),
        l: resolveField(token, "l", verse.id, sourceMapL),
        g: resolveField(token, "g", verse.id, sourceMapG),
      };
      // Drop empty src entries to keep JSON small.
      const src = token.src;
      if (!src.m) delete src.m;
      if (!src.l) delete src.l;
      if (!src.g) delete src.g;
      if (!src.m && !src.l && !src.g) delete token.src;
    }
  }
}

function resolveField(
  token: Token,
  field: SourceField,
  verseId: string,
  map?: SourceMap,
): string[] | undefined {
  const indices = token[field];
  if (!indices || !map) return undefined;
  const verseTokens = map[verseId];
  if (!verseTokens) return undefined;
  const out: string[] = [];
  for (const idx of indices) {
    const word = verseTokens[idx - 1];
    if (word !== undefined) out.push(word);
  }
  return out.length ? out : undefined;
}

/** Convenience: resolve a single verse (used in tests). */
export function resolveVerseSources(
  verse: Verse,
  sourceMapM?: SourceMap,
  sourceMapL?: SourceMap,
  sourceMapG?: SourceMap,
): void {
  const fakeBook: Book = { name: "", abbr: "", chapters: 0, verses: [verse] };
  resolveSources(fakeBook, sourceMapM, sourceMapL, sourceMapG);
}
