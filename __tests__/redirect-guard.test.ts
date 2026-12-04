import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";

// ---------------------------------------------------------------------------
// Environment bootstrap
// ---------------------------------------------------------------------------
// The canonical-host middleware captures NEXT_PUBLIC_APP_URL into a module-level
// constant at import time, so the env must be set *before* the module is
// evaluated. vi.hoisted runs before any static import.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_APP_URL = "https://app.stuvity.com";
});

import { GET as CallbackGET } from "@/app/auth/callback/route";
import { middleware } from "@/middleware";

const CANONICAL = "https://app.stuvity.com";

/**
 * Build a NextRequest. The canonical middleware reads the Host header (not the
 * URL hostname) when the edge runtime parses the real Host header, so tests
 * must set it explicitly to control the middleware's decision.
 */
function mockRequest(url: string, host?: string): NextRequest {
  const req = new NextRequest(url);
  if (host !== undefined) {
    req.headers.set("host", host);
  }
  return req;
}

function locationOf(res: Response): string {
  return res.headers.get("location") ?? "";
}

// ---------------------------------------------------------------------------
// getSafeNextPath (open-redirect guard), exercised through the OAuth error
// branch of the callback route. The handler reflects the sanitized `next`
// value into the redirect's `next` query param unless it degrades to the
// default ("/home"), in which case it is omitted.
// ---------------------------------------------------------------------------
describe("getSafeNextPath — open-redirect guard", () => {
  beforeEach(() => {
    // Canonical origin so the origin portion of the redirect is deterministic.
    vi.stubEnv("NEXT_PUBLIC_APP_URL", CANONICAL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function callWithNext(next: string | null): Promise<string> {
    const qs =
      next === null
        ? "error=denied"
        : `error=denied&next=${encodeURIComponent(next)}`;
    const res = await CallbackGET(
      mockRequest(`https://evil.example.com/auth/callback?${qs}`)
    );
    return locationOf(res);
  }

  it("preserves a normal relative in-app path", async () => {
    const loc = await callWithNext("/dashboard");
    expect(loc).toContain("/login?");
    expect(loc).toContain("next=%2Fdashboard");
  });

  it("preserves a relative path with query and segments", async () => {
    const loc = await callWithNext("/timetable?day=mon");
    expect(loc).toContain("next=%2Ftimetable%3Fday%3Dmon");
  });

  it("rejects a protocol-relative path (//evil.com) back to /home", async () => {
    const loc = await callWithNext("//evil.com");
    // Degraded to the default -> the `next` param is dropped entirely.
    expect(loc).not.toContain("next=");
    expect(loc).toContain("/login?");
  });

  it("rejects an absolute URL (https://evil.com) back to /home", async () => {
    const loc = await callWithNext("https://evil.com/phish");
    expect(loc).not.toContain("next=");
  });

  it("rejects a javascript: scheme value back to /home", async () => {
    const loc = await callWithNext("javascript:alert(1)");
    expect(loc).not.toContain("next=");
  });

  it("falls back to /home when `next` is missing", async () => {
    const loc = await callWithNext(null);
    expect(loc).not.toContain("next=");
  });

  it("falls back to /home when `next` is an empty string", async () => {
    const loc = await callWithNext("");
    expect(loc).not.toContain("next=");
  });

  it("never contains a foreign host in the redirect target", async () => {
    const loc = await callWithNext("//evil.com");
    expect(loc).not.toContain("evil.com");
  });
});

// ---------------------------------------------------------------------------
// getSafeOrigin (origin pinning), exercised through the missing-code branch of
// the callback route, which redirects to `${origin}/login?error=...`.
// ---------------------------------------------------------------------------
describe("getSafeOrigin — origin pinning", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function loginRedirectOrigin(reqUrl: string): Promise<string> {
    const loc = locationOf(await CallbackGET(mockRequest(reqUrl)));
    const m = /^(https?:\/\/[^/]+)\/login\?/.exec(loc);
    if (!m) throw new Error(`Unexpected redirect location: ${loc}`);
    return m[1];
  }

  it("pins a non-local host to the canonical origin when APP_URL is set", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", CANONICAL);
    expect(await loginRedirectOrigin("https://evil.example.com/auth/callback")).toBe(
      CANONICAL
    );
  });

  it("strips a trailing slash from the canonical origin", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.stuvity.com/");
    expect(await loginRedirectOrigin("https://evil.example.com/auth/callback")).toBe(
      CANONICAL
    );
  });

  it("keeps the request origin for localhost even when APP_URL is set", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", CANONICAL);
    expect(await loginRedirectOrigin("https://localhost:3000/auth/callback")).toBe(
      "https://localhost:3000"
    );
  });

  it("does not pin a loopback 127.0.0.1 request to the canonical origin", async () => {
    // Note: NextRequest normalizes 127.0.0.1 to a localhost origin in the test
    // environment, so the assertion targets the safety property (loopback stays
    // local) rather than the exact IP spelling.
    vi.stubEnv("NEXT_PUBLIC_APP_URL", CANONICAL);
    const origin = await loginRedirectOrigin("https://127.0.0.1:3000/auth/callback");
    expect(origin).not.toBe(CANONICAL);
    expect(origin).toMatch(/^https:\/\/localhost:/);
  });

  it("falls back to the request origin for a non-local host when APP_URL is unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(await loginRedirectOrigin("https://some.vercel.app/auth/callback")).toBe(
      "https://some.vercel.app"
    );
  });
});

