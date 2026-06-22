import Link from "next/link";
import { notFound } from "next/navigation";
import { findBookEntry, loadBook, slugifyBook } from "@/lib/data";

export function generateStaticParams() {
  return [];
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ book: string }>;
}) {
  const { book: query } = await params;
  const entry = await findBookEntry(query);
  if (!entry) notFound();
  const book = await loadBook(query);
  if (!book) notFound();

  const chapters = Array.from({ length: entry.chapters }, (_, i) => i + 1);
  const slug = slugifyBook(entry.name);

  return (
    <div className="space-y-6">
      <nav className="text-sm text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--foreground)]">
          Books
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-[var(--foreground)]">{book.name}</span>
      </nav>

      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{book.name}</h1>
        <p className="text-sm text-[var(--muted)]">
          {entry.chapters} {entry.chapters === 1 ? "chapter" : "chapters"} ·{" "}
          {entry.verseCount} verses available in this draft
        </p>
      </header>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)] mb-3">
          Chapters
        </h2>
        <ul className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {chapters.map((c) => (
            <li key={c}>
              <Link
                href={`/b/${slug}/${c}`}
                className="block rounded-lg border border-black/10 dark:border-white/10 px-3 py-2 text-center hover:border-black/25 dark:hover:border-white/25 transition-colors"
              >
                {c}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
