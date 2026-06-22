"use client";

import { useState, useTransition } from "react";
import { submitComment } from "@/lib/actions";

interface Props {
  proposalId: string;
}

export function CommentForm({ proposalId }: Props) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(false);
    startTransition(async () => {
      const res = await submitComment({ proposalId, body });
      if (!res.ok) setError(res.error);
      else {
        setOk(true);
        setBody("");
      }
    });
  };

  return (
    <form onSubmit={submit} className="space-y-2 mt-3">
      <textarea
        required
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={2}
        placeholder="Add a comment…"
        className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1 text-sm outline-none focus:border-[var(--foreground)]"
      />
      {error ? <p className="text-xs text-red-600 dark:text-red-400">{error}</p> : null}
      {ok ? <p className="text-xs text-green-600 dark:text-green-400">Comment added.</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded border border-black/15 dark:border-white/20 px-3 py-1 text-sm disabled:opacity-50"
      >
        {pending ? "…" : "Comment"}
      </button>
    </form>
  );
}
