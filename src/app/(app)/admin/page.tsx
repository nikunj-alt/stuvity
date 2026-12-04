"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, Input, Select, Textarea, Badge, Alert, Spinner, EmptyState, cx } from "@/components/ui";
import { Icon } from "@/components/icons";

type ResourceRow = {
  id: string;
  title: string;
  class_level?: number | null;
  subject?: string | null;
  resource_type?: string;
  downloads_count?: number;
  published: boolean;
};

type QuoteItem = {
  id: string;
  text: string;
  author?: string | null;
  category?: string | null;
  active: boolean;
};

type QuoteDraft = {
  id?: string | null;
  text?: string;
  author?: string | null;
  category?: string | null;
  active?: boolean;
};

type Announcement = {
  id: string;
  title: string;
  body?: string | null;
  published: boolean;
};

type AnnouncementDraft = {
  id?: string | null;
  title?: string;
  body?: string | null;
  published?: boolean;
};

type SupportTicket = {
  id: string;
  subject: string;
  name: string;
  email: string;
  category: string;
  status: string;
  message: string;
};

type AdminData = {
  stats: {
    totalStudents: number;
    classDistribution: Record<string, number>;
    streamDistribution: Record<string, number>;
    subscriptionDistribution: { free: number; pro: number };
    activePro: number;
    totalAiMessages: number;
    totalTokensIn: number;
    totalTokensOut: number;
    totalDownloads: number;
    publishedResources: number;
    totalResources: number;
    openSupport: number;
  };
  resources: ResourceRow[];
  support: SupportTicket[];
  quotes: QuoteItem[];
  announcements: Announcement[];
};

const TABS = [
  { id: "overview", label: "Overview", icon: "chart" },
  { id: "resources", label: "Resources", icon: "document" },
  { id: "quotes", label: "Quotes", icon: "quote" },
  { id: "announcements", label: "Announcements", icon: "bell" },
  { id: "support", label: "Support", icon: "mail" },
] as const;

export default function AdminPage() {
  const { isGuest, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview");
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stats");
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (!res.ok) {
        setError("Could not load admin data.");
        return;
      }
      const json = await res.json();
      setData(json);
    } catch {
      setError("Network error while loading admin data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/stats");
        if (ignore) return;
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        if (!res.ok) {
          setError("Could not load admin data.");
          return;
        }
        const json = await res.json();
        setData(json);
      } catch {
        if (!ignore) setError("Network error while loading admin data.");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  async function act(action: string, payload: Record<string, unknown> = {}) {
    setNotice(null);
    setError(null);
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Action failed.");
      return false;
    }
    await load();
    return true;
  }

  if (authLoading || loading) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner />
      </div>
    );
  }

  if (isGuest) {
    return <Forbidden message="Guests cannot access the admin dashboard. Sign in with an admin account." />;
  }

  if (forbidden) {
    return <Forbidden message="You don't have admin access." />;
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="p-6">
          {error && (
            <Alert tone="error">
              <span>{error}</span>
            </Alert>
          )}
          <Button
            className="mt-3"
            onClick={() => {
              setError(null);
              setLoading(true);
              load();
            }}
          >
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Admin</h1>
          <p className="mt-1 text-sm text-inksoft">Manage students, content, and support.</p>
        </div>
        {notice && <Alert tone="success" className="shrink-0"><span>{notice}</span></Alert>}
        {error && <Alert tone="error" className="shrink-0"><span>{error}</span></Alert>}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cx(
              "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              tab === t.id ? "border-brand bg-brand text-white" : "border-line text-inksoft hover:border-brand hover:text-brand"
            )}
          >
            <Icon name={t.icon} size={15} />
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && <Overview stats={data.stats} />}
      {tab === "resources" && <Resources data={data.resources} act={act} />}
      {tab === "quotes" && <Quotes data={data.quotes} act={act} />}
      {tab === "announcements" && <Announcements data={data.announcements} act={act} />}
      {tab === "support" && <Support data={data.support} act={act} />}
    </div>
  );
}

function Forbidden({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-md">
      <Card className="p-8 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-alert/10 text-alert">
          <Icon name="shield" size={26} />
        </div>
        <h1 className="text-xl font-extrabold text-ink">Access restricted</h1>
        <p className="mt-2 text-sm text-inksoft">{message}</p>
      </Card>
    </div>
  );
}

/* ------------------------------ Overview ------------------------------ */

