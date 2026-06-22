import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseConfigured, supabaseServiceKey, supabaseUrl, serviceRoleConfigured } from "@/lib/env";
import type { Database } from "@/lib/db-types";

/**
 * Build a Supabase client bound to the current request's cookies.
 * Returns null when Supabase is not configured so callers can degrade
 * gracefully (e.g. show "sign in coming soon").
 */
export async function createClient() {
  if (!supabaseConfigured) return null;
  const cookieStore = await cookies();
  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(toSet) {
        try {
          toSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component — set is a no-op there.
          // The middleware refresh will handle it on the next request.
        }
      },
    },
  });
}

/** Service-role client bypassing RLS. Server-only, for admin operations. */
export function createAdminClient() {
  if (!serviceRoleConfigured) return null;
  return createServiceClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type SupabaseServerClient = NonNullable<Awaited<ReturnType<typeof createClient>>>;
export type SupabaseAdminClient = NonNullable<ReturnType<typeof createAdminClient>>;
