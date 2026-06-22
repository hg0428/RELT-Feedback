import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase-server";
import { SignOutButton } from "@/components/sign-out-button";
import type { Proposal, InterlinearCorrection } from "@/lib/db-types";

export const metadata = { title: "Profile · RELT Feedback" };

export default async function MePage() {
  const session = await getSession();
  if (!session.user) redirect("/auth/sign-in");

  const supabase = await createClient();
  let proposals: Proposal[] = [];
  let corrections: InterlinearCorrection[] = [];
  if (supabase) {
    const [p, c] = await Promise.all([
      supabase
        .from("proposals")
        .select("*")
        .eq("created_by", session.user.id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("interlinear_corrections")
        .select("*")
        .eq("created_by", session.user.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    proposals = (p.data ?? []) as Proposal[];
    corrections = (c.data ?? []) as InterlinearCorrection[];
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {session.user.displayName ?? "Profile"}
          </h1>
          <p className="text-sm text-[var(--muted)]">
            {session.user.email} · role: {session.user.role}
          </p>
        </div>
        <SignOutButton />
      </header>

      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
          My proposals ({proposals.length})
        </h2>
        {proposals.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            None yet. Browse a chapter and propose an edit, alternate, context,
            or note on any verse.
          </p>
        ) : (
          <ul className="divide-y divide-black/10 dark:divide-white/10 border border-black/10 dark:border-white/10 rounded-lg">
            {proposals.map((p) => (
              <li key={p.id} className="px-3 py-2 text-sm">
                <Link href={`/proposals/${p.id}`} className="hover:underline">
                  <span className="font-mono text-[var(--muted)]">{p.verse_id}</span>{" "}
                  <span className="font-medium">{p.kind}</span>{" "}
                  <span className="text-[var(--muted)]">· {p.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
          My interlinear corrections ({corrections.length})
        </h2>
        {corrections.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">None yet.</p>
        ) : (
          <ul className="divide-y divide-black/10 dark:divide-white/10 border border-black/10 dark:border-white/10 rounded-lg">
            {corrections.map((c) => (
              <li key={c.id} className="px-3 py-2 text-sm">
                <span className="font-mono text-[var(--muted)]">{c.verse_id}</span>{" "}
                token {c.token_index} · {c.field}:{" "}
                <code>{c.current_value}</code> → <code>{c.proposed_value}</code>{" "}
                <span className="text-[var(--muted)]">· {c.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
