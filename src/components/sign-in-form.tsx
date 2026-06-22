"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import { appBaseUrl } from "@/lib/env";

export function SignInForm() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const oauth = async (provider: "github" | "google") => {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${appBaseUrl}/auth/callback` },
    });
    if (err) setError(err.message);
    setBusy(false);
  };

  const magic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${appBaseUrl}/auth/callback` },
    });
    if (err) setError(err.message);
    else setSent(true);
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => oauth("github")}
          className="w-full rounded-lg bg-[var(--foreground)] text-[var(--background)] px-4 py-2 font-medium disabled:opacity-50"
        >
          Continue with GitHub
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => oauth("google")}
          className="w-full rounded-lg border border-black/15 dark:border-white/20 px-4 py-2 font-medium disabled:opacity-50"
        >
          Continue with Google
        </button>
      </div>

      <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
        <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
        or
        <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
      </div>

      {sent ? (
        <p className="text-sm rounded-lg border border-black/10 dark:border-white/15 p-3">
          Check your inbox for a sign-in link.
        </p>
      ) : (
        <form onSubmit={magic} className="space-y-3">
          <label className="block text-sm">
            <span className="block mb-1 text-[var(--muted)]">Email magic link</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={busy}
              className="w-full rounded-lg border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 outline-none focus:border-[var(--foreground)]"
              placeholder="you@example.com"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg border border-black/15 dark:border-white/20 px-4 py-2 font-medium disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send magic link"}
          </button>
        </form>
      )}

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
