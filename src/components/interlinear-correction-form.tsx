"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { submitInterlinearCorrection } from "@/lib/actions";

interface Props {
  verseId: string;
  tokenIndex: number;
  field: "m" | "l" | "g";
  currentValue: string;
  signedIn: boolean;
}

export function InterlinearCorrectionForm({ verseId, tokenIndex, field, currentValue, signedIn }: Props) {
  const [open, setOpen] = useState(false);
  const [proposed, setProposed] = useState("");
  const [rationale, setRationale] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <span className="text-[0.65em] text-[var(--muted)]">
        <Link href="/auth/sign-in" className="underline">Sign in</Link> to correct
      </span>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-[0.65em] text-[var(--muted)] hover:text-[var(--foreground)] underline"
      >
        correct
      </button>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(false);
    startTransition(async () => {
      const res = await submitInterlinearCorrection({
        verseId, tokenIndex, field, currentValue, proposedValue: proposed, rationale,
      });
      if (!res.ok) setError(res.error);
      else {
        setOk(true);
        setOpen(false);
        setProposed("");
        setRationale("");
      }
    });
  };

  return (
    <form onSubmit={submit} className="text-xs space-y-1 mt-1 p-2 rounded border border-black/10 dark:border-white/15">
      <p className="text-[var(--muted)]">
        Correct <strong>{field}</strong> for token {tokenIndex}:
      </p>
      <p className="text-[var(--muted)]">Current: <code>{currentValue}</code></p>
      <input
        required
        value={proposed}
        onChange={(e) => setProposed(e.target.value)}
        placeholder="e.g. 1,2,3"
        className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-1.5 py-0.5"
      />
      <input
        value={rationale}
        onChange={(e) => setRationale(e.target.value)}
        placeholder="rationale (optional)"
        className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-1.5 py-0.5"
      />
      {error ? <p className="text-red-600 dark:text-red-400">{error}</p> : null}
      {ok ? <p className="text-green-600 dark:text-green-400">Submitted.</p> : null}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="rounded bg-[var(--foreground)] text-[var(--background)] px-2 py-0.5 disabled:opacity-50">
          {pending ? "…" : "Submit"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-[var(--muted)]">
          cancel
        </button>
      </div>
    </form>
  );
}
