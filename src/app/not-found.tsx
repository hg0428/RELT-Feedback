import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-4 max-w-md mx-auto text-center py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Not found</h1>
      <p className="text-sm text-[var(--muted)]">
        The book, chapter, verse, or proposal you&apos;re looking for doesn&apos;t
        exist in this draft.
      </p>
      <Link
        href="/"
        className="inline-block rounded-lg border border-black/15 dark:border-white/20 px-4 py-2 text-sm hover:text-[var(--foreground)]"
      >
        ← Back to books
      </Link>
    </div>
  );
}
