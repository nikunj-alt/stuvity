"use client";

import { useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { Icon } from "@/components/icons";
import { Button, Card, Input, Select, Badge, Skeleton, Alert } from "@/components/ui";
import { CLASSES, RESOURCE_TYPES, RESOURCE_TYPE_LABELS, SUBJECTS_BY_CLASS } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";

type Resource = Database["stuvity"]["Tables"]["resources"]["Row"];

export default function PadhakuCornerPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);
  const [preview, setPreview] = useState<Resource | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreview(null);
    };
    if (preview) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview]);

  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;

    let ignore = false;
    (async () => {
      try {
        setError(null);
        let q = sb.from("resources").select("*").eq("published", true);
        if (classFilter) q = q.eq("class_level", Number(classFilter));
        if (subjectFilter) q = q.eq("subject", subjectFilter);
        if (typeFilter) q = q.eq("resource_type", typeFilter);
        if (search) q = q.ilike("title", `%${search}%`);
        q = q.order("created_at", { ascending: false });
        const { data, error: queryErr } = await q;
        if (ignore) return;
        if (queryErr) throw queryErr;
        setResources(data ?? []);
      } catch (e) {
        if (!ignore) {
          setError(e instanceof Error ? e.message : "Could not load library resources.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [classFilter, subjectFilter, typeFilter, search]);

  async function download(r: Resource) {
    setDownloading(r.id);
    try {
      const res = await fetch(`/api/resource-download?id=${r.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Download failed");
      // If it's a PDF, open in a new tab (preview); otherwise anchor-click.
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

  const subjects = useMemo(() => {
    const cls = Number(classFilter);
    if (cls >= 11) {
      return Object.values(SUBJECTS_BY_CLASS).flat();
    }
    return SUBJECTS_BY_CLASS.core;
  }, [classFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Padhaku Corner</h1>
        <p className="mt-1 text-sm text-inksoft">Browse notes, worksheets and sample papers.</p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input icon="search" placeholder="Search resources…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All classes</option>
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </Select>
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All types</option>
            {RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {RESOURCE_TYPE_LABELS[t] ?? t}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <Alert tone="error">
          <span>{error}</span>
        </Alert>
      ) : resources.length === 0 ? (
        <Card className="p-10 text-center text-sm text-inksoft">
          No resources match your filters.
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((r, idx) => (
            <Card
              key={r.id}
              glow
              style={{ "--stagger-index": idx } as React.CSSProperties}
              className="sv-stagger flex flex-col p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-faint text-brand dark:text-brand-soft">
                  <Icon name="document" size={18} />
                </span>
                <Badge tone="neutral">{r.resource_type}</Badge>
              </div>
              <h3 className="mt-3 font-bold text-ink">{r.title}</h3>
              <p className="mt-1 flex-1 text-sm text-inksoft">{r.description || "No description."}</p>
              <p className="mt-2 text-xs text-inksoft">
                Class {r.class_level} · {r.subject || "General"}
                {r.chapter ? ` · ${r.chapter}` : ""}
              </p>
              <div className="mt-4 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => setPreview(r)}
                  icon="book"
                >
                  Preview
                </Button>
                <Button size="sm" onClick={() => download(r)} loading={downloading === r.id} icon="download" className="flex-1">
                  Download
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Preview modal */}
      {preview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setPreview(null)}
        >
          <div className="sv-pop w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <Card className="p-6 shadow-clay-lg">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="preview-modal-title" className="text-lg font-bold text-ink">{preview.title}</h3>
                  <p className="text-sm text-inksoft">
                    Class {preview.class_level} · {preview.subject || "General"}
                  </p>
                </div>
                <button onClick={() => setPreview(null)} aria-label="Close" className="cursor-pointer text-inksoft hover:text-ink">
                  <Icon name="x" size={20} />
                </button>
              </div>
              <p className="mt-3 text-sm text-inksoft">
                {preview.description || "No description available for this resource."}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button onClick={() => { download(preview); setPreview(null); }} loading={downloading === preview.id} icon="download">
                  Download file
                </Button>
                <Button variant="outline" onClick={() => setPreview(null)}>
                  Close
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
