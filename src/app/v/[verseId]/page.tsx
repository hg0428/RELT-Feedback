import Link from "next/link";
import { notFound } from "next/navigation";
import { loadIndex, loadBook, slugifyBook } from "@/lib/data";
import { VerseView } from "@/components/verse-view";
import { ProposalForm } from "@/components/proposal-form";
import { InterlinearCorrectionForm } from "@/components/interlinear-correction-form";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase-server";
import { NOTE_TYPE_LABELS } from "@/lib/notes";
import type { Proposal, InterlinearCorrection } from "@/lib/db-types";
import type { Token } from "@/lib/parse/types";

function verseText(tokens: Token[]): string {
  return tokens
    .filter((t) => !t.break)
    .map((t) => t.text)
    .join(" ")
    .trim();
}

function tokenText(token: Token | undefined): string {
  return token ? token.text : "";
}

export default async function VersePage({
  params,
}: {
  params: Promise<{ verseId: string }>;
}) {
  const { verseId: rawId } = await params;
  const verseId = decodeURIComponent(rawId);
  const m = verseId.match(/^(\S+)\s+(\d+):(\d+)$/);
  if (!m) notFound();
  const bookAbbr = m[1];
  const chapter = Number(m[2]);
  const verseNum = Number(m[3]);

  const index = await loadIndex();
  const entry = index.books.find(
    (b) => b.abbr.toLowerCase() === bookAbbr.toLowerCase(),
  );
  if (!entry) notFound();
  const book = await loadBook(entry.abbr);
  if (!book) notFound();

  const verse = book.verses.find(
    (v) => v.chapter === chapter && v.verse === verseNum,
  );
  if (!verse) notFound();

  const slug = slugifyBook(entry.name);
  const session = await getSession();
  const signedIn = !!session.user;

  // Load existing proposals + corrections for this verse.
  let proposals: (Proposal & { author?: string | null })[] = [];
  let corrections: (InterlinearCorrection & { author?: string | null })[] = [];
  const supabase = await createClient();
  if (supabase) {
    const [p, c] = await Promise.all([
      supabase
        .from("proposals")
        .select("*, author:profiles!proposals_created_by_fkey(display_name)")
        .eq("verse_id", verseId)
        .order("created_at", { ascending: false }),
      supabase
        .from("interlinear_corrections")
        .select("*, author:profiles!interlinear_corrections_created_by_fkey(display_name)")
        .eq("verse_id", verseId)
        .order("created_at", { ascending: false }),
    ]);
    if (p.data) {
      proposals = p.data.map((row) => ({
        ...(row as Proposal),
        author: (row as { author?: { display_name?: string } | null }).author?.display_name ?? null,
      }));
    }
    if (c.data) {
      corrections = c.data.map((row) => ({
        ...(row as InterlinearCorrection),
        author: (row as { author?: { display_name?: string } | null }).author?.display_name ?? null,
      }));
    }
  }

  const fullText = verseText(verse.tokens);

  return (
    <div className="space-y-6">
      <nav className="text-sm text-[var(--muted)] flex items-center gap-2 flex-wrap">
        <Link href="/" className="hover:text-[var(--foreground)]">Books</Link>
        <span aria-hidden>/</span>
        <Link href={`/b/${slug}`} className="hover:text-[var(--foreground)]">{book.name}</Link>
        <span aria-hidden>/</span>
        <Link href={`/b/${slug}/${chapter}`} className="hover:text-[var(--foreground)]">Chapter {chapter}</Link>
        <span aria-hidden>/</span>
        <span className="text-[var(--foreground)]">Verse {verseNum}</span>
      </nav>

      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">{verse.id}</h1>
        {verse.headingBefore ? (
          <p className="text-sm uppercase tracking-wider text-[var(--muted)]">
            {verse.headingBefore}
          </p>
        ) : null}
      </header>

      <article className="text-lg leading-relaxed">
        <VerseView verse={verse} />
      </article>

      {/* Verse-level proposal */}
      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
          Propose for this verse
        </h2>
        <ProposalForm
          verseId={verse.id}
          tokenIndex={null}
          currentText={fullText}
          signedIn={signedIn}
        />
      </section>

      {/* Per-token interlinear with correction affordance */}
      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
          Interlinear &amp; alignment
        </h2>
        <ul className="space-y-2 text-sm">
          {verse.tokens.map((t) => {
            if (t.break) return null;
            const src = t.src;
            const mVal = src?.m?.join(" ") ?? (t.m?.join(",") ?? "");
            const lVal = src?.l?.join(" ") ?? (t.l?.join(",") ?? "");
            const gVal = src?.g?.join(" ") ?? (t.g?.join(",") ?? "");
            return (
              <li key={t.i} className="rounded border border-black/10 dark:border-white/10 p-2 break-words">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-medium break-words">{t.text}</span>
                  {t.trans ? (
                    <span className="text-xs italic text-[var(--muted)]">
                      {t.trans}{t.hebrew ? ` · ${t.hebrew}` : ""}
                    </span>
                  ) : null}
                  {t.divine ? <span className="text-xs text-[var(--accent)]">divine</span> : null}
                </div>
                <div className="mt-1 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {(["m", "l", "g"] as const).map((f) => {
                    const val = f === "m" ? mVal : f === "l" ? lVal : gVal;
                    if (!val && !(f === "m" ? t.m : f === "l" ? t.l : t.g)) return null;
                    return (
                      <div key={f} className="space-y-0.5">
                        <div className="text-[var(--muted)] uppercase">{f}</div>
                        <div className="src-word" lang={f === "m" ? "hbo" : "grc"} dir={f === "m" ? "rtl" : undefined}>
                          {val || <span className="text-[var(--muted)]">—</span>}
                        </div>
                        <InterlinearCorrectionForm
                          verseId={verse.id}
                          tokenIndex={t.i}
                          field={f}
                          currentValue={val}
                          signedIn={signedIn}
                        />
                      </div>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Existing proposals */}
      <section id="proposals" className="space-y-2 scroll-mt-20">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
          Proposals ({proposals.length})
        </h2>
        {proposals.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No proposals yet for this verse.</p>
        ) : (
          <ul className="divide-y divide-black/10 dark:divide-white/10 border border-black/10 dark:border-white/10 rounded-lg">
            {proposals.map((p) => (
              <li key={p.id} className="px-3 py-2 text-sm">
                <Link href={`/proposals/${p.id}`} className="hover:underline">
                  <span className="font-medium">{p.kind}</span>
                  {p.token_index !== null ? ` · token ${p.token_index}` : ""}
                  {" "}<span className="text-[var(--muted)]">· {p.status}</span>
                </Link>
                <div className="text-xs text-[var(--muted)] mt-0.5">
                  {p.author ? `by ${p.author} · ` : ""}
                  {new Date(p.created_at).toLocaleString()}
                </div>
                {p.proposed_text ? (
                  <div className="mt-1">
                    <span className="text-[var(--muted)]">proposed:</span>{" "}
                    <span className="font-mono">{p.proposed_text}</span>
                  </div>
                ) : null}
                {p.note_body ? (
                  <div className="mt-1">
                    {p.note_type ? (
                      <span className="text-[var(--muted)]">{NOTE_TYPE_LABELS[p.note_type]}: </span>
                    ) : null}
                    <span>{p.note_body.slice(0, 160)}{p.note_body.length > 160 ? "…" : ""}</span>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Existing interlinear corrections */}
      {corrections.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
            Interlinear corrections ({corrections.length})
          </h2>
          <ul className="divide-y divide-black/10 dark:divide-white/10 border border-black/10 dark:border-white/10 rounded-lg">
            {corrections.map((c) => (
              <li key={c.id} className="px-3 py-2 text-sm">
                token {c.token_index} · {c.field}:{" "}
                <code>{c.current_value}</code> → <code>{c.proposed_value}</code>{" "}
                <span className="text-[var(--muted)]">· {c.status}</span>
                {c.rationale ? <div className="text-xs text-[var(--muted)] mt-0.5">{c.rationale}</div> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
