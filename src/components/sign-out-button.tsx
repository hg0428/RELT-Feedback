"use client";

import { createClient } from "@/lib/supabase-browser";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignOutButton() {
  const supabase = createClient();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    router.refresh();
    router.push("/");
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={signOut}
      className="rounded-lg border border-black/15 dark:border-white/20 px-3 py-1.5 text-sm hover:text-[var(--foreground)] disabled:opacity-50"
    >
      {busy ? "…" : "Sign out"}
    </button>
  );
}
