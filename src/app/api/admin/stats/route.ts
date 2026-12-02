import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/admin/stats
 * Server-guarded admin analytics. Returns aggregate stats + management lists.
 * Only admins (verified server-side via stuvity.is_admin()) may access.
 */
export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [
    profilesRes,
    subsRes,
    usageRes,
    resourcesRes,
    supportRes,
    quotesRes,
    announcementsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("id, class_level, stream, created_at", { count: "exact" }),
    supabase.from("subscriptions").select("plan, active"),
    supabase.from("ai_usage").select("tokens_in, tokens_out, created_at"),
    supabase.from("resources").select("id, title, description, class_level, stream, subject, chapter, resource_type, published, downloads_count, created_at, uploaded_by"),
    supabase.from("support_requests").select("id, name, email, category, subject, message, status, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("daily_quotes").select("id, text, author, category, active, used_on, created_at").order("created_at", { ascending: false }),
    supabase.from("announcements").select("id, title, body, published, created_at").order("created_at", { ascending: false }),
  ]);

  const profiles = profilesRes.data ?? [];
  const subs = subsRes.data ?? [];
  const usage = usageRes.data ?? [];
  const resources = resourcesRes.data ?? [];
  const support = supportRes.data ?? [];
  const quotes = quotesRes.data ?? [];
  const announcements = announcementsRes.data ?? [];

  // ---- Aggregates ----
  const totalStudents = profiles.length;

  const classDistribution: Record<number, number> = {};
  const streamDistribution: Record<string, number> = {};
  for (const p of profiles) {
    if (p.class_level) classDistribution[p.class_level] = (classDistribution[p.class_level] || 0) + 1;
    if (p.stream) streamDistribution[p.stream] = (streamDistribution[p.stream] || 0) + 1;
  }

  const subscriptionDistribution = { free: 0, pro: 0 };
  const activePro = subs.filter((s) => s.plan === "pro" && s.active).length;
  for (const s of subs) {
    if (s.plan === "pro") subscriptionDistribution.pro += 1;
    else subscriptionDistribution.free += 1;
  }

  const totalTokensIn = usage.reduce((a, u) => a + (u.tokens_in || 0), 0);
  const totalTokensOut = usage.reduce((a, u) => a + (u.tokens_out || 0), 0);
  const totalAiMessages = usage.length;

  const totalDownloads = resources.reduce((a, r) => a + (r.downloads_count || 0), 0);
  const publishedResources = resources.filter((r) => r.published).length;

  const openSupport = support.filter((s) => s.status === "open").length;

  // Recent signups (by created_at desc)
  const recentSignups = [...profiles]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 8)
    .map((p) => ({ id: p.id, class_level: p.class_level, created_at: p.created_at }));

  return NextResponse.json({
    stats: {
      totalStudents,
      classDistribution,
      streamDistribution,
      subscriptionDistribution,
      activePro,
      totalAiMessages,
      totalTokensIn,
      totalTokensOut,
      totalDownloads,
      publishedResources,
      totalResources: resources.length,
      openSupport,
      recentSignups,
    },
    resources,
    support,
    quotes,
    announcements,
  });
}
