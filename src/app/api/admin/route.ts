import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/admin
 * Server-guarded admin mutations. Every action is verified server-side via
 * stuvity.is_admin() before touching data. Never trust the client.
 *
 * Actions:
 *  - resource:toggle   { id, published }
 *  - resource:delete   { id }
 *  - quote:create      { text, author, category, active }
 *  - quote:update      { id, text, author, category, active }
 *  - quote:toggle      { id, active }
 *  - quote:delete      { id }
 *  - announcement:create { title, body, published }
 *  - announcement:update { id, title, body, published }
 *  - announcement:toggle { id, published }
 *  - announcement:delete { id }
 *  - support:status    { id, status }
 */
export async function POST(req: Request) {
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

  const body = await req.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { action } = body;

  if (action === "resource:toggle") {
    const { id, published } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const { error } = await supabase
      .from("resources")
      .update({ published: !!published })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "resource:delete") {
    const { id } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const { data: res } = await supabase.from("resources").select("storage_path").eq("id", id).maybeSingle();
    // Remove file from private bucket first (best-effort), then the row.
    if (res?.storage_path) {
      await supabase.storage.from("stuvity-books").remove([res.storage_path]);
    }
    const { error } = await supabase.from("resources").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "quote:create") {
    const { text, author, category, active } = body;
    if (!text || !text.trim()) return NextResponse.json({ error: "Quote text is required" }, { status: 400 });
    const { error } = await supabase.from("daily_quotes").insert({
      text: text.trim(),
      author: author?.trim() || null,
      category: category?.trim() || null,
      active: active !== false,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "quote:update") {
    const { id, text, author, category, active } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    if (!text || !text.trim()) return NextResponse.json({ error: "Quote text is required" }, { status: 400 });
    const { error } = await supabase
      .from("daily_quotes")
      .update({ text: text.trim(), author: author?.trim() || null, category: category?.trim() || null, active: active !== false })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "quote:toggle") {
    const { id, active } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const { error } = await supabase.from("daily_quotes").update({ active: !!active }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "quote:delete") {
    const { id } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const { error } = await supabase.from("daily_quotes").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "announcement:create") {
    const { title, body: bodyText, published } = body;
    if (!title || !title.trim()) return NextResponse.json({ error: "Title is required" }, { status: 400 });
    const { error } = await supabase.from("announcements").insert({
      title: title.trim(),
      body: bodyText?.trim() || null,
      published: published !== false,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "announcement:update") {
    const { id, title, body: bodyText, published } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    if (!title || !title.trim()) return NextResponse.json({ error: "Title is required" }, { status: 400 });
    const { error } = await supabase
      .from("announcements")
      .update({ title: title.trim(), body: bodyText?.trim() || null, published: published !== false })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "announcement:toggle") {
    const { id, published } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const { error } = await supabase.from("announcements").update({ published: !!published }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "announcement:delete") {
    const { id } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "support:status") {
    const { id, status } = body;
    if (!id || !["open", "resolved", "closed"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const { error } = await supabase.from("support_requests").update({ status }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
