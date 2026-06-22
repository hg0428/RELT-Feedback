import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-black/10 dark:border-white/10 bg-[var(--background)]/80 backdrop-blur sticky top-0 z-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <Link
          href="/"
          className="font-semibold tracking-tight hover:opacity-80 transition-opacity"
        >
          RELT Feedback
        </Link>
        <nav className="flex items-center gap-4 text-sm text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--foreground)]">
            Books
          </Link>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline italic">Sign in (soon)</span>
        </nav>
      </div>
    </header>
  );
}
