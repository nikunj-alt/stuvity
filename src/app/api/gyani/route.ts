import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import {
  GEMINI_API_KEY,
  GEMINI_MODEL,
  DEFAULT_GEMINI_MODEL,
  GEMINI_BASE_URL,
  MAX_REQUEST_CHARS,
  MAX_MESSAGES,
  RATE_LIMIT_MAX,
  isValidMode,
  isValidLanguage,
  isValidStream,
  isValidClassLevel,
  buildSystemPrompt,
  MINOR_SAFETY_SETTINGS,
} from "@/lib/gemini/config";
import type { LearningMode } from "@/lib/gemini/config";
import {
  appendUsage,
  appendGuestUsage,
  consumeRateLimit,
  guestKey,
  RateLimitError,
} from "@/lib/gemini/usage";
import { sanitizeChatContent } from "@/lib/gemini/pii";

// ---------------------------------------------------------------------------
// Constants & configuration
// ---------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 30000; // AbortController timeout (30s)
const MAX_RETRIES = 2; // bounded retries on 429/5xx/network/timeout
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

const SUBJECT_MAX_LENGTH = 80; // length cap for free-text subject

// Distinct per-mode generation budgets. Longer modes (detailed/exam) get more
// output tokens; quick modes stay small for latency.
const MODE_TO_MAX_OUTPUT_TOKENS: Record<LearningMode, number> = {
  easy: 512,
  detailed: 1600,
  exam: 1200,
  revision: 800,
  practice: 1000,
};

// Per-plan daily caps (requests per user per UTC day). Free is bounded; Pro is
// effectively unlimited but still bounded to prevent abuse.
const DAILY_CAP_FREE = 20;
const DAILY_CAP_PRO = 500;

// Simple in-process fallback cache used only when every model/call fails, so a
// student still gets a coherent answer during an upstream outage.
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;
const responseCache = new Map<string, { text: string; ts: number }>();

interface ChatMessage {
  role?: string;
  content: string;
}

interface GeminiSSEJson {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
}

// ---------------------------------------------------------------------------
// Upstream error mapping
// ---------------------------------------------------------------------------

/** A Gemini upstream failure with an HTTP status safe to surface to the client. */
class UpstreamError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Map an upstream error body to a distinct status (429 quota, 400 key, 502 safety/upstream). */
async function toUpstreamError(res: Response): Promise<UpstreamError> {
  const status = res.status;
  let detail = "";
  try {
    const j = await res.json();
    detail = String(j?.error?.message ?? JSON.stringify(j));
  } catch {
    detail = await res.text().catch(() => "");
  }

  if (status === 429) {
    return new UpstreamError(429, "AI quota exceeded. Try again in a moment.");
  }

  const low = (detail || "").toLowerCase();
  if (/api key|unauthorized|permission denied|invalid key/.test(low)) {
    return new UpstreamError(400, "AI authentication failed. Check the API key.");
  }
  if (/safety|blocked|harm_category|finish_reason/.test(low)) {
    return new UpstreamError(502, "The request was blocked by the AI content safety filters.");
  }
  if (status >= 500) {
    return new UpstreamError(502, `AI service error (${status}).`);
  }
  return new UpstreamError(status >= 400 ? status : 502, detail || `AI service error (${status}).`);
}

// ---------------------------------------------------------------------------
// Fetch helpers (timeout + bounded retry with backoff)
// ---------------------------------------------------------------------------

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function backoff(attempt: number): Promise<void> {
  await sleep(Math.min(2000, 300 * 2 ** attempt) + Math.random() * 200);
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch Gemini with a ~30s timeout and bounded retries on 429/5xx, network
 * errors, and timeouts (with backoff). Returns the first 2xx Response or throws
 * a mapped UpstreamError.
 */
async function fetchGeminiStream(
  url: string,
  init: RequestInit,
  opts: { timeoutMs: number; retries: number }
): Promise<Response> {
  let attempt = 0;
  while (true) {
    let res: Response;
    try {
      res = await fetchWithTimeout(url, init, opts.timeoutMs);
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === "AbortError";
      if (attempt < opts.retries) {
        attempt += 1;
        await backoff(attempt);
        continue;
      }
      throw new UpstreamError(
        504,
        aborted ? "AI gateway timed out." : "AI network request failed."
      );
    }

    if (res.ok) return res;

    if (RETRYABLE_STATUSES.has(res.status) && attempt < opts.retries) {
      attempt += 1;
      await backoff(attempt);
      continue;
    }

    throw await toUpstreamError(res);
  }
}

// ---------------------------------------------------------------------------
// Gemini request construction (PII sanitization, mode instructions, generation config)
// ---------------------------------------------------------------------------

function buildGeminiInit(apiKey: string, env: Record<string, unknown>, messages: ChatMessage[]): RequestInit {
  // buildSystemPrompt folds in MODE_TO_INSTRUCTION so the 5 modes produce
  // distinctly scoped instructions.
  const system = buildSystemPrompt(env);
  const mode = isValidMode(env.mode) ? env.mode : "easy";

  const contents = messages
    .filter((m) => typeof m.content === "string")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: sanitizeChatContent(m.content) }],
    }));

  return {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
      "User-Agent": "aistudio-build",
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents,
      generationConfig: {
        maxOutputTokens: MODE_TO_MAX_OUTPUT_TOKENS[mode],
        temperature: 0.7,
        topP: 0.95,
      },
      safetySettings: [...MINOR_SAFETY_SETTINGS],
    }),
  };
}

