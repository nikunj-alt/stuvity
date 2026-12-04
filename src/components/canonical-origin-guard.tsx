"use client";

import { useEffect } from "react";

/**
 * Client-side canonical-host guard.
 *
 * Defense-in-depth alongside src/middleware.ts: if the SPA is ever loaded from
 * a non-canonical Vercel alias (e.g. a stale cached tab of the dead Vercel
 * project alias), bounce to the production origin so Google OAuth's
 * redirectTo fallback (window.location.origin) can never point back at a dead
 * host.
 *
 * Attached custom domains (e.g. `stuvity.devs.surf`) are legitimate origins and
 * are never redirected — matching the edge middleware, only `*.vercel.app`
 * hosts are bounced.
 */
export function CanonicalOriginGuard() {
  useEffect(() => {
    const canonical = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
    if (!canonical) return;

    const { hostname, pathname, search, hash } = window.location;
    const canonicalHost = new URL(canonical).hostname;
    const isLocalhost =
      hostname === "localhost" || hostname === "127.0.0.1";
    const isVercelAlias = hostname.endsWith(".vercel.app");
    const isCanonical = hostname === canonicalHost;

    // Only redirect when the host is definitively non-canonical and is not local
    // dev. Re-apply the same heuristic the edge middleware uses, so a cached
    // bundle (which bypasses the middleware) still lands on production.
    if (!isLocalhost && isVercelAlias && !isCanonical) {
      window.location.replace(`${canonical}${pathname}${search}${hash}`);
    }
  }, []);

  return null;
}
