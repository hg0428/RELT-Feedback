"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "@/lib/env";
import type { Database } from "@/lib/db-types";

export function createClient() {
  if (!supabaseConfigured) return null;
  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}

export type SupabaseBrowserClient = NonNullable<ReturnType<typeof createClient>>;
