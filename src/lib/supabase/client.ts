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
 *
 * Uses @supabase/ssr's createBrowserClient so the auth session is mirrored
 * into HTTP cookies (in addition to browser storage) that the server-side
 * client in server.ts can read. Previously this used @supabase/supabase-js's
 * createClient, which kept the session only in localStorage — so the server
 * always saw an unauthenticated request and returned 401 "Not authenticated"
 * for logged-in users (e.g. on /api/gyani).
 */
export const supabase = createBrowserClient<Database>(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
  {
    db: { schema: "stuvity" },
    auth: {
      persistSession: isSupabaseConfigured,
      autoRefreshToken: isSupabaseConfigured,
      detectSessionInUrl: isSupabaseConfigured,
    },
  }
);

/**
 * One-time migration for sessions created by the previous client
 * (@supabase/supabase-js createClient), which persisted the session only in
 * localStorage — never in the cookies the server reads. On first load after
 * this change, if the cookie-backed client has no session but a legacy
 * localStorage session exists, rehydrate it into the cookie so the server
 * sees the authenticated user without requiring a manual sign-out/in.
 */
export async function migrateLegacySession(): Promise<void> {
  if (!isSupabaseConfigured) return;

  // Already have a cookie session — nothing to migrate.
  const { data } = await supabase.auth.getSession();
  if (data.session) return;

  // Peek at the legacy localStorage session via a throwaway supabase-js client.
  const legacy = createClient<Database>(
    supabaseUrl || "https://placeholder.supabase.co",
    supabaseAnonKey || "placeholder-anon-key",
    {
      db: { schema: "stuvity" },
      auth: {
        persistSession: true,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );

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

