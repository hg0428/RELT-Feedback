import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase-server";
import { NOTE_TYPE_LABELS } from "@/lib/notes";
import { ProposalsFilters } from "@/components/proposals-filters";
import type { Proposal, ProposalKind, ProposalStatus } from "@/lib/db-types";

export const metadata = { title: "Proposals · RELT Feedback" };

type Row = Proposal & { author?: { display_name?: string | null } | null };

const STATUS_COLORS: Record<ProposalStatus, string> = {
  open: "text-[var(--accent)]",
  accepted: "text-green-600 dark:text-green-400",
  rejected: "text-[var(--muted)]",
  merged: "text-blue-600 dark:text-blue-400",
};

export default async function ProposalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session.user) redirect("/auth/sign-in");

  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : undefined;
  const kind = typeof sp.kind === "string" ? sp.kind : undefined;
  const book = typeof sp.book === "string" ? sp.book : undefined;

  const supabase = await createClient();
  let rows: Row[] = [];
  if (supabase) {
    let q = supabase
      .from("proposals")
      .select("*, author:profiles!proposals_created_by_fkey(display_name)")
      .order("created_at", { ascending: false })
      .limit(200);
    if (status && ["open", "accepted", "rejected", "merged"].includes(status)) {
      q = q.eq("status", status as ProposalStatus);
    }
    if (kind && ["edit", "alternate", "context", "note"].includes(kind)) {
      q = q.eq("kind", kind as ProposalKind);
    }
    if (book) {
      // verse_id starts with "<ABBR> " — case-insensitive prefix match.
      q = q.ilike("verse_id", `${book}%`);
    }
    const { data } = await q;
    if (data) rows = data as Row[];
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Proposals</h1>
        <p className="text-sm text-[var(--muted)]">
          {rows.length} shown · filter by status, kind, or book abbreviation.
        </p>
      </header>

      <ProposalsFilters
        current={{ status, kind, book }}
        reviewer={session.user.role !== "contributor"}
      />

      {rows.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No proposals match these filters.</p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10 border border-black/10 dark:border-white/10 rounded-lg">
          {rows.map((p) => (
            <li key={p.id} className="px-3 py-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <Link href={`/proposals/${p.id}`} className="font-medium hover:underline">
                  <span className="font-mono text-[var(--muted)]">{p.verse_id}</span>{" "}
                  {p.kind}
                  {p.token_index !== null ? ` · t${p.token_index}` : ""}
                </Link>
                <span className={`text-xs font-medium ${STATUS_COLORS[p.status]}`}>
                  {p.status}
                </span>
              </div>
              <div className="text-xs text-[var(--muted)] mt-1">
                {p.author?.display_name ?? "unknown"} ·{" "}
                {new Date(p.created_at).toLocaleString()}
              </div>
              {p.proposed_text ? (
                <div className="mt-1 font-mono text-xs">
                  → {p.proposed_text.slice(0, 160)}{p.proposed_text.length > 160 ? "…" : ""}
                </div>
              ) : null}
              {p.note_body ? (
                <div className="mt-1 text-xs">
                  {p.note_type ? (
                    <span className="text-[var(--muted)]">{NOTE_TYPE_LABELS[p.note_type]}: </span>
                  ) : null}
                  {p.note_body.slice(0, 160)}{p.note_body.length > 160 ? "…" : ""}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
