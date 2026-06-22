import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase-server";
import { loadBook } from "@/lib/data";
import { NOTE_TYPE_LABELS } from "@/lib/notes";
import { CommentForm } from "@/components/comment-form";
import { ReviewActions } from "@/components/review-actions";
import { ProposalDiff } from "@/components/proposal-diff";
import type { Proposal, Comment, ReviewAction } from "@/lib/db-types";

type ProposalRow = Proposal & {
  author?: { display_name?: string | null } | null;
};
type CommentRow = Comment & {
  author?: { display_name?: string | null } | null;
};
type ReviewRow = ReviewAction & {
  performer?: { display_name?: string | null } | null;
};

export default async function ProposalThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session.user) redirect("/auth/sign-in");

  const supabase = await createClient();
  if (!supabase) {
    return (
      <div className="text-sm text-[var(--muted)]">
        Database is not configured yet.
      </div>
    );
  }

  const { data: raw } = await supabase
    .from("proposals")
    .select("*, author:profiles!proposals_created_by_fkey(display_name)")
    .eq("id", id)
    .maybeSingle();
  if (!raw) notFound();
  const proposal = raw as ProposalRow;

  const [verseId] = [proposal.verse_id];
  const abbr = verseId.split(" ")[0];
  const book = await loadBook(abbr).catch(() => null);
  const vmatch = verseId.match(/^(\S+)\s+(\d+):(\d+)$/);
  const verse = book?.verses.find(
    (v) => v.chapter === Number(vmatch?.[2]) && v.verse === Number(vmatch?.[3]),
  );

  // current text — verse-level or token-level
  let currentText = "";
  if (verse) {
    if (proposal.token_index !== null) {
      const t = verse.tokens.find((tk) => tk.i === proposal.token_index);
      currentText = t?.text ?? "";
    } else {
      currentText = verse.tokens
        .filter((t) => !t.break)
        .map((t) => t.text)
        .join(" ")
        .trim();
    }
  }

  // comments + review actions
  const [c, r] = await Promise.all([
    supabase
      .from("comments")
      .select("*, author:profiles!comments_created_by_fkey(display_name)")
      .eq("proposal_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("review_actions")
      .select("*, performer:profiles!review_actions_performed_by_fkey(display_name)")
      .eq("proposal_id", id)
      .order("created_at", { ascending: true }),
  ]);
  const comments = (c.data ?? []) as CommentRow[];
  const reviews = (r.data ?? []) as ReviewRow[];

  const slug = book?.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const chapter = vmatch?.[2];

  return (
    <div className="space-y-6">
      <nav className="text-sm text-[var(--muted)] flex items-center gap-2 flex-wrap">
        <Link href="/proposals" className="hover:text-[var(--foreground)]">Proposals</Link>
        <span aria-hidden>/</span>
        {slug && chapter ? (
          <>
            <Link href={`/b/${slug}/${chapter}`} className="hover:text-[var(--foreground)]">
              {verseId}
            </Link>
            <span aria-hidden>/</span>
          </>
        ) : (
          <span className="font-mono">{verseId}</span>
        )}
        <span className="text-[var(--foreground)]">{proposal.kind}</span>
      </nav>

      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {proposal.kind} proposal · <span className="font-mono">{verseId}</span>
          {proposal.token_index !== null ? ` · token ${proposal.token_index}` : ""}
        </h1>
        <p className="text-sm text-[var(--muted)]">
          by {proposal.author?.display_name ?? "unknown"} ·{" "}
          {new Date(proposal.created_at).toLocaleString()} · status:{" "}
          <span className="font-medium text-[var(--foreground)]">{proposal.status}</span>
        </p>
      </header>

      {/* Diff / proposed content */}
      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
          {proposal.kind === "edit" || proposal.kind === "alternate" ? "Diff" : "Content"}
        </h2>
        {proposal.proposed_text !== null ? (
          <ProposalDiff current={currentText} proposed={proposal.proposed_text} kind={proposal.kind} />
        ) : proposal.note_body ? (
          <div className="rounded-lg border border-black/10 dark:border-white/15 p-3 text-sm">
            {proposal.note_type ? (
              <div className="text-xs uppercase tracking-wider text-[var(--muted)] mb-1">
                {NOTE_TYPE_LABELS[proposal.note_type]}
              </div>
            ) : null}
            <div className="whitespace-pre-wrap">{proposal.note_body}</div>
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">No content.</p>
        )}
        {proposal.rationale ? (
          <p className="text-sm text-[var(--muted)]">
            <span className="font-medium">Rationale:</span> {proposal.rationale}
          </p>
        ) : null}
      </section>

      {/* Review actions */}
      {session.user.role !== "contributor" ? (
        <ReviewActions proposalId={proposal.id} currentStatus={proposal.status} />
      ) : null}

      {/* Review history */}
      {reviews.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
            Review history
          </h2>
          <ul className="text-sm space-y-1">
            {reviews.map((rv) => (
              <li key={rv.id}>
                <span className="font-medium">{rv.action}</span>{" "}
                <span className="text-[var(--muted)]">
                  by {rv.performer?.display_name ?? "unknown"} ·{" "}
                  {new Date(rv.created_at).toLocaleString()}
                </span>
                {rv.note ? <div className="text-[var(--muted)]">{rv.note}</div> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Comments */}
      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
          Comments ({comments.length})
        </h2>
        {comments.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No comments yet.</p>
        ) : (
          <ul className="space-y-2">
            {comments.map((cm) => (
              <li key={cm.id} className="rounded border border-black/10 dark:border-white/10 p-2 text-sm">
                <div className="text-xs text-[var(--muted)] mb-0.5">
                  {cm.author?.display_name ?? "unknown"} ·{" "}
                  {new Date(cm.created_at).toLocaleString()}
                </div>
                <div className="whitespace-pre-wrap">{cm.body}</div>
              </li>
            ))}
          </ul>
        )}
        <CommentForm proposalId={proposal.id} />
      </section>
    </div>
  );
}
