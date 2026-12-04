import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";

import {
  consumeRateLimit,
  getRateLimitInfo,
  appendUsage,
  appendGuestUsage,
  guestKey,
  RateLimitError,
} from "../src/lib/gemini/usage";
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "../src/lib/gemini/config";

// Mock the server-side Supabase client factory. usage.ts imports
// `createClient` from "@/lib/supabase/server"; we stub it so every exported
// function can be driven from these tests without a real database.
const mocks = vi.hoisted(() => ({
  createClient: vi.fn<() => Promise<unknown>>(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

// ---- Helpers to build fake Supabase clients -------------------------------

type RpcResult = { data?: unknown; error?: { message?: string } | null };

// The server-side RPC signature: (functionName, args).
type RpcCall = [name: string, args: Record<string, unknown>];

function makeRpcClient(result?: RpcResult) {
  const rpc = vi.fn<(...rpcCall: RpcCall) => Promise<RpcResult>>(
    async () => result ?? { data: null, error: null }
  );
  const client = {
    rpc,
    // Query-builder chain for ai_usage.table (getRateLimitInfo / appendUsage).
    from: vi.fn(),
  } as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  return { client, rpc };
}

/** Narrow the chainable from(...).select().eq().gte() used by getRateLimitInfo. */
function attachReadChain(client: any, result: { data: unknown; error: unknown }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  client.from.mockImplementation(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        gte: vi.fn(async () => result),
      })),
    })),
  }));
  return client;
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

// ---- consumeRateLimit ------------------------------------------------------

describe("consumeRateLimit", () => {
  it("returns the post-increment count and resetAt when allowed", async () => {
    const { client, rpc } = makeRpcClient({
      data: { count: 3, allowed: true, reset_at: "2026-01-01T00:00:00.000Z" },
    });
    mocks.createClient.mockResolvedValue(client);

    const result = await consumeRateLimit("user-1");

    expect(result).toEqual({
      count: 3,
      allowed: true,
      resetAt: new Date("2026-01-01T00:00:00.000Z").getTime(),
    });
    expect(rpc).toHaveBeenCalledWith("stuvity.consume_rate_limit", {
      p_key: "user-1",
      p_max: RATE_LIMIT_MAX,
      p_window_ms: RATE_LIMIT_WINDOW_MS,
    });
  });

  it("denies when the RPC reports allowed=false (window exceeded)", async () => {
    const { client } = makeRpcClient({
      data: { count: 31, allowed: false, reset_at: "2026-01-01T00:00:00.000Z" },
    });
    mocks.createClient.mockResolvedValue(client);

    const result = await consumeRateLimit("user-1");
    expect(result.allowed).toBe(false);
    expect(result.count).toBe(31);
  });

  it("honors per-call max/windowMs overrides", async () => {
    const { client, rpc } = makeRpcClient({
      data: { count: 5, allowed: true, reset_at: "2026-01-01T00:00:00.000Z" },
    });
    mocks.createClient.mockResolvedValue(client);

    await consumeRateLimit("user-1", { max: 10, windowMs: 5 * 60 * 1000 });
    expect(rpc).toHaveBeenCalledWith("stuvity.consume_rate_limit", {
      p_key: "user-1",
      p_max: 10,
      p_window_ms: 5 * 60 * 1000,
    });
  });

  it("FAILS CLOSED when Supabase is not configured (createClient -> null)", async () => {
    mocks.createClient.mockResolvedValue(null);
    await expect(consumeRateLimit("user-1")).rejects.toBeInstanceOf(RateLimitError);
  });

  it("FAILS CLOSED when the RPC returns a DB error", async () => {
    const { client } = makeRpcClient({ error: { message: "connection refused" } });
    mocks.createClient.mockResolvedValue(client);
    await expect(consumeRateLimit("user-1")).rejects.toBeInstanceOf(RateLimitError);
  });

  it("FAILS CLOSED when the RPC returns no data", async () => {
    const { client } = makeRpcClient({ data: null });
    mocks.createClient.mockResolvedValue(client);
    await expect(consumeRateLimit("user-1")).rejects.toBeInstanceOf(RateLimitError);
  });

  it("FAILS CLOSED on an unexpected payload shape (missing count/reset_at)", async () => {
    const { client } = makeRpcClient({ data: { foo: "bar" } });
    mocks.createClient.mockResolvedValue(client);
    await expect(consumeRateLimit("user-1")).rejects.toBeInstanceOf(RateLimitError);
  });

  it("FAILS CLOSED when reset_at is not a string", async () => {
    const { client } = makeRpcClient({
      data: { count: 1, allowed: true, reset_at: 12345 } as unknown as {
        count: number;
        allowed: boolean;
        reset_at: string;
      },
    });
    mocks.createClient.mockResolvedValue(client);
    await expect(consumeRateLimit("user-1")).rejects.toBeInstanceOf(RateLimitError);
  });
});

// ---- getRateLimitInfo -----------------------------------------------------

