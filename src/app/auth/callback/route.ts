import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import type { Database } from "@/lib/supabase/database.types";

type CookiesToSet = Parameters<
  NonNullable<Parameters<typeof createServerClient>[2]["cookies"]["setAll"]>
>[0];

function getSafeOrigin(request: NextRequest): string {
  const isLocal =
    request.nextUrl.hostname === "localhost" ||
    request.nextUrl.hostname === "127.0.0.1";
  const canonical = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!isLocal && canonical) {
    return canonical;
  }
  return request.nextUrl.origin;
}

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/home";
  // Allow only relative in-app paths (reject protocol-relative "//..." or full URLs).
  if (rawNext.startsWith("/") && !rawNext.startsWith("//")) {
    return rawNext;
  }
  return "/home";
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = getSafeOrigin(request);
  const nextPath = getSafeNextPath(searchParams.get("next"));

  const oauthError =
    searchParams.get("error_description") || searchParams.get("error");
  if (oauthError) {
    console.warn("OAuth provider returned error:", oauthError);
    const params = new URLSearchParams({
      error: "Google sign-in was cancelled or denied. Please try again.",
    });
    if (nextPath !== "/home") {
      params.set("next", nextPath);
    }
    return NextResponse.redirect(`${origin}/login?${params.toString()}`);
  }

  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!code || !supabaseUrl || !supabaseAnonKey) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "Unable to complete sign-in. Please try again."
      )}`
    );
  }

  const pendingCookies: CookiesToSet = [];

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    db: { schema: "stuvity" },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        pendingCookies.push(...cookiesToSet);
      },
    },
  });

  try {
    const { error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined
    );

    if (error) {
      console.error("Supabase code exchange failed:", error.message);
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(
          "Unable to complete sign-in. Please try again."
        )}`
      );
    }
  } catch (err) {
    console.error("Unexpected auth callback error:", err);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "Authentication service error. Please try again."
      )}`
    );
  }

  const response = NextResponse.redirect(`${origin}${nextPath}`);
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  return response;
}
