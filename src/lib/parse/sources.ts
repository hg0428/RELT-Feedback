import type { SourceMap } from "./types";

/**
 * Parse a tab-separated source file: `Reference\tsource-text` per line.
 * Lines starting with `#` are comments. The source text is split on
 * whitespace into tokens (1-based indices match the RELT m/l/g attrs).
 */
export function parseSourceFile(content: string): SourceMap {
  const map: SourceMap = {};
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    if (!line || line.startsWith("#")) continue;
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    const ref = line.slice(0, tab).trim();
    const text = line.slice(tab + 1).trim();
    if (!ref) continue;
    // Split on whitespace. Source indices in RELT are 1-based positions
    // into this array. Empty text -> empty array.
    const tokens = text.length ? text.split(/\s+/) : [];
    map[ref] = tokens;
  }
  return map;
}
