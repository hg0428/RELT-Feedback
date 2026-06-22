import Link from "next/link";
import { notFound } from "next/navigation";
import { loadIndex } from "@/lib/data";
import { loadBook } from "@/lib/data";
import { VerseView } from "@/components/verse-view";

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

  const slug = entry.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  return (
    <div className="space-y-6">
      <nav className="text-sm text-[var(--muted)] flex items-center gap-2 flex-wrap">
        <Link href="/" className="hover:text-[var(--foreground)]">Books</Link>
        <span aria-hidden>/</span>
        <Link href={`/b/${slug}`} className="hover:text-[var(--foreground)]">{book.name}</Link>
        <span aria-hidden>/</span>
        <Link href={`/b/${slug}/${chapter}`} className="hover:text-[var(--foreground)]">
          Chapter {chapter}
        </Link>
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

      {verse.notes.length > 0 ? (
        <section className="space-y-2 border-t border-black/10 dark:border-white/10 pt-4">
          <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
            Notes
          </h2>
          <ul className="space-y-2 text-sm">
            {verse.notes.map((n) => (
              <li key={n.i}>
                <span className="font-semibold mr-2">{n.type}</span>
                {n.covers ? <span className="text-[var(--muted)] mr-2">({n.covers})</span> : null}
                <span>{n.body}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-sm text-[var(--muted)]">
        Proposal submission is coming in a later phase.
      </p>
    </div>
  );
}
