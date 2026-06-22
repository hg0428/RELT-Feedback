import Link from "next/link";
import { notFound } from "next/navigation";
import { findBookEntry, loadBook, slugifyBook } from "@/lib/data";
import { VerseView } from "@/components/verse-view";
import { InterlinearToggle } from "@/components/interlinear-toggle";
import type { Verse } from "@/lib/parse/types";

export default async function ChapterPage({
  params,
  searchParams,
}: {
  params: Promise<{ book: string; chapter: string }>;
  searchParams: Promise<{ interlinear?: string }>;
}) {
  const { book: query, chapter: chapterStr } = await params;
  const { interlinear: interFlag } = await searchParams;
  const interlinear = interFlag === "1" || interFlag === "true";

  const entry = await findBookEntry(query);
  if (!entry) notFound();
  const book = await loadBook(query);
  if (!book) notFound();

  const chapter = Number(chapterStr);
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > entry.chapters) {
    notFound();
  }

  const slug = slugifyBook(entry.name);
  const verses = book.verses.filter((v) => v.chapter === chapter);
  if (verses.length === 0) notFound();

  // Group verses by their nearest preceding heading so we can render
  // headings as block-level elements above the run of verses that share them.
  type Run = { heading?: string; verses: Verse[] };
  const runs: Run[] = [];
  for (const v of verses) {
    const last = runs[runs.length - 1];
    if (last && last.heading === v.headingBefore) {
      last.verses.push(v);
    } else {
      runs.push({ heading: v.headingBefore, verses: [v] });
    }
  }

  const prevHref =
    chapter > 1 ? `/b/${slug}/${chapter - 1}` : null;
  const nextHref =
    chapter < entry.chapters ? `/b/${slug}/${chapter + 1}` : null;

  return (
    <div className="space-y-6">
      <nav className="text-sm text-[var(--muted)] flex items-center gap-2 flex-wrap">
        <Link href="/" className="hover:text-[var(--foreground)]">Books</Link>
        <span aria-hidden>/</span>
        <Link href={`/b/${slug}`} className="hover:text-[var(--foreground)]">{book.name}</Link>
        <span aria-hidden>/</span>
        <span className="text-[var(--foreground)]">Chapter {chapter}</span>
      </nav>

      <header className="flex items-baseline justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-semibold tracking-tight">
          {book.name} {chapter}
        </h1>
        <InterlinearToggle active={interlinear} />
      </header>

      <article
        className={
          interlinear
            ? "space-y-6 leading-relaxed"
            : "prose-reader space-y-4 leading-relaxed text-lg"
        }
      >
        {runs.map((run, i) => (
          <section key={i} className="space-y-3">
            {run.heading ? (
              <h2 className="text-base font-semibold uppercase tracking-wider text-[var(--muted)] mt-6 first:mt-0">
                {run.heading}
              </h2>
            ) : null}
            <div className={interlinear ? "flex flex-wrap items-start gap-y-3" : undefined}>
              {run.verses.map((v) => (
                <span
                  key={v.id}
                  className={
                    interlinear
                      ? "mr-6 mb-3"
                      : "mr-4"
                  }
                >
                  <sup className="text-[0.65em] text-[var(--muted)] mr-1 select-none">
                    <a
                      href={`/v/${encodeURIComponent(v.id)}`}
                      className="hover:underline"
                      title="Verse detail"
                    >
                      {v.verse}
                    </a>
                  </sup>
                  <VerseView verse={v} interlinear={interlinear} />
                </span>
              ))}
            </div>
          </section>
        ))}
      </article>

      <nav className="flex items-center justify-between border-t border-black/10 dark:border-white/10 pt-4 text-sm">
        {prevHref ? (
          <Link href={prevHref} className="hover:underline">
            ← Chapter {chapter - 1}
          </Link>
        ) : (
          <span />
        )}
        <Link href={`/b/${slug}`} className="text-[var(--muted)] hover:text-[var(--foreground)]">
          All chapters
        </Link>
        {nextHref ? (
          <Link href={nextHref} className="hover:underline">
            Chapter {chapter + 1} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
