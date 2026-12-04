import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

import { POST as GyaniPOST } from "@/app/api/gyani/route";
import { GET as SubscriptionGET, POST as SubscriptionPOST } from "@/app/api/subscription/route";
import { createClient } from "@/lib/supabase/server";
import { consumeRateLimit, RateLimitError } from "@/lib/gemini/usage";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/gemini/usage", async (importOriginal) => {
  const mod = (await importOriginal()) as typeof import("@/lib/gemini/usage");
  return {
    ...mod,
    consumeRateLimit: vi.fn(),
    appendUsage: vi.fn(),
    appendGuestUsage: vi.fn(),
  };
});

// ---------------------------------------------------------------------------
// Supabase client mock factory
// ---------------------------------------------------------------------------

interface MockClientOpts {
  user?: { id: string } | null;
  subRow?: Record<string, unknown> | null;
  subError?: unknown;
  updateRow?: Record<string, unknown>;
  updateError?: unknown;
  usageCount?: number;
  usageError?: unknown;
  rpcImpl?: (...args: unknown[]) => Promise<{ data: unknown; error?: unknown }>;
}

function makeClient(opts: MockClientOpts = {}) {
  const inserts: Array<Record<string, unknown>> = [];
  const updates: Array<Record<string, unknown>> = [];

  const rpcImpl = opts.rpcImpl ?? (async () => ({ data: false, error: null }));

  function builder(
    maybeTerminal: () => Promise<unknown>,
    singleTerminal: () => Promise<unknown>
  ) {
    const b: any = { // eslint-disable-line @typescript-eslint/no-explicit-any
      select: vi.fn(() => b),
      eq: vi.fn(() => b),
      gte: vi.fn(() => b),
      maybeSingle: vi.fn(maybeTerminal),
      single: vi.fn(singleTerminal),
      insert: vi.fn(async (v: Record<string, unknown>) => {
        inserts.push(v);
        return {};
      }),
      update: vi.fn((v: Record<string, unknown>) => {
        updates.push(v);
        return b;
      }),
    };
    return b;
  }

  const client: any = { // eslint-disable-line @typescript-eslint/no-explicit-any
    auth: {
      getUser: vi.fn(async () => ({ data: { user: opts.user ?? null } })),
    },
    rpc: vi.fn((...args: unknown[]) => rpcImpl(...args)),
    from: vi.fn((table: string) => {
      if (table === "subscriptions") {
        return builder(
          async () => ({ data: opts.subRow ?? null, error: opts.subError ?? null }),
          async () => ({ data: opts.updateRow ?? null, error: opts.updateError ?? null })
        );
      }
      if (table === "ai_usage") {
        // ai_usage queries end in `.gte(...)` (used for today's usage count),
        // so the terminal result is returned by the final chain link.
        const terminal = async () => ({
          count: opts.usageCount ?? 0,
          error: opts.usageError ?? null,
        });
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              gte: vi.fn(terminal),
            })),
          })),
        };
      }
      if (table === "subscription_events") {
        return builder(async () => ({ data: null }), async () => ({ data: null }));
      }
      throw new Error(`Unexpected table: ${table}`);
    }),
  };

  return { client, inserts, updates };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function postReq(body: unknown, headers: Record<string, string> = {}): Request {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("http://localhost/api/gyani", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: raw,
  });
}

const VALID_BODY = { messages: [{ role: "user", content: "Explain photosynthesis" }] };

function sseResponse(chunks: string[]): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const c of chunks) controller.enqueue(enc.encode(c));
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

const GEMINI_SSE_CHUNK =
  'data: {"candidates":[{"content":{"parts":[{"text":"Hello from Gemini"}]}}],' +
  '"usageMetadata":{"promptTokenCount":12,"candidatesTokenCount":8}}\n\n';

