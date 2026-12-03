import { createBrowserClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/**
 * Returns the canonical callback URL for Supabase Auth redirects.
 * Uses the current origin during local dev so localhost testing does not bounce
 * to production, and pins deployed environments to NEXT_PUBLIC_APP_URL.
 */
export function getAuthRedirectUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `${origin}${normalizedPath}`;
    }
    const canonical = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
    return `${canonical || origin}${normalizedPath}`;
  }
  const canonical = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "";
  return `${canonical}${normalizedPath}`;
}

/**
 * Browser-side Supabase client.
 * Returns null when env vars are missing (mirroring server.ts) rather than
 * constructing a dummy client against a placeholder host.
 */
export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createBrowserClient<Database>(supabaseUrl, supabaseAnonKey, {
        db: { schema: "stuvity" },
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

/**
 * One-time migration for legacy localStorage-backed sessions into SSR cookies.
 */
export async function migrateLegacySession(): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !supabaseUrl || !supabaseAnonKey) return;

  const { data } = await supabase.auth.getSession();
  if (data.session) return;

  const legacy = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    db: { schema: "stuvity" },
    auth: {
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const { data: legacyData } = await legacy.auth.getSession();
  const legacySession = legacyData?.session;
  if (!legacySession) return;

  try {
    await supabase.auth.setSession({
      access_token: legacySession.access_token,
      refresh_token: legacySession.refresh_token,
    });
  } catch {
    // Invalid/expired legacy session — leave as logged out.
  }
}
