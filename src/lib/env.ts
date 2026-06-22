// Centralized env access + feature flag for "is Supabase configured?".
// When the placeholder values are still in place we treat Supabase as
// unconfigured and the app gracefully degrades to read-only with a
// "sign in (coming soon)" affordance.

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

const PLACEHOLDER = /YOUR-PROJECT|your-anon-public-key|your-service-role-key/;

export const supabaseConfigured =
  URL.length > 0 &&
  ANON.length > 0 &&
  !PLACEHOLDER.test(URL) &&
  !PLACEHOLDER.test(ANON);

export const serviceRoleConfigured =
  supabaseConfigured && SERVICE.length > 0 && !PLACEHOLDER.test(SERVICE);

export const supabaseUrl = URL;
export const supabaseAnonKey = ANON;
export const supabaseServiceKey = SERVICE;

/** Base URL for auth redirects. Falls back to Vercel env or localhost. */
export const appBaseUrl =
  process.env.AUTH_REDIRECT_URL ??
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");
