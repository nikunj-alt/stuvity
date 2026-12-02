import { NextRequest, NextResponse } from "next/server";

/**
 * Canonical-host guard.
 *
 * The Google OAuth `redirectTo` falls back to `window.location.origin` when
 * NEXT_PUBLIC_APP_URL is absent, so if the app is ever loaded from a
 * non-canonical host (e.g. the stale Vercel project alias
 * `stuvity-madhavntpl-7876s-projects.vercel.app`), sign-in redirects back to
 * that dead host. This middleware forces every non-canonical host to the
 * production domain so OAuth always originates from the correct origin.
 */
const CANONICAL_HOST =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/^https?:\/\//, "")?.replace(/\/$/, "") ??
  "";

export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const isLocalhost =
    host === "localhost" || host.startsWith("localhost:") || host === "127.0.0.1";

  if (!CANONICAL_HOST || isLocalhost || host === CANONICAL_HOST) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.protocol = "https:";
  url.host = CANONICAL_HOST;
  url.port = "443";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)"],
};
