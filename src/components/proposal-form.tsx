"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { submitProposal } from "@/lib/actions";
import type { ProposalKind } from "@/lib/db-types";
import type { NoteType } from "@/lib/parse/types";
import { NOTE_TYPE_LABELS } from "@/lib/notes";

interface Props {
  verseId: string;
  tokenIndex: number | null;
  /** Text of the verse (or selected token) for context. */
  currentText: string;
  signedIn: boolean;
  /** When true, render collapsed as a small inline affordance. */
  compact?: boolean;
}

const KIND_LABELS: Record<ProposalKind, string> = {
  edit: "Edit",
  alternate: "Alternate",
  context: "Context",
  note: "Note",
};

const KIND_HELP: Record<ProposalKind, string> = {
  edit: "Replace the existing wording with your proposed text.",
  alternate: "Offer an additional rendering alongside the current one.",
  context: "Add background information relevant to translating this verse.",
  note: "Add a lexical / variant / cross-ref / cultural / idiom / literary / theological note.",
};

export function ProposalForm({ verseId, tokenIndex, currentText, signedIn, compact }: Props) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ProposalKind>("edit");
  const [proposedText, setProposedText] = useState("");
  const [noteType, setNoteType] = useState<NoteType>("lexical");
  const [noteBody, setNoteBody] = useState("");
  const [rationale, setRationale] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <p className="text-xs text-[var(--muted)]">
        <Link href="/auth/sign-in" className="underline">Sign in</Link> to propose edits.
      </p>
    );
  }

  if (!open && compact) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] underline"
      >
        + Propose
      </button>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(false);
    startTransition(async () => {
      const res = await submitProposal({
        verseId,
        tokenIndex,
        kind,
        proposedText,
        noteType,
        noteBody,
        rationale,
      });
      if (!res.ok) setError(res.error);
      else {
        setOk(true);
        setOpen(false);
        setProposedText("");
        setNoteBody("");
        setRationale("");
      }
    });
  };

  return (
    <div className="rounded-lg border border-black/10 dark:border-white/15 p-3 space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="font-medium">
          Propose · <span className="font-mono text-[var(--muted)]">{verseId}</span>
          {tokenIndex !== null ? ` · token ${tokenIndex}` : ""}
        </span>
        {compact ? (
          <button type="button" onClick={() => setOpen(false)} className="text-xs text-[var(--muted)]">
            cancel
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(KIND_LABELS) as ProposalKind[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={`px-2.5 py-1 rounded-full text-xs border ${
              kind === k
                ? "bg-[var(--foreground)] text-[var(--background)] border-transparent"
                : "border-black/15 dark:border-white/20 text-[var(--muted)]"
            }`}
          >
            {KIND_LABELS[k]}
          </button>
        ))}
      </div>
      <p className="text-xs text-[var(--muted)]">{KIND_HELP[kind]}</p>

      <form onSubmit={submit} className="space-y-3">
        <p className="text-xs text-[var(--muted)]">
          Current: <span className="font-mono">{currentText.slice(0, 120)}{currentText.length > 120 ? "…" : ""}</span>
        </p>

        {(kind === "edit" || kind === "alternate") && (
          <label className="block">
            <span className="block mb-1 text-xs text-[var(--muted)]">Proposed text</span>
            <textarea
              required
              value={proposedText}
              onChange={(e) => setProposedText(e.target.value)}
              rows={2}
              className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1 outline-none focus:border-[var(--foreground)]"
            />
          </label>
        )}

        {kind === "note" && (
          <label className="block">
            <span className="block mb-1 text-xs text-[var(--muted)]">Note type</span>
            <select
              value={noteType}
              onChange={(e) => setNoteType(e.target.value as NoteType)}
              className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1"
            >
              {(Object.keys(NOTE_TYPE_LABELS) as NoteType[]).map((t) => (
                <option key={t} value={t}>{NOTE_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </label>
        )}

        {(kind === "context" || kind === "note") && (
          <label className="block">
            <span className="block mb-1 text-xs text-[var(--muted)]">
              {kind === "note" ? "Note body" : "Context"}
            </span>
            <textarea
              required
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              rows={4}
              className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1 outline-none focus:border-[var(--foreground)]"
            />
          </label>
        )}

        <label className="block">
          <span className="block mb-1 text-xs text-[var(--muted)]">Rationale (optional)</span>
          <input
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1"
          />
        </label>

        {error ? <p className="text-xs text-red-600 dark:text-red-400">{error}</p> : null}
        {ok ? <p className="text-xs text-green-600 dark:text-green-400">Proposal submitted.</p> : null}

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[var(--foreground)] text-[var(--background)] px-3 py-1.5 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Submitting…" : "Submit proposal"}
        </button>
      </form>
    </div>
  );
}