// ---------------------------------------------------------------------------
// SSE streaming transform
// ---------------------------------------------------------------------------

function encodeSSE(obj: unknown): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(obj)}\n\n`);
}

/**
 * Transform the upstream streamGenerateContent SSE stream into a clean SSE
 * stream of `{ text }` chunks, capturing usageMetadata for accounting and the
 * full accumulated text for the fallback cache.
 */
function buildStream(
  upstream: Response,
  onUsage: (usage: { promptTokenCount?: number; candidatesTokenCount?: number }) => void,
  onDone: (fullText: string) => void
): ReadableStream<Uint8Array> {
  const reader = upstream.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let sentUsage = false;
  let fullText = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          try {
            onDone(fullText);
          } catch {
            // cache write must never break the stream close
          }
          controller.close();
          return;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const raw = trimmed.slice(5).trim();
          if (!raw || raw === "[DONE]") continue;

          let json: GeminiSSEJson;
          try {
            json = JSON.parse(raw);
          } catch {
            continue;
          }

          const parts = json?.candidates?.[0]?.content?.parts;
          if (Array.isArray(parts)) {
            const text = parts
              .map((p: { text?: string }) => (typeof p?.text === "string" ? p.text : ""))
              .join("");
            if (text) {
              fullText += text;
              controller.enqueue(encodeSSE({ text }));
            }
          }

          if (json?.usageMetadata && !sentUsage) {
            sentUsage = true;
            onUsage(json.usageMetadata);
            controller.enqueue(encodeSSE({ usage: json.usageMetadata }));
          }
        }
      } catch (e) {
        try {
          controller.error(e);
        } catch {
          // already cancelled
        }
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}

// ---------------------------------------------------------------------------
// Subscription plan + daily cap helpers
// ---------------------------------------------------------------------------

async function getUserPlan(supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>, userId: string): Promise<string> {
  const { data } = await supabase
    .from("subscriptions")
    .select("plan, active, expires_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (!data || !data.active) return "free";
  if (data.expires_at && new Date(data.expires_at) <= new Date()) return "free";
  return data.plan === "pro" ? "pro" : "free";
}

async function getTodaysUsageCount(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  userId: string
): Promise<number> {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const { count, error } = await supabase
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", start.toISOString());

  if (error) throw new RateLimitError(`Could not read daily usage: ${error.message}`);
  return count ?? 0;
}

// ---------------------------------------------------------------------------
// Fallback cache
// ---------------------------------------------------------------------------

function cacheKeyFor(env: Record<string, unknown>, messages: ChatMessage[]): string {
  return createHash("sha256")
    .update(JSON.stringify({ env, messages }))
    .digest("hex");
}

function cacheSet(key: string, text: string): void {
  if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const first = responseCache.keys().next().value;
    if (first) responseCache.delete(first);
  }
  responseCache.set(key, { text, ts: Date.now() });
}

// ---------------------------------------------------------------------------
// POST handler
// ---------------------------------------------------------------------------

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);

  // --- basic structural validation (existing contract) ---
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (body.messages.length > MAX_MESSAGES) {
    return NextResponse.json({ error: "Too many messages" }, { status: 400 });
  }
  if (body.messages.some((m: ChatMessage) => typeof m.content !== "string")) {
    return NextResponse.json({ error: "Invalid message content" }, { status: 400 });
  }
  const totalChars = body.messages.reduce((acc: number, m: ChatMessage) => acc + m.content.length, 0);
  if (totalChars > MAX_REQUEST_CHARS) {
    return NextResponse.json({ error: "Message too long" }, { status: 400 });
  }

  // --- validate & whitelist tutor params; reject unknown slugs with 400 ---
  const { subject, classLevel, stream, language, mode, guestId } = body as Record<string, unknown>;

  if (mode !== undefined && !isValidMode(mode)) {
    return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
  }
  if (language !== undefined && !isValidLanguage(language)) {
    return NextResponse.json({ error: "Invalid language" }, { status: 400 });
  }
  if (classLevel !== undefined && !isValidClassLevel(classLevel)) {
    return NextResponse.json({ error: "Invalid class level" }, { status: 400 });
  }
  if (stream !== undefined && !isValidStream(stream)) {
    return NextResponse.json({ error: "Invalid stream" }, { status: 400 });
  }
  if (
    subject !== undefined &&
    (typeof subject !== "string" || subject.length > SUBJECT_MAX_LENGTH)
  ) {
    return NextResponse.json({ error: "Invalid subject" }, { status: 400 });
  }

  const env: Record<string, unknown> = { subject, classLevel, stream, language, mode };

  // --- auth ---
  const supabase = await createClient();
  let userId: string | null = null;
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  const isGuestRequest = !userId && typeof guestId === "string" && guestId.trim().length > 0;
  if (!userId && !isGuestRequest) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const ip = isGuestRequest
    ? (req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null)
    : null;

  // --- rate limiting + per-plan daily caps (fail closed) ---
  try {
    if (userId && supabase) {
      const rl = await consumeRateLimit(userId, { max: RATE_LIMIT_MAX });
      if (!rl.allowed) {
        const waitSeconds = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
        return NextResponse.json(
          { error: `Rate limit reached. Try again in ${waitSeconds}s.` },
          { status: 429 }
        );
      }

      const plan = await getUserPlan(supabase, userId);
      const cap = plan === "pro" ? DAILY_CAP_PRO : DAILY_CAP_FREE;
      const usedToday = await getTodaysUsageCount(supabase, userId);
      if (usedToday >= cap) {
        return NextResponse.json(
          { error: "Daily tutor limit reached for your plan. Upgrade or try again tomorrow." },
          { status: 429 }
        );
      }
    }

    if (isGuestRequest) {
      const key = guestKey(String(guestId), ip);
      const rl = await consumeRateLimit(key, { max: RATE_LIMIT_MAX });
      if (!rl.allowed) {
        const waitSeconds = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
        return NextResponse.json(
          { error: `Rate limit reached. Try again in ${waitSeconds}s.` },
          { status: 429 }
        );
      }
    }
  } catch (e) {
    if (e instanceof RateLimitError) {
      return NextResponse.json({ error: e.message }, { status: 503 });
    }
    console.error("Rate limiting failed:", e);
    return NextResponse.json({ error: "Rate limiter unavailable" }, { status: 503 });
  }

  const apiKey = process.env.GEMINI_API_KEY || GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI not configured. Ask the administrator to set GEMINI_API_KEY." },
      { status: 503 }
    );
  }

  // Model fallback chain: explicit env model first, then the safe default.
  const models = [
    GEMINI_MODEL,
    ...(GEMINI_MODEL !== DEFAULT_GEMINI_MODEL ? [DEFAULT_GEMINI_MODEL] : []),
  ];
  const messages = body.messages as ChatMessage[];
  const init = buildGeminiInit(apiKey, env, messages);
  const cacheKey = cacheKeyFor(env, messages);

  let lastError: unknown = null;

  for (const model of models) {
    const url = `${GEMINI_BASE_URL}/v1beta/models/${model}:streamGenerateContent?alt=sse`;
    try {
      const upstream = await fetchGeminiStream(url, init, {
        timeoutMs: REQUEST_TIMEOUT_MS,
        retries: MAX_RETRIES,
      });

      const onUsage = (usage: { promptTokenCount?: number; candidatesTokenCount?: number }) => {
        const promptTokens = Math.round(usage.promptTokenCount ?? 0);
        const completionTokens = Math.round(usage.candidatesTokenCount ?? 0);
        if (userId && supabase) {
          void appendUsage(userId, promptTokens, completionTokens, {
            model,
            mode: typeof mode === "string" ? mode : undefined,
            subject: typeof subject === "string" ? subject : undefined,
          });
        } else if (isGuestRequest) {
          void appendGuestUsage(String(guestId), ip, promptTokens, completionTokens, {
            model,
            mode: typeof mode === "string" ? mode : undefined,
          }).catch(() => {});
        }
      };

      const stream = buildStream(upstream, onUsage, (fullText) => {
        if (fullText) cacheSet(cacheKey, fullText);
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    } catch (e) {
      lastError = e;
      // try the next fallback model
    }
  }

  // All models failed -> serve a cached response if one exists.
  const cached = responseCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return NextResponse.json({ text: cached.text, fromCache: true });
  }

  if (lastError instanceof UpstreamError) {
    return NextResponse.json({ error: lastError.message }, { status: lastError.status });
  }
  console.error("Gemini error:", lastError);
  return NextResponse.json({ error: "AI request failed" }, { status: 502 });
}
