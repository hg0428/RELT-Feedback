"use client";

import { createClient } from "@/lib/supabase-browser";
import { appBaseUrl, supabaseConfigured } from "@/lib/env";
import { useState } from "react";

export function SignInButton() {
  if (!supabaseConfigured) {
    return (
      <span className="italic" title="Supabase env vars not set">
        Sign in (soon)
      </span>
    );
  }
  return <SignInButtonInner />;
}

function SignInButtonInner() {
  const [busy, setBusy] = useState(false);
  const supabase = createClient();

  const signIn = async (provider: "github" | "google") => {
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${appBaseUrl}/auth/callback` },
    });
    // If we get here without redirect, something went wrong.
    setBusy(false);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => signIn("github")}
        className="rounded-full border border-black/15 dark:border-white/20 px-3 py-1 hover:text-[var(--foreground)] disabled:opacity-50"
      >
        {busy ? "…" : "Sign in"}
      </button>
    </div>
  );
}
