import { createClient } from "@/lib/supabase/server";
import {
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/gemini/config";
import { createHash } from "node:crypto";

export interface RateLimitInfo {
  count: number;
  resetAt: number;
}

export interface ConsumptionResult extends RateLimitInfo {
  allowed: boolean;
}

/**
 * Thrown whenever the rate limiter cannot safely enforce limits. Callers should
 * map this to HTTP 429/503. This is a FAIL-CLOSED guarantee: any DB error or
 * missing Supabase configuration must deny the request, never let it through.
 */
export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RateLimitError";
  }
}

/**
 * Minimal RPC contract. The generated `Database` type has no `functions`
 * member yet (the migration in the notes adds them), so we call through a
 * narrow, typed shim instead of widening the whole client.
 */
type RpcFn = (
  fn: string,
  args?: Record<string, unknown>
) => Promise<{ data: unknown; error: { message?: string } | null }>;

function rpc(client: unknown): RpcFn {
  return (client as { rpc: RpcFn }).rpc.bind(client);
}

/** Resolve the Supabase client or fail closed. */
async function requireClient() {
  const supabase = await createClient();
  if (!supabase) {
    throw new RateLimitError(
      "Rate limiter unavailable: Supabase is not configured. Failing closed."
    );
  }
  return supabase;
}

/**
 * Atomically reserve one slot in a sliding window for `key` and return the
 * post-increment count. Concurrent requests for the same key are serialized by
 * the backing `stuvity.consume_rate_limit` function (Postgres advisory lock),
 * so bursts cannot all pass the cap.
 *
 * Requires the migration from the AG1 notes (rate_limit_state table +
 * consume_rate_limit RPC). If it is missing, this throws RateLimitError.
 *
 * A `key` may be a user id or a guest bucket (see `guestKey`).
 */
export async function consumeRateLimit(
  key: string,
  opts: { max?: number; windowMs?: number } = {}
): Promise<ConsumptionResult> {
  const supabase = await requireClient();
  const max = opts.max ?? RATE_LIMIT_MAX;
  const windowMs = opts.windowMs ?? RATE_LIMIT_WINDOW_MS;

  const { data, error } = await rpc(supabase)("stuvity.consume_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_ms: windowMs,
  });

  if (error || !data || typeof data !== "object") {
    throw new RateLimitError(
      `Rate limiter failed closed: ${error?.message ?? "no result from RPC"}. ` +
        "Apply the consume_rate_limit migration (see AG1 notes)."
    );
  }

  const result = data as { count: number; allowed: boolean; reset_at: string };
  if (typeof result.count !== "number" || typeof result.reset_at !== "string") {
    throw new RateLimitError("Rate limiter returned an unexpected payload. Failing closed.");
  }

  return {
    count: result.count,
    allowed: result.allowed === true,
    resetAt: new Date(result.reset_at).getTime(),
  };
}

/**
 * Read-only window count for a subject key. Kept for the existing route flow
 * and for diagnostics. FAIL-CLOSED: any DB error or missing Supabase throws
 * RateLimitError instead of returning a zeroed window.
 */
export async function getRateLimitInfo(userId: string): Promise<RateLimitInfo> {
  const supabase = await requireClient();
  const now = Date.now();
  const windowStart = new Date(now - RATE_LIMIT_WINDOW_MS).toISOString();

  const { data, error } = await supabase
    .from("ai_usage")
    .select("created_at")
    .eq("user_id", userId)
    .gte("created_at", windowStart);

  if (error) {
    throw new RateLimitError(`Could not read usage while rate limiting: ${error.message}`);
  }

  return { count: data.length, resetAt: now + RATE_LIMIT_WINDOW_MS };
}

/**
 * Build a per-guest sliding-window bucket key from hash(guestId) + IP.
 * The raw guest id and IP are never stored as plaintext; only the SHA-256
 * digest is used as the limiter key.
 */
export function guestKey(guestId: string, ip?: string | null): string {
  const raw = `${guestId}|${ip ?? ""}`;
  return "guest:" + createHash("sha256").update(raw).digest("hex");
}

/**
 * Record a Gemini usage row for an authenticated user.
 *
 * IMPORTANT: `promptTokens` / `completionTokens` MUST be the real token counts
 * from the Gemini response (`usageMetadata.promptTokenCount` /
 * `candidatesTokenCount`) — NOT message counts or character lengths. Writing
 * anything else corrupts quota/billing accounting.
 */
export async function appendUsage(
  userId: string,
  promptTokens: number,
  completionTokens: number,
  opts: { model?: string; mode?: string; subject?: string } = {}
): Promise<void> {
  try {
    const supabase = await createClient();
    if (!supabase) return;
    await supabase.from("ai_usage").insert({
      user_id: userId,
      model: opts.model,
      mode: opts.mode,
      subject: opts.subject,
      tokens_in: Math.max(0, Math.round(promptTokens)),
      tokens_out: Math.max(0, Math.round(completionTokens)),
    });
  } catch (e) {
    // Accounting is post-hoc and must never fail the chat response itself.
    console.error("appendUsage failed:", e);
  }
}

/**
 * Guest usage recording path. Guests cannot write to `ai_usage` (NOT NULL
 * user_id FK + RLS), so this delegates to a `stuvity.record_guest_usage` RPC
 * keyed by the hashed guest bucket. FAIL-CLOSED: throws if the RPC is missing
 * or fails.
 */
export async function appendGuestUsage(
  guestId: string,
  ip: string | null,
  promptTokens: number,
  completionTokens: number,
  opts: { model?: string; mode?: string } = {}
): Promise<void> {
  const supabase = await requireClient();
  const key = guestKey(guestId, ip);

  const { error } = await rpc(supabase)("stuvity.record_guest_usage", {
    p_key: key,
    p_prompt_tokens: Math.max(0, Math.round(promptTokens)),
    p_completion_tokens: Math.max(0, Math.round(completionTokens)),
    p_model: opts.model ?? null,
    p_mode: opts.mode ?? null,
  });

  if (error) {
    throw new RateLimitError(
      `Guest usage recording failed closed: ${error.message}. ` +
        "Apply the guest_usage migration (see AG1 notes)."
    );
  }
}
