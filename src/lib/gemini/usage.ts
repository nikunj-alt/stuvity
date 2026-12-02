import { createClient } from "@/lib/supabase/server";
import { RATE_LIMIT_WINDOW_MS } from "@/lib/gemini/config";

export interface RateLimitInfo {
  count: number;
  resetAt: number;
}

// Track Gemini usage in stuvity.ai_usage (falls back gracefully on errors).
export async function appendUsage(
  userId: string,
  promptTokens: number,
  completionTokens: number,
  opts: { model?: string; mode?: string; subject?: string } = {}
) {
  try {
    const supabase = await createClient();
    if (!supabase) return;
    await supabase.from("ai_usage").insert({
      user_id: userId,
      model: opts.model,
      mode: opts.mode,
      subject: opts.subject,
      tokens_in: promptTokens,
      tokens_out: completionTokens,
    });
  } catch (e) {
    console.error("appendUsage failed:", e);
  }
}

// Simple sliding-window rate limit based on usage rows in the last window.
export async function getRateLimitInfo(userId: string): Promise<RateLimitInfo> {
  try {
    const supabase = await createClient();
    if (!supabase) return { count: 0, resetAt: Date.now() };
    const { data, error } = await supabase
      .from("ai_usage")
      .select("created_at")
      .eq("user_id", userId)
      .gte("created_at", new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString());

    if (error || !data) return { count: 0, resetAt: Date.now() };
    return { count: data.length, resetAt: Date.now() + RATE_LIMIT_WINDOW_MS };
  } catch {
    return { count: 0, resetAt: Date.now() };
  }
}