function Overview({ stats }: { stats: AdminData["stats"] }) {
  const toneMap = {
    brand: "bg-brand/10 text-brand",
    positive: "bg-positive/10 text-positive",
    accent: "bg-accent/10 text-accent",
    alert: "bg-alert/10 text-alert",
  } as const;
  const cards = [
    { label: "Students", value: stats.totalStudents, icon: "users", tone: "brand" as const },
    { label: "Total downloads", value: stats.totalDownloads, icon: "download", tone: "positive" as const },
    { label: "AI messages", value: stats.totalAiMessages, icon: "bot", tone: "accent" as const },
    { label: "Open support", value: stats.openSupport, icon: "mail", tone: "alert" as const },
  ];
  const maxClass = Math.max(1, ...Object.values(stats.classDistribution));
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="p-5">
            <div className="flex items-center gap-3">
              <span className={cx("grid h-11 w-11 place-items-center rounded-xl", toneMap[c.tone])}>
                <Icon name={c.icon} size={20} />
              </span>
              <div>
                <p className="text-2xl font-extrabold text-ink">{c.value}</p>
                <p className="text-xs text-inksoft">{c.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <h3 className="mb-3 font-bold text-ink">Students by class</h3>
          {Object.keys(stats.classDistribution).length === 0 ? (
            <EmptyState title="No student data yet" />
          ) : (
            <div className="space-y-2">
              {Object.entries(stats.classDistribution)
                .sort((a, b) => Number(a[0]) - Number(b[0]))
                .map(([cls, count]) => (
                  <div key={cls} className="flex items-center gap-2 text-sm">
                    <span className="w-16 text-inksoft">Class {cls}</span>
                    <div className="h-2 flex-1 rounded-full bg-surface2">
                      <div className="h-2 rounded-full bg-brand" style={{ width: `${(count / maxClass) * 100}%` }} />
                    </div>
                    <span className="w-6 text-right font-semibold text-ink">{count}</span>
                  </div>
                ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 font-bold text-ink">Subscriptions</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-inksoft">Free</span>
              <span className="font-semibold text-ink">{stats.subscriptionDistribution.free}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-inksoft">Pro (total)</span>
              <span className="font-semibold text-ink">{stats.subscriptionDistribution.pro}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-inksoft">Pro active</span>
              <span className="font-semibold text-positive">{stats.activePro}</span>
            </div>
            <div className="mt-2 border-t border-line pt-2 text-xs text-inksoft">
              Resources: {stats.publishedResources} published / {stats.totalResources} total
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 font-bold text-ink">AI usage</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-inksoft">Tokens in</span>
              <span className="font-semibold text-ink">{stats.totalTokensIn}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-inksoft">Tokens out</span>
              <span className="font-semibold text-ink">{stats.totalTokensOut}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-inksoft">Messages</span>
              <span className="font-semibold text-ink">{stats.totalAiMessages}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------ Resources ------------------------------ */

function Resources({ data, act }: { data: ResourceRow[]; act: (a: string, p?: Record<string, unknown>) => Promise<boolean> }) {
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold text-ink">Resources ({data.length})</h3>
      </div>
      {data.length === 0 ? (
        <EmptyState title="No resources yet" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase text-inksoft">
                <th className="pb-2 pr-3">Title</th>
                <th className="pb-2 pr-3">Class</th>
                <th className="pb-2 pr-3">Subject</th>
                <th className="pb-2 pr-3">Type</th>
                <th className="pb-2 pr-3">Downloads</th>
                <th className="pb-2 pr-3">Status</th>
                <th className="pb-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-3 font-medium text-ink">{r.title}</td>
                  <td className="py-2.5 pr-3 text-inksoft">{r.class_level ? `Class ${r.class_level}` : "—"}</td>
                  <td className="py-2.5 pr-3 text-inksoft">{r.subject || "—"}</td>
                  <td className="py-2.5 pr-3 text-inksoft">{r.resource_type || "document"}</td>
                  <td className="py-2.5 pr-3 text-inksoft">{r.downloads_count}</td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={r.published ? "positive" : "neutral"}>{r.published ? "Published" : "Hidden"}</Badge>
                  </td>
                  <td className="py-2.5">
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => act("resource:toggle", { id: r.id, published: !r.published })}>
                        {r.published ? "Hide" : "Publish"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => act("resource:delete", { id: r.id })} aria-label={`Delete ${r.title}`}>
                        <Icon name="trash" size={15} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------ Quotes ------------------------------ */

function Quotes({ data, act }: { data: QuoteItem[]; act: (a: string, p?: Record<string, unknown>) => Promise<boolean> }) {
  const [editing, setEditing] = useState<QuoteDraft | null>(null);
  const [text, setText] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [active, setActive] = useState(true);

  function startNew() {
    setEditing({ id: null });
    setText("");
    setAuthor("");
    setCategory("");
    setActive(true);
  }

  function startEdit(q: QuoteItem) {
    setEditing(q);
    setText(q.text);
    setAuthor(q.author || "");
    setCategory(q.category || "");
    setActive(q.active);
  }

  async function save() {
    if (!text.trim()) return;
    if (editing?.id) {
      await act("quote:update", { id: editing.id, text, author, category, active });
    } else {
      await act("quote:create", { text, author, category, active });
    }
    setEditing(null);
  }

  return (
    <div className="space-y-4">
      {editing && (
        <Card className="p-5">
          <h3 className="mb-3 font-bold text-ink">{editing.id ? "Edit quote" : "New quote"}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Textarea label="Quote text" rows={2} value={text} onChange={(e) => setText(e.target.value)} />
            </div>
            <Input label="Author" value={author} onChange={(e) => setAuthor(e.target.value)} />
            <Input label="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
            <Select label="Status" value={active ? "true" : "false"} onChange={(e) => setActive(e.target.value === "true")}>
              <option value="true">Active (shown)</option>
              <option value="false">Inactive</option>
            </Select>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={save}>Save</Button>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-ink">Quotes ({data.length})</h3>
          <Button size="sm" onClick={startNew}>
            <Icon name="plus" size={15} /> <span className="ml-1">Add</span>
          </Button>
        </div>
        {data.length === 0 ? (
          <EmptyState title="No quotes yet" />
        ) : (
          <div className="space-y-2">
            {data.map((q) => (
              <div key={q.id} className="flex flex-col justify-between gap-3 rounded-lg bg-surface2/60 px-4 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{q.text}</p>
                  <p className="text-xs text-inksoft">{q.author || "Anonymous"} · {q.category || "general"}</p>
                </div>
                <div className="flex flex-wrap shrink-0 items-center gap-2">
                  <Badge tone={q.active ? "positive" : "neutral"}>{q.active ? "Active" : "Inactive"}</Badge>
                  <Button size="sm" variant="outline" onClick={() => startEdit(q)} aria-label="Edit quote">
                    <Icon name="edit" size={14} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => act("quote:delete", { id: q.id })} aria-label="Delete quote">
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------ Announcements ------------------------------ */

function Announcements({ data, act }: { data: Announcement[]; act: (a: string, p?: Record<string, unknown>) => Promise<boolean> }) {
  const [editing, setEditing] = useState<AnnouncementDraft | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [published, setPublished] = useState(true);

  function startNew() {
    setEditing({ id: null });
    setTitle("");
    setBody("");
    setPublished(true);
  }

  function startEdit(a: Announcement) {
    setEditing(a);
    setTitle(a.title);
    setBody(a.body || "");
    setPublished(a.published);
  }

  async function save() {
    if (!title.trim()) return;
    if (editing?.id) {
      await act("announcement:update", { id: editing.id, title, body, published });
    } else {
      await act("announcement:create", { title, body, published });
    }
    setEditing(null);
  }

  return (
    <div className="space-y-4">
      {editing && (
        <Card className="p-5">
          <h3 className="mb-3 font-bold text-ink">{editing.id ? "Edit announcement" : "New announcement"}</h3>
          <div className="grid gap-3">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea label="Body" rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
            <Select label="Status" value={published ? "true" : "false"} onChange={(e) => setPublished(e.target.value === "true")}>
              <option value="true">Published</option>
              <option value="false">Draft</option>
            </Select>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={save}>Save</Button>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-ink">Announcements ({data.length})</h3>
          <Button size="sm" onClick={startNew}>
            <Icon name="plus" size={15} /> <span className="ml-1">Add</span>
          </Button>
        </div>
        {data.length === 0 ? (
          <EmptyState title="No announcements yet" />
        ) : (
          <div className="space-y-2">
            {data.map((a) => (
              <div key={a.id} className="flex flex-col justify-between gap-3 rounded-lg bg-surface2/60 px-4 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{a.title}</p>
                  <p className="truncate text-xs text-inksoft">{a.body || ""}</p>
                </div>
                <div className="flex flex-wrap shrink-0 items-center gap-2">
                  <Badge tone={a.published ? "positive" : "neutral"}>{a.published ? "Published" : "Draft"}</Badge>
                  <Button size="sm" variant="outline" onClick={() => act("announcement:toggle", { id: a.id, published: !a.published })}>
                    {a.published ? "Unpublish" : "Publish"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => startEdit(a)} aria-label="Edit">
                    <Icon name="edit" size={14} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => act("announcement:delete", { id: a.id })} aria-label="Delete">
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------ Support ------------------------------ */

function Support({ data, act }: { data: SupportTicket[]; act: (a: string, p?: Record<string, unknown>) => Promise<boolean> }) {
  const open = data.filter((s) => s.status === "open");
  return (
    <Card className="p-5">
      <h3 className="mb-3 font-bold text-ink">Support requests ({open.length} open)</h3>
      {data.length === 0 ? (
        <EmptyState title="No support requests yet" />
      ) : (
        <div className="space-y-3">
          {data.map((s) => (
            <div key={s.id} className="rounded-lg bg-surface2/60 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-ink">{s.subject}</p>
                  <p className="text-xs text-inksoft">
                    {s.name} · {s.email} · {s.category}
                  </p>
                </div>
                <Badge tone={s.status === "open" ? "yellow" : s.status === "resolved" ? "positive" : "neutral"}>{s.status}</Badge>
              </div>
              <p className="mt-2 text-sm text-inksoft">{s.message}</p>
              <div className="mt-3 flex gap-2">
                {s.status !== "resolved" && (
                  <Button size="sm" variant="outline" onClick={() => act("support:status", { id: s.id, status: "resolved" })}>
                    Mark resolved
                  </Button>
                )}
                {s.status !== "closed" && (
                  <Button size="sm" variant="ghost" onClick={() => act("support:status", { id: s.id, status: "closed" })}>
                    Close
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
