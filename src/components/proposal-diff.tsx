"use client";

import type { ProposalKind } from "@/lib/db-types";

interface Props {
  current: string;
  proposed: string;
  kind: ProposalKind;
}

/**
 * Tiny word-level diff. For "edit" we show removed/added inline; for
 * "alternate" we just show the alternate alongside the current text.
 */
export function ProposalDiff({ current, proposed, kind }: Props) {
  if (kind === "alternate") {
    return (
      <div className="rounded-lg border border-black/10 dark:border-white/15 p-3 text-sm space-y-2">
        <div>
          <div className="text-xs uppercase tracking-wider text-[var(--muted)] mb-0.5">Current</div>
          <div className="font-mono">{current || "—"}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-[var(--muted)] mb-0.5">Alternate</div>
          <div className="font-mono">{proposed}</div>
        </div>
      </div>
    );
  }

  // Word-level diff for "edit".
  const a = current.split(/\s+/).filter(Boolean);
  const b = proposed.split(/\s+/).filter(Boolean);
  const ops = diff(a, b);

  return (
    <div className="rounded-lg border border-black/10 dark:border-white/15 p-3 text-sm font-mono leading-relaxed">
      {ops.map((op, i) => {
        if (op.type === "eq") return <span key={i} className="mr-1">{op.word}</span>;
        if (op.type === "del") return (
          <span key={i} className="mr-1 line-through text-red-600 dark:text-red-400">{op.word}</span>
        );
        return (
          <span key={i} className="mr-1 bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200 rounded px-0.5">
            {op.word}
          </span>
        );
      })}
    </div>
  );
}

/** LCS-based word diff. Returns a flat list of ops. */
type Op = { type: "eq" | "add" | "del"; word: string };
function diff(a: string[], b: string[]): Op[] {
  const n = a.length, m = b.length;
  // dp[i][j] = LCS length of a[i:] and b[j:]
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops: Op[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { ops.push({ type: "eq", word: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ type: "del", word: a[i] }); i++; }
    else { ops.push({ type: "add", word: b[j] }); j++; }
  }
  while (i < n) { ops.push({ type: "del", word: a[i++] }); }
  while (j < m) { ops.push({ type: "add", word: b[j++] }); }
  return ops;
}
