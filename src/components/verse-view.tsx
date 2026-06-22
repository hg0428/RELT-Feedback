import type { Token, Verse } from "@/lib/parse/types";
import { NoteMarker } from "./note-marker";

interface Props {
  verse: Verse;
  /** When true, render each token with its source words beneath it. */
  interlinear?: boolean;
}

/** Render a single token's text, applying divine red-letter styling. */
function TokenText({ token }: { token: Token }) {
  if (token.break) return <br />;
  return (
    <span className={token.divine ? "divine" : undefined}>{token.text}</span>
  );
}

/** Inline token with optional interlinear source words. */
function TokenCell({ token, interlinear }: { token: Token; interlinear?: boolean }) {
  if (token.break) {
    return <br />;
  }
  if (!interlinear) {
    return <TokenText token={token} />;
  }

  const src = token.src;
  const hasSrc = src && (src.m?.length || src.l?.length || src.g?.length);
  return (
    <span className="inline-flex flex-col items-start align-top mr-2 mb-3 max-w-full">
      <TokenText token={token} />
      {hasSrc ? (
        <span className="src-word text-[var(--muted)] leading-tight text-xs sm:text-sm break-words">
          {src.m && src.m.length > 0 && (
            <span className="block" lang="hbo" dir="rtl">
              {src.m.join(" ")}
            </span>
          )}
          {src.l && src.l.length > 0 && (
            <span className="block" lang="grc">
              LXX: {src.l.join(" ")}
            </span>
          )}
          {src.g && src.g.length > 0 && (
            <span className="block" lang="grc">
              GNT: {src.g.join(" ")}
            </span>
          )}
        </span>
      ) : null}
      {token.trans ? (
        <span className="text-[0.65em] italic text-[var(--muted)] break-words">
          {token.trans}
          {token.hebrew ? ` · ${token.hebrew}` : ""}
        </span>
      ) : null}
    </span>
  );
}

export function VerseView({ verse, interlinear }: Props) {
  // Build a map from anchorToken -> notes that follow that token, in order.
  const notesByAnchor = new Map<number, number[]>();
  verse.notes.forEach((n, idx) => {
    const arr = notesByAnchor.get(n.anchorToken) ?? [];
    arr.push(idx);
    notesByAnchor.set(n.anchorToken, arr);
  });

  return (
    <span className="align-baseline">
      {verse.tokens.map((token) => (
        <span key={token.i} className="inline">
          <TokenCell token={token} interlinear={interlinear} />{" "}
          {notesByAnchor.get(token.i)?.map((noteIdx, k) => (
            <NoteMarker key={noteIdx} note={verse.notes[noteIdx]} number={noteIdx + 1} />
          ))}
        </span>
      ))}
    </span>
  );
}
