"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import { Button, Card, Spinner, Badge, EmptyState, Alert } from "@/components/ui";
import type { Database } from "@/lib/supabase/database.types";

type Resource = Database["stuvity"]["Tables"]["resources"]["Row"];

export default function DownloadsPage() {
  const { user, isGuest } = useAuth();
  const router = useRouter();
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(() => Boolean(isSupabaseConfigured && user));
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    const sb = supabase;

    let ignore = false;
    (async () => {
      try {
        setError(null);
        const { data, error: queryErr } = await sb
          .from("resources")
          .select("*")
          .eq("published", true)
          .order("downloads_count", { ascending: false })
          .limit(50);
        if (ignore) return;
        if (queryErr) throw queryErr;
        setResources(data ?? []);
      } catch (e) {
        if (!ignore) {
          setError(e instanceof Error ? e.message : "Could not load popular downloads.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [user]);

  async function download(r: Resource) {
    setDownloading(r.id);
    try {
      const res = await fetch(`/api/resource-download?id=${r.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Download failed");
      const a = document.createElement("a");
      a.href = data.url;
      a.target = "_blank";
      a.rel = "noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Download failed");
    } finally {
      setDownloading(null);
    }
  }

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner />
      </div>
    );
  }

  if (isGuest || !user) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="p-8 text-center">
          <Icon name="download" size={40} className="mx-auto text-brand" />
          <h1 className="mt-4 text-2xl font-extrabold text-ink">Popular Downloads</h1>
          <p className="mt-2 text-sm text-inksoft">
            Sign in to download top-rated study notes and sample papers.
          </p>
          <Button className="mt-5" onClick={() => router.push("/login")}>
            Sign in
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Popular Downloads</h1>
        <p className="mt-1 text-sm text-inksoft">
          Top 50 most downloaded resources from Padhaku Corner. Tap download to save.
        </p>
      </div>

      {error ? (
        <Alert tone="error">
          <span>{error}</span>
        </Alert>
      ) : resources.length === 0 ? (
        <EmptyState icon="download" title="No files yet" subtitle="Resources you browse will appear here." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {resources.map((r) => (
            <Card key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-faint text-brand">
                  <Icon name="document" size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{r.title}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <p className="truncate text-xs text-inksoft">
                      Class {r.class_level} · {r.subject || "General"}
                    </p>
                    <Badge tone="neutral">{r.downloads_count} ⬇</Badge>
                  </div>
                </div>
              </div>
              <Button size="sm" variant="outline" className="w-full sm:w-auto" onClick={() => download(r)} loading={downloading === r.id} icon="download">
                Download
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
