import { test, expect } from "@playwright/test";
import http from "node:http";

/**
 * Canonical redirect.
 *
 * The middleware in src/middleware.ts redirects any request that arrives on
 * a non-canonical, non-localhost Host to the canonical origin
 * (NEXT_PUBLIC_APP_URL → https://stuvity.vercel.app).
 *
 * This uses a raw Node http request against the dev server because
 * Playwright's request fixture (undici/fetch) forbids overriding the Host
 * header, so the middleware would never observe the foreign host.
 */

const PORT = Number(process.env.PORT ?? 3000);
const BASE = `http://127.0.0.1:${PORT}`;

interface RawResponse {
  status: number;
  location?: string;
}

function rawGet(path: string, host: string): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const url = new URL(`${BASE}${path}`);
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        method: "GET",
        headers: { host },
      },
      (res) => {
        res.resume(); // drain so the request completes
        resolve({
          status: res.statusCode ?? 0,
          location: res.headers["location"] as string | undefined,
        });
      }
    );
    req.on("error", reject);
    req.end();
  });
}

test.describe("Canonical redirect", () => {
  test("non-canonical hosts are redirected to the canonical origin", async () => {
    const res = await rawGet("/", "stuvity-stale-alias.vercel.app");

    expect(res.status).toBeGreaterThanOrEqual(300);
    expect(res.status).toBeLessThan(400);
    expect(res.location).toBeTruthy();
    expect(res.location).toContain("https://stuvity.vercel.app");
  });

  test("canonical/localhost traffic passes through without redirect", async () => {
    const res = await rawGet("/", `localhost:${PORT}`);
    expect(res.status).toBe(200);
    expect(res.location).toBeUndefined();
  });
});