// ---------------------------------------------------------------------------
// Canonical-host middleware (src/middleware.ts)
// ---------------------------------------------------------------------------
describe("canonical-host middleware", () => {
  it("passes through when the host is the canonical host", () => {
    const res = middleware(mockRequest("https://app.stuvity.com/dashboard?tab=1", "app.stuvity.com"));
    expect(res.status).toBe(200);
  });

  it("passes through for localhost (with port)", () => {
    const res = middleware(mockRequest("http://localhost:3000/dashboard", "localhost:3000"));
    expect(res.status).toBe(200);
  });

  it("passes through for bare localhost", () => {
    const res = middleware(mockRequest("http://localhost/dashboard", "localhost"));
    expect(res.status).toBe(200);
  });

  it("passes through for 127.0.0.1", () => {
    const res = middleware(mockRequest("http://127.0.0.1:3000/dashboard", "127.0.0.1"));
    expect(res.status).toBe(200);
  });

  it("redirects a non-canonical host to the canonical host, preserving path + query", () => {
    const res = middleware(
      mockRequest("https://stuvity-ghost.vercel.app/dashboard?tab=1", "stuvity-ghost.vercel.app")
    );
    expect(res.status).toBe(307);
    const loc = locationOf(res);
    expect(loc.startsWith("https://app.stuvity.com/dashboard?tab=1")).toBe(true);
    expect(loc).not.toContain("vercel.app");
  });

  it("redirects the root path of a non-canonical *.vercel.app alias", () => {
    const res = middleware(mockRequest("https://stuvity-ghost.vercel.app/", "stuvity-ghost.vercel.app"));
    expect(res.status).toBe(307);
    expect(locationOf(res).startsWith("https://app.stuvity.com/")).toBe(true);
  });

  it("serves an attached custom domain directly (no redirect)", () => {
    const res = middleware(
      mockRequest("https://stuvity.devs.surf/dashboard?tab=1", "stuvity.devs.surf")
    );
    expect(res.status).toBe(200);
  });

  it("serves the root path of an attached custom domain directly", () => {
    const res = middleware(mockRequest("https://stuvity.devs.surf/", "stuvity.devs.surf"));
    expect(res.status).toBe(200);
  });

  it("still redirects a non-canonical *.vercel.app alias", () => {
    const res = middleware(
      mockRequest("https://stuvity-madhavntpl-7876s-projects.vercel.app/home", "stuvity-madhavntpl-7876s-projects.vercel.app")
    );
    expect(res.status).toBe(307);
    expect(locationOf(res).startsWith("https://app.stuvity.com/home")).toBe(true);
  });

  it("serves a non-canonical host that is not a vercel.app host (custom domains)", () => {
    const res = middleware(mockRequest("https://www.mysite.dev/", "www.mysite.dev"));
    expect(res.status).toBe(200);
  });
});

describe("canonical-host middleware — no canonical host configured", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("passes through every host when APP_URL is unset", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    const fresh = await import("@/middleware");
    expect(fresh.middleware(mockRequest("https://evil.example.com/", "evil.example.com")).status).toBe(200);
    expect(fresh.middleware(mockRequest("https://app.stuvity.com/", "app.stuvity.com")).status).toBe(200);
  });
});
