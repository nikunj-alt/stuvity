import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { data: resource, error } = await supabase
    .from("resources")
    .select("*")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();

  if (error || !resource) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!resource.storage_path) return NextResponse.json({ error: "No file attached" }, { status: 404 });

  const { data, error: signErr } = await supabase.storage
    .from("stuvity-books")
    .createSignedUrl(resource.storage_path, 60);

  if (signErr || !data?.signedUrl) {
    return NextResponse.json({ error: "Could not sign download URL" }, { status: 500 });
  }

  // Increment download count (fire-and-forget; failure is not fatal).
  await supabase
    .from("resources")
    .update({ downloads_count: (resource.downloads_count || 0) + 1 })
    .eq("id", id);

  return NextResponse.json({ url: data.signedUrl, filename: resource.title });
}
