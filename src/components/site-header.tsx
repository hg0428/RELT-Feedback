import Link from "next/link";
import { getSession } from "@/lib/session";
import { supabaseConfigured } from "@/lib/env";
import { SignInButton } from "./sign-in-button";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="border-b border-black/10 dark:border-white/10 bg-[var(--background)]/80 backdrop-blur sticky top-0 z-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="font-semibold tracking-tight hover:opacity-80 transition-opacity whitespace-nowrap text-sm sm:text-base"
        >
          RELT Feedback
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm text-[var(--muted)] overflow-hidden">
          <Link href="/" className="hover:text-[var(--foreground)] whitespace-nowrap">
            Books
          </Link>
          {session.user ? (
            <>
              <Link href="/proposals" className="hover:text-[var(--foreground)] whitespace-nowrap hidden xs:inline sm:inline">
                Proposals
              </Link>
              <Link
                href="/me"
                className="hover:text-[var(--foreground)] max-w-[8rem] sm:max-w-none truncate"
                title={session.user.email ?? undefined}
              >
                {session.user.displayName ?? "Profile"}
                {session.user.role !== "contributor" ? (
                  <span className="ml-1 text-[0.7em] uppercase">· {session.user.role}</span>
                ) : null}
              </Link>
            </>
          ) : supabaseConfigured ? (
            <SignInButton />
          ) : (
            <span className="italic whitespace-nowrap" title="Supabase env vars not set">
              Sign in (soon)
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
