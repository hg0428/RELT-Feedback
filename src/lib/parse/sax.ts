// Minimal SAX-style XML parser tailored to the RELT draft format.
// Handles: open tags w/ attributes, close tags, self-closing tags,
// text content, and the five predefined XML entities. No CDATA, no
// namespaces, no DOCTYPE — none of which appear in the source data.

export type SaxEvent =
  | { type: "open"; name: string; attrs: Record<string, string>; selfClosing: boolean }
  | { type: "close"; name: string }
  | { type: "text"; text: string };

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeEntities(s: string): string {
  if (!s.includes("&")) return s;
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, body) => {
    if (body[0] === "#") {
      const isHex = body[1] === "x" || body[1] === "X";
      const code = isHex ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isNaN(code) ? m : String.fromCodePoint(code);
    }
    return ENTITIES[body] ?? m;
  });
}

function parseAttrs(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrStr)) !== null) {
    attrs[m[1]] = decodeEntities(m[2]);
  }
  return attrs;
}

/**
 * Emit SAX events for the given XML string. Tags are matched with a
 * forgiving regex; the input is well-formed in practice so we keep it
 * simple and fast rather than pulling in a dependency.
 */
export function parseXml(xml: string, emit: (e: SaxEvent) => void): void {
  let i = 0;
  const n = xml.length;

  // Skip the XML declaration <?xml ...?> and any leading whitespace/comments.
  const tokenRe = /<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[\s\S]*?>|<\/?([a-zA-Z][\w:.-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let match: RegExpExecArray | null;
  let last = 0;

  while ((match = tokenRe.exec(xml)) !== null) {
    if (match.index > last) {
      const text = xml.slice(last, match.index);
      if (text.trim().length > 0 || text.length > 0) {
        emit({ type: "text", text: decodeEntities(text) });
      }
    }
    const whole = match[0];
    // Skip declarations/comments/doctype (no capture group 1).
    if (match[1] === undefined) {
      last = tokenRe.lastIndex;
      continue;
    }
    const name = match[1];
    const rest = match[2] ?? "";
    const isClose = whole[1] === "/";
    if (isClose) {
      emit({ type: "close", name });
    } else {
      const selfClosing = rest.endsWith("/");
      const attrStr = selfClosing ? rest.slice(0, -1) : rest;
      const attrs = parseAttrs(attrStr);
      emit({ type: "open", name, attrs, selfClosing });
      if (selfClosing) emit({ type: "close", name });
    }
    last = tokenRe.lastIndex;
  }

  if (last < n) {
    const text = xml.slice(last);
    if (text.length > 0) emit({ type: "text", text: decodeEntities(text) });
  }
  void i;
  void n;
}