beforeEach(() => {
  vi.mocked(createClient).mockImplementation(async () => makeClient({ user: { id: "u1" } }).client);
  vi.mocked(consumeRateLimit).mockResolvedValue({
    allowed: true,
    count: 1,
    resetAt: Date.now() + 60_000,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Gyani POST — validation & auth branches
// ---------------------------------------------------------------------------

describe("Gyani POST — input validation (400)", () => {
  it.each([
    ["missing/malformed JSON body", "not-json", 400],
    ["null messages", { messages: null }, 400],
    ["empty message array", { messages: [] }, 400],
    ["messages not an array", { messages: "hi" }, 400],
  ])("returns 400 for %s", async (_label, body, status) => {
    const res = await GyaniPOST(postReq(body));
    expect(res.status).toBe(status);
  });

  it("returns 400 when there are too many messages (> MAX_MESSAGES)", async () => {
    const messages = Array.from({ length: 31 }, () => ({ role: "user", content: "x" }));
    const res = await GyaniPOST(postReq({ messages }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Too many messages");
  });

  it("returns 400 when a message content is not a string", async () => {
    const res = await GyaniPOST(postReq({ messages: [{ role: "user", content: 42 }] }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Invalid message content");
  });

  it("returns 400 when the total request characters exceed MAX_REQUEST_CHARS", async () => {
    const messages = [{ role: "user", content: "a".repeat(6001) }];
    const res = await GyaniPOST(postReq({ messages }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Message too long");
  });

  it.each([
    ["mode", { messages: [{ role: "user", content: "hi" }], mode: "bogus" }],
    ["language", { messages: [{ role: "user", content: "hi" }], language: "fr" }],
    ["classLevel", { messages: [{ role: "user", content: "hi" }], classLevel: 99 }],
    ["stream", { messages: [{ role: "user", content: "hi" }], stream: "engineering" }],
    ["subject non-string", { messages: [{ role: "user", content: "hi" }], subject: 7 }],
    ["subject too long", { messages: [{ role: "user", content: "hi" }], subject: "s".repeat(81) }],
  ])("returns 400 for invalid %s", async (_label, body) => {
    const res = await GyaniPOST(postReq(body));
    expect(res.status).toBe(400);
  });
});

describe("Gyani POST — authentication (401)", () => {
  it("returns 401 when there is no user and no guestId", async () => {
    vi.mocked(createClient).mockImplementation(async () =>
      makeClient({ user: null }).client
    );
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("Not authenticated");
  });

  it("returns 401 when createClient returns null and no guestId", async () => {
    vi.mocked(createClient).mockImplementation(async () => null);
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(401);
  });
});

// ---------------------------------------------------------------------------
// Gyani POST — rate limiting (429 / 503)
// ---------------------------------------------------------------------------

describe("Gyani POST — rate limiting", () => {
  it("returns 429 when the authenticated user is rate-limited", async () => {
    vi.mocked(consumeRateLimit).mockResolvedValue({
      allowed: false,
      count: 30,
      resetAt: Date.now() + 120_000,
    });
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error).toContain("Rate limit reached");
  });

  it("returns 429 when the free daily cap is reached", async () => {
    vi.mocked(createClient).mockImplementation(async () =>
      makeClient({
        user: { id: "u1" },
        subRow: { plan: "free", active: true, expires_at: null },
        usageCount: 20, // DAILY_CAP_FREE
      }).client
    );
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(429);
    expect((await res.json()).error).toContain("Daily tutor limit reached");
  });

  it("returns 429 for guests when the guest bucket is rate-limited", async () => {
    vi.mocked(createClient).mockImplementation(async () => makeClient({ user: null }).client);
    vi.mocked(consumeRateLimit).mockResolvedValue({
      allowed: false,
      count: 30,
      resetAt: Date.now() + 60_000,
    });
    const res = await GyaniPOST(
      postReq({ ...VALID_BODY, guestId: "g-123" }, { "x-forwarded-for": "1.2.3.4" })
    );
    expect(res.status).toBe(429);
  });

  it("returns 503 when the rate limiter fails closed (RateLimitError)", async () => {
    vi.mocked(consumeRateLimit).mockRejectedValue(new RateLimitError("limiter down"));
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("limiter down");
  });

  it("returns 503 when the rate limiter throws an unexpected error", async () => {
    vi.mocked(consumeRateLimit).mockRejectedValue(new Error("db outage"));
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("Rate limiter unavailable");
  });
});

// ---------------------------------------------------------------------------
// Gyani POST — upstream (Gemini) branches
// ---------------------------------------------------------------------------

describe("Gyani POST — upstream failures", () => {
  it("returns 503 when no Gemini API key is configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain("GEMINI_API_KEY");
  });

  it("returns 502 when the upstream content-safety filter blocks the request", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({ error: { message: "Blocked due to harm_category" } }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        )
      )
    );
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(502);
    expect((await res.json()).error).toContain("content safety");
  });

  it("returns 502 on a generic upstream service error", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ error: { message: "boom" } }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        })
      )
    );
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(502);
  });

  it("maps an upstream API-key auth failure to 400", async () => {
    vi.stubEnv("GEMINI_API_KEY", "bad-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({ error: { message: "API key not valid" } }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        )
      )
    );
    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("authentication failed");
  });
});

// ---------------------------------------------------------------------------
// Gyani POST — success / streaming path
// ---------------------------------------------------------------------------

describe("Gyani POST — success stream", () => {
  it("returns a 200 event-stream and forwards sanitized content to Gemini", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn(
      async (input: string, init: RequestInit) => {
        void input;
        void init;
        return sseResponse([GEMINI_SSE_CHUNK]);
      }
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await GyaniPOST(postReq(VALID_BODY));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init]: [string, any] = fetchMock.mock.calls[0]; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(url).toContain("streamGenerateContent");
    expect(init.headers["x-goog-api-key"]).toBe("test-key");
    expect(init.body).toContain("Gyani Baba");

    const text = await res.text();
    expect(text).toContain("Hello from Gemini");
    expect(text).toContain('"promptTokenCount"');
  });
});

// ---------------------------------------------------------------------------
// Subscription GET
// ---------------------------------------------------------------------------

