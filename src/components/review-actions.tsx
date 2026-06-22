"use client";

import { useState, useTransition } from "react";
import { submitReviewAction } from "@/lib/actions";
import type { ProposalStatus } from "@/lib/db-types";

interface Props {
  proposalId: string;
  currentStatus: ProposalStatus;
}

export function ReviewActions({ proposalId, currentStatus }: Props) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const act = (action: "accepted" | "rejected" | "merged") => {
    setError(null);
    startTransition(async () => {
      const res = await submitReviewAction({ proposalId, action, note });
      if (!res.ok) setError(res.error);
      else setNote("");
    });
  };

  return (
    <section className="space-y-2 rounded-lg border border-black/10 dark:border-white/15 p-3">
      <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
        Review
      </h2>
      <p className="text-xs text-[var(--muted)]">Current status: {currentStatus}</p>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note"
        className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1 text-sm"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => act("accepted")}
          className="rounded bg-green-600 text-white px-3 py-1 text-sm disabled:opacity-50"
        >
          Accept
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => act("rejected")}
          className="rounded border border-black/15 dark:border-white/20 px-3 py-1 text-sm disabled:opacity-50"
        >
          Reject
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => act("merged")}
          className="rounded bg-blue-600 text-white px-3 py-1 text-sm disabled:opacity-50"
        >
          Merge
        </button>
      </div>
      {error ? <p className="text-xs text-red-600 dark:text-red-400">{error}</p> : null}
    </section>
  );
}
