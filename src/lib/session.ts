import "server-only";
import { createClient } from "@/lib/supabase-server";
import type { Profile, UserRole } from "@/lib/db-types";

export interface SessionUser {
  id: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
}

export interface SessionState {
  user: SessionUser | null;
  configured: boolean;
}

/**
 * Resolve the current session + profile. Returns a SessionState with
 * `user: null` when signed out or when Supabase isn't configured.
 */
export async function getSession(): Promise<SessionState> {
  const supabase = await createClient();
  if (!supabase) return { user: null, configured: false };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, configured: true };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, role")
    .eq("id", user.id)
    .maybeSingle();

  const p = (profile ?? null) as Profile | null;

  return {
    user: {
      id: user.id,
      email: user.email ?? null,
      displayName: p?.display_name ?? user.email?.split("@")[0] ?? null,
      role: p?.role ?? "contributor",
    },
    configured: true,
  };
}

export function isReviewer(s: SessionState): boolean {
  return s.user?.role === "reviewer" || s.user?.role === "admin";
}

export function isAdmin(s: SessionState): boolean {
  return s.user?.role === "admin";
}