describe("getRateLimitInfo", () => {
  it("counts rows in the current window and computes resetAt", async () => {
    const { client } = makeRpcClient();
    const rows = [{ created_at: "2026-01-01T00:00:00.000Z" }, { created_at: "2026-01-01T00:00:01.000Z" }];
    attachReadChain(client, { data: rows, error: null });
    mocks.createClient.mockResolvedValue(client);

    const info = await getRateLimitInfo("user-1");

    expect(info.count).toBe(2);
    expect(info.resetAt).toBeGreaterThan(Date.now());
    // window = now + one hour
    expect(info.resetAt - Date.now()).toBeLessThanOrEqual(RATE_LIMIT_WINDOW_MS + 50);
  });

  it("FAILS CLOSED when the query errors", async () => {
    const { client } = makeRpcClient();
    attachReadChain(client, { data: null, error: { message: "boom" } });
    mocks.createClient.mockResolvedValue(client);
    await expect(getRateLimitInfo("user-1")).rejects.toBeInstanceOf(RateLimitError);
  });

  it("FAILS CLOSED when Supabase is not configured", async () => {
    mocks.createClient.mockResolvedValue(null);
    await expect(getRateLimitInfo("user-1")).rejects.toBeInstanceOf(RateLimitError);
  });
});

// ---- guestKey --------------------------------------------------------------

describe("guestKey", () => {
  it("produces a stable, hashed key prefixed with guest:", () => {
    const k1 = guestKey("g1", "1.2.3.4");
    const k2 = guestKey("g1", "1.2.3.4");
    expect(k1).toBe(k2);
    expect(k1).toMatch(/^guest:[0-9a-f]{64}$/);
  });

  it("varies by guest id", () => {
    expect(guestKey("g1", "1.2.3.4")).not.toBe(guestKey("g2", "1.2.3.4"));
  });

  it("varies by IP for the same guest", () => {
    expect(guestKey("g1", "1.2.3.4")).not.toBe(guestKey("g1", "5.6.7.8"));
  });

  it("treats a missing IP as empty but still hashes", () => {
    expect(guestKey("g1")).toMatch(/^guest:[0-9a-f]{64}$/);
    expect(guestKey("g1", null)).toBe(guestKey("g1", ""));
  });

  it("never embeds the raw guest id or ip", () => {
    const key = guestKey("g1", "1.2.3.4");
    expect(key).not.toContain("g1");
    expect(key).not.toContain("1.2.3.4");
  });
});

// ---- appendUsage -----------------------------------------------------------

describe("appendUsage", () => {
  it("writes the real token counts (round-trips, clamps negatives)", async () => {
    const { client } = makeRpcClient();
    client.from.mockImplementation(() => ({
      insert: vi.fn(async () => ({ error: null })),
    }));
    mocks.createClient.mockResolvedValue(client);

    await appendUsage("user-1", 120.6, 40.2, { model: "gemini-2.0-flash" });

    const insert = client.from.mock.calls[0][0];
    expect(insert).toBe("ai_usage");
    const row = client.from.mock.results[0].value.insert.mock.calls[0][0];
    expect(row.user_id).toBe("user-1");
    expect(row.tokens_in).toBe(121); // rounded
    expect(row.tokens_out).toBe(40); // rounded
    expect(row.model).toBe("gemini-2.0-flash");
  });

  it("clamps negative token counts to zero", async () => {
    const { client } = makeRpcClient();
    client.from.mockImplementation(() => ({
      insert: vi.fn(async () => ({ error: null })),
    }));
    mocks.createClient.mockResolvedValue(client);

    await appendUsage("user-1", -5, -3);
    const row = client.from.mock.results[0].value.insert.mock.calls[0][0];
    expect(row.tokens_in).toBe(0);
    expect(row.tokens_out).toBe(0);
  });

  it("never throws when the insert errors", async () => {
    const { client } = makeRpcClient();
    client.from.mockImplementation(() => ({
      insert: vi.fn(async () => {
        throw new Error("db down");
      }),
    }));
    mocks.createClient.mockResolvedValue(client);

    await expect(appendUsage("user-1", 10, 10)).resolves.toBeUndefined();
  });

  it("is a no-op (and does not throw) when Supabase is not configured", async () => {
    mocks.createClient.mockResolvedValue(null);
    await expect(appendUsage("user-1", 10, 10)).resolves.toBeUndefined();
  });
});

// ---- appendGuestUsage ------------------------------------------------------

describe("appendGuestUsage", () => {
  it("records guest usage via RPC with a hashed key and real tokens", async () => {
    const { client, rpc } = makeRpcClient({ error: null });
    mocks.createClient.mockResolvedValue(client);

    await appendGuestUsage("guest-1", "1.2.3.4", 100, 50, { model: "x" });

    expect(rpc).toHaveBeenCalledTimes(1);
    const [fn, args] = rpc.mock.calls[0];
    expect(fn).toBe("stuvity.record_guest_usage");
    expect(args.p_key).toBe(guestKey("guest-1", "1.2.3.4"));
    expect(args.p_prompt_tokens).toBe(100);
    expect(args.p_completion_tokens).toBe(50);
    expect(args.p_model).toBe("x");
  });

  it("FAILS CLOSED when the RPC errors", async () => {
    const { client } = makeRpcClient({ error: { message: "missing migration" } });
    mocks.createClient.mockResolvedValue(client);
    await expect(appendGuestUsage("guest-1", "1.2.3.4", 1, 1)).rejects.toBeInstanceOf(
      RateLimitError
    );
  });

  it("FAILS CLOSED when Supabase is not configured", async () => {
    mocks.createClient.mockResolvedValue(null);
    await expect(appendGuestUsage("guest-1", "1.2.3.4", 1, 1)).rejects.toBeInstanceOf(
      RateLimitError
    );
  });
});