describe("Subscription GET", () => {
  it("returns sub null when Supabase is not configured", async () => {
    vi.mocked(createClient).mockImplementation(async () => null);
    const res = await SubscriptionGET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sub: null });
  });

  it("returns sub null when there is no signed-in user", async () => {
    vi.mocked(createClient).mockImplementation(async () => makeClient({ user: null }).client);
    const res = await SubscriptionGET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sub: null });
  });

  it("returns the active subscription when the server-side RPC confirms entitlement", async () => {
    const { client } = makeClient({
      user: { id: "u1" },
      subRow: { id: "1", plan: "pro", active: true, expires_at: null },
      rpcImpl: async () => ({ data: true, error: null }),
    });
    vi.mocked(createClient).mockImplementation(async () => client);
    const res = await SubscriptionGET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.sub.active).toBe(true);
    expect(body.sub.plan).toBe("pro");
  });

  it("demotes to free when the RPC says the subscription is inactive", async () => {
    const { client } = makeClient({
      user: { id: "u1" },
      subRow: { id: "1", plan: "pro", active: true, expires_at: null },
      rpcImpl: async () => ({ data: false, error: null }),
    });
    vi.mocked(createClient).mockImplementation(async () => client);
    const body = await (await SubscriptionGET()).json();
    expect(body.sub.active).toBe(false);
    expect(body.sub.plan).toBe("free");
  });

  it("falls back to the row and records an expire event for an expired subscription", async () => {
    const { client, inserts, updates } = makeClient({
      user: { id: "u1" },
      subRow: {
        id: "1",
        plan: "pro",
        active: true,
        expires_at: "2020-01-01T00:00:00.000Z",
      },
      rpcImpl: async () => {
        throw new Error("rpc unavailable");
      },
    });
    vi.mocked(createClient).mockImplementation(async () => client);
    const body = await (await SubscriptionGET()).json();
    expect(body.sub.active).toBe(false);
    expect(body.sub.plan).toBe("free");

    expect(updates.length).toBeGreaterThan(0);
    expect(updates[0]).toMatchObject({ active: false });
    expect(inserts.some((i) => i.event_type === "expire")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Subscription POST
// ---------------------------------------------------------------------------

describe("Subscription POST", () => {
  it("returns 503 when Supabase is not configured", async () => {
    vi.mocked(createClient).mockImplementation(async () => null);
    const res = await SubscriptionPOST(postReq({ action: "cancel" }));
    expect(res.status).toBe(503);
  });

  it("returns 401 when there is no signed-in user", async () => {
    vi.mocked(createClient).mockImplementation(async () => makeClient({ user: null }).client);
    const res = await SubscriptionPOST(postReq({ action: "cancel" }));
    expect(res.status).toBe(401);
  });

  it("returns free state for cancel with no existing subscription", async () => {
    vi.mocked(createClient).mockImplementation(async () =>
      makeClient({ user: { id: "u1" }, subRow: null }).client
    );
    const res = await SubscriptionPOST(postReq({ action: "cancel" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ sub: { active: false, plan: "free" } });
  });

  it("cancels an existing subscription and records a cancel event", async () => {
    const { client, inserts } = makeClient({
      user: { id: "u1" },
      subRow: { id: "1", plan: "pro", active: true, expires_at: null },
      updateRow: { id: "1", plan: "pro", active: false, expires_at: "2026-12-04" },
    });
    vi.mocked(createClient).mockImplementation(async () => client);
    const res = await SubscriptionPOST(postReq({ action: "cancel" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.sub.active).toBe(false);
    expect(inserts.some((i) => i.event_type === "cancel")).toBe(true);
  });

  it("returns 500 when the cancellation update fails", async () => {
    const { client } = makeClient({
      user: { id: "u1" },
      subRow: { id: "1", plan: "pro", active: true, expires_at: null },
      updateError: { message: "update failed" },
    });
    vi.mocked(createClient).mockImplementation(async () => client);
    const res = await SubscriptionPOST(postReq({ action: "cancel" }));
    expect(res.status).toBe(500);
  });

  it("returns 403 when payment verification is disabled (rejects self-grant)", async () => {
    vi.stubEnv("PAYMENT_VERIFICATION_ENABLED", "false");
    vi.mocked(createClient).mockImplementation(async () =>
      makeClient({ user: { id: "u1" } }).client
    );
    const res = await SubscriptionPOST(
      postReq({ action: "upgrade", plan: "pro", amount: 1 })
    );
    expect(res.status).toBe(403);
  });

  it("returns 502 when payment verification is enabled but no payment provider is wired", async () => {
    vi.stubEnv("PAYMENT_VERIFICATION_ENABLED", "true");
    vi.mocked(createClient).mockImplementation(async () =>
      makeClient({ user: { id: "u1" } }).client
    );
    const res = await SubscriptionPOST(
      postReq({ action: "upgrade", plan: "pro" })
    );
    expect(res.status).toBe(502);
  });
});
