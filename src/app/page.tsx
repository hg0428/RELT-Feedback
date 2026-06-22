import Link from "next/link";
import { loadIndex } from "@/lib/data";

export default async function Home() {
  const index = await loadIndex();

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Relatable Evidentiary Literal Translation
        </h1>
        <p className="text-[var(--muted)] max-w-2xl">
          An early draft for translator review. Browse a book to read the
          translation with inline notes, view the underlying Hebrew and Greek
          source words, and (once signed in) propose edits, alternates, or
          additional context.
        </p>
      </section>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)] mb-3">
          Books
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {index.books.map((b) => (
            <li key={b.abbr}>
              <Link
                href={`/b/${b.abbr.toLowerCase()}`}
                className="block rounded-lg border border-black/10 dark:border-white/10 px-4 py-3 hover:border-black/25 dark:hover:border-white/25 transition-colors"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-medium">{b.name}</span>
                  <span className="text-xs text-[var(--muted)]">{b.abbr}</span>
                </div>
                <div className="text-xs text-[var(--muted)] mt-1">
                  {b.chapters} {b.chapters === 1 ? "chapter" : "chapters"} ·{" "}
                  {b.verseCount} verses
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
