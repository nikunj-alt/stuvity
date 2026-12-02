"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import { Button, Card, SectionTitle, Spinner, cx } from "@/components/ui";
import {
  ROUTES,
  TELEGRAM_URL,
  TELEGRAM_HANDLE,
} from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";

type Session = Database["stuvity"]["Tables"]["study_sessions"]["Row"];
type Quote = Database["stuvity"]["Tables"]["daily_quotes"]["Row"];
type Resource = Database["stuvity"]["Tables"]["resources"]["Row"];
type Progress = Database["stuvity"]["Tables"]["study_progress"]["Row"];

const QUICK_LINKS = [
  { href: ROUTES.gyani, label: "Gyani Baba", icon: "bot", desc: "AI personal tutor", tone: "from-brand to-brand-strong" },
  { href: ROUTES.pandit, label: "Punctual Pandit", icon: "calendar", desc: "Smart study planner", tone: "from-positive to-positive-strong" },
  { href: ROUTES.library, label: "Padhaku Corner", icon: "library", desc: "Digital library", tone: "from-accent to-secondary" },
  { href: ROUTES.chillama, label: "Chillama", icon: "gamepad", desc: "Break zone", tone: "from-brand-soft to-brand-strong" },
] as const;

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Burning the midnight oil";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function HomePage() {
  const { profile, isGuest, user } = useAuth();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [telegramOpen, setTelegramOpen] = useState(false);

  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let ignore = false;
    (async () => {
      try {
        // Quote
        const { data: quotes } = await supabase
          .from("daily_quotes")
          .select("*")
          .eq("active", true)
          .limit(60);
        if (ignore) return;
        if (quotes?.length) {
          const dayIndex = Math.floor(Date.now() / 86400000);
          setQuote(quotes[dayIndex % quotes.length]);
        }

        // Library (latest)
        const { data: res } = await supabase
          .from("resources")
          .select("*")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(4);
        if (ignore) return;
        setResources(res ?? []);

        // Personal data (only when authenticated)
        if (user) {
          const { data: sess } = await supabase
            .from("study_sessions")
            .select("*")
            .eq("session_date", todayKey)
            .order("start_time", { ascending: true });
          if (ignore) return;
          setSessions(sess ?? []);

          const { data: prog } = await supabase
            .from("study_progress")
            .select("*")
            .eq("user_id", user.id)
            .eq("progress_date", todayKey)
            .maybeSingle();
          if (ignore) return;
          setProgress(prog ?? null);
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [user, todayKey]);

  const completedToday = sessions.filter((s) => s.status === "completed").length;
  const pct = sessions.length
    ? Math.round((completedToday / sessions.length) * 100)
    : progress
      ? Math.min(100, Math.round((progress.sessions_completed / Math.max(1, progress.sessions_planned)) * 100))
      : 0;

  const displayName = profile?.full_name || user?.user_metadata?.full_name || "there";

  return (
    <div className="space-y-8">
      {/* Hero / greeting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">{greeting()} 👋</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-ink">
            {isGuest ? "Welcome to StuVity" : displayName}
          </h1>
          <p className="mt-1 text-sm text-inksoft">
            {DAYS[today.getDay()]}, {MONTHS[today.getMonth()]} {today.getDate()}, {today.getFullYear()}
            {profile?.class_level ? ` · Class ${profile.class_level}` : ""}
            {profile?.class_level && profile.class_level >= 11 && profile.stream ? ` · ${profile.stream}` : ""}
            {isGuest ? " · Guest demo" : ""}
          </p>
        </div>
        {!isGuest && (
          <Link href={ROUTES.pandit}>
            <Button variant="outline" icon="calendar" size="sm">
              Manage timetable
            </Button>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="grid place-items-center py-20">
          <Spinner />
        </div>
      ) : (
        <>
          {/* Daily quote */}
          {quote && (
            <Card glass className="border-l-4 border-l-accent p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-accent">
                  <Icon name="quote" size={22} />
                </span>
                <div>
                  <p className="font-display text-base font-medium italic text-ink">“{quote.text}”</p>
                  {quote.author ? <p className="mt-1 text-sm text-inksoft">— {quote.author}</p> : null}
                </div>
              </div>
            </Card>
          )}

          {/* Progress cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card glow className="sv-stagger p-4" style={{ "--stagger-index": 0 } as React.CSSProperties}>
              <p className="text-xs font-medium uppercase tracking-wide text-inksoft">Today&apos;s progress</p>
              <div className="mt-2 flex items-end gap-2">
                <span className="text-2xl font-extrabold text-ink">{pct}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
                <div
                  className="sv-gradient-flow h-full rounded-full bg-gradient-to-r from-brand via-brand-soft to-positive transition-all duration-700 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Card>
            <Card glow className="sv-stagger p-4" style={{ "--stagger-index": 1 } as React.CSSProperties}>
              <p className="text-xs font-medium uppercase tracking-wide text-inksoft">Sessions</p>
              <p className="mt-2 text-2xl font-extrabold text-ink">
                {completedToday}<span className="text-sm font-medium text-inksoft">/{sessions.length}</span>
              </p>
              <p className="mt-1 text-xs text-inksoft">completed today</p>
            </Card>
            <Card glow className="sv-stagger p-4" style={{ "--stagger-index": 2 } as React.CSSProperties}>
              <p className="text-xs font-medium uppercase tracking-wide text-inksoft">Streak</p>
              <p className="mt-2 text-2xl font-extrabold text-ink">
                {progress?.streak ?? 0}<span className="text-sm font-medium text-inksoft"> days</span>
              </p>
              <p className="mt-1 text-xs text-inksoft">keep it going 🔥</p>
            </Card>
            <Card glow className="sv-stagger p-4" style={{ "--stagger-index": 3 } as React.CSSProperties}>
              <p className="text-xs font-medium uppercase tracking-wide text-inksoft">Study time today</p>
              <p className="mt-2 text-2xl font-extrabold text-ink">
                {progress?.total_minutes ?? 0}<span className="text-sm font-medium text-inksoft"> min</span>
              </p>
              <p className="mt-1 text-xs text-inksoft">planned &amp; logged</p>
            </Card>
          </div>

          {/* Today's timetable */}
          <section>
            <SectionTitle title="Today's timetable" subtitle={sessions.length ? `${sessions.length} session(s) planned` : "No sessions yet"} />
            {sessions.length === 0 ? (
              <Card className="p-5 text-center">
                <p className="text-sm text-inksoft">
                  {isGuest ? "Guests don't store personal timetables. Sign in to create one." : "Plan your first study session — it takes 30 seconds."}
                </p>
                {!isGuest && (
                  <Link href={ROUTES.pandit}>
                    <Button className="mt-3" size="sm" icon="plus">
                      Add sessions
                    </Button>
                  </Link>
                )}
              </Card>
            ) : (
              <div className="space-y-2">
                {sessions.map((s) => (
                  <Card key={s.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={cx(
                          "grid h-9 w-9 place-items-center rounded-lg",
                          s.status === "completed" ? "bg-positive/15 text-positive" : "bg-brand-faint text-brand"
                        )}
                      >
                        <Icon name={s.status === "completed" ? "check" : "clock"} size={17} />
                      </span>
                      <div>
                        <p className="font-semibold text-ink">{s.title}</p>
                        <p className="text-xs text-inksoft">
                          {s.subject || "General"} · {s.status}
                        </p>
                      </div>
                    </div>
                    {s.start_time && (
                      <span className="text-sm font-medium text-inksoft">{s.start_time.slice(0, 5)}</span>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Quick access */}
          <section>
            <SectionTitle title="Quick access" subtitle="Your favourite modules" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_LINKS.map((q, idx) => (
                <Link key={q.href} href={q.href} style={{ "--stagger-index": idx } as React.CSSProperties} className="sv-stagger block">
                  <Card glow className="group p-5">
                    <span
                      className={cx(
                        "inline-grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3",
                        q.tone
                      )}
                    >
                      <Icon name={q.icon} size={20} />
                    </span>
                    <p className="mt-3 font-bold text-ink transition-colors group-hover:text-brand">{q.label}</p>
                    <p className="text-xs text-inksoft">{q.desc}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent resources */}
          <section>
            <SectionTitle
              title="Recently added resources"
              subtitle="From Padhaku Corner"
              action={
                <Link href={ROUTES.library} className="text-sm font-medium text-brand hover:underline">
                  Browse library →
                </Link>
              }
            />
            {resources.length === 0 ? (
              <Card className="p-5 text-center text-sm text-inksoft">
                No resources published yet. Check back soon!
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {resources.map((r) => (
                  <Card key={r.id} className="flex items-center gap-3 p-4">
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-accent-soft text-accent">
                      <Icon name="download" size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{r.title}</p>
                      <p className="truncate text-xs text-inksoft">
                        Class {r.class_level} · {r.subject} · {r.resource_type}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Telegram popup */}
      {telegramOpen && (
        <div className="fixed bottom-5 right-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm">
          <Card className="p-5 shadow-lifted sv-pop">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white">
                  <Icon name="telegram" size={18} />
                </span>
                <p className="font-bold text-ink">StuVity Community</p>
              </div>
              <button onClick={() => setTelegramOpen(false)} aria-label="Dismiss" className="text-inksoft hover:text-ink">
                <Icon name="x" size={18} />
              </button>
            </div>
            <p className="mt-2 text-sm text-inksoft">
              Join {TELEGRAM_HANDLE} for daily tips, study groups and announcements.
            </p>
            <a href={TELEGRAM_URL} target="_blank" rel="noreferrer">
              <Button className="mt-3 w-full" variant="outline" icon="external">
                Open Telegram
              </Button>
            </a>
            <Button variant="ghost" size="sm" className="mt-1 w-full" onClick={() => setTelegramOpen(false)}>
              Maybe later
            </Button>
          </Card>
        </div>
      )}
      {!telegramOpen && (
        <button
          onClick={() => setTelegramOpen(true)}
          className="fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-full bg-brand text-white shadow-clay-lg transition-transform hover:scale-105 active:translate-y-[2px]"
          aria-label="Open Telegram community"
        >
          <Icon name="telegram" size={22} />
        </button>
      )}
    </div>
  );
}
