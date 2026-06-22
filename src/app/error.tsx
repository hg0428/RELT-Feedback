"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-4 max-w-md mx-auto text-center py-12">
      <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="text-sm text-[var(--muted)]">
        {error.message || "An unexpected error occurred while loading this page."}
        {error.digest ? (
          <span className="block mt-1 text-xs">Error ID: {error.digest}</span>
        ) : null}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-[var(--foreground)] text-[var(--background)] px-4 py-2 text-sm font-medium"
      >
        Try again
      </button>
    </div>
  );
}
