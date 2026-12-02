"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import { Badge, Button, Card, DualCta, SectionTitle, Skeleton, cx } from "@/components/ui";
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
  { href: ROUTES.library, label: "Padhaku Corner", icon: "library", desc: "Digital library", tone: "from-accent to-brand" },
  { href: ROUTES.chillama, label: "Chillama", icon: "gamepad", desc: "Break zone", tone: "from-brand-soft to-accent" },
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

function HomeSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-56 rounded-2xl lg:col-span-7" />
        <Skeleton className="h-56 rounded-2xl lg:col-span-5" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    </div>
  );
}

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

        const { data: res } = await supabase
          .from("resources")
          .select("*")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(4);
        if (ignore) return;
        setResources(res ?? []);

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
      {/* Pro Max Hero Banner */}
      <Card glass className="relative overflow-hidden p-6 sm:p-7">
        <div className="sv-aurora-1 pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand-faint px-3 py-1 text-xs font-semibold text-brand dark:text-brand-soft">
              <Icon name="sparkles" size={13} />
              <span>{greeting()}</span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {isGuest ? "Welcome to StuVity" : displayName}
            </h1>
            <p className="mt-1.5 text-sm text-inksoft">
              {DAYS[today.getDay()]}, {MONTHS[today.getMonth()]} {today.getDate()}, {today.getFullYear()}
              {profile?.class_level ? ` · Class ${profile.class_level}` : ""}
              {profile?.class_level && profile.class_level >= 11 && profile.stream ? ` · ${profile.stream}` : ""}
              {isGuest ? " · Guest demo" : ""}
            </p>
          </div>
          <DualCta
            primary={
              <Link href={ROUTES.gyani}>
                <Button variant="gradient" icon="bot" size="md">
                  Ask Gyani Baba
                </Button>
              </Link>
            }
            secondary={
              !isGuest ? (
                <Link href={ROUTES.pandit}>
                  <Button variant="outline" icon="calendar" size="md">
                    Manage timetable
                  </Button>
                </Link>
              ) : null
            }
          />
        </div>
      </Card>

      {loading ? (
        <HomeSkeleton />
      ) : (
        <>
          {/* Bento KPI row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card glow className="sv-stagger p-5" style={{ "--stagger-index": 0 } as React.CSSProperties}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-inksoft">Today&apos;s progress</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-faint text-brand dark:text-brand-soft">
                  <Icon name="target" size={16} />
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-ink">{pct}%</p>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-line">
                <div
                  className="sv-gradient-flow h-full rounded-full bg-gradient-to-r from-brand via-brand-soft to-positive transition-all duration-700 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Card>

            <Card glow className="sv-stagger p-5" style={{ "--stagger-index": 1 } as React.CSSProperties}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-inksoft">Sessions</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500/15 text-positive">
                  <Icon name="checkCircle" size={16} />
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-ink">
                {completedToday}
                <span className="text-sm font-medium text-inksoft">/{sessions.length}</span>
              </p>
              <p className="mt-1 text-xs text-inksoft">completed today</p>
            </Card>

            <Card glow className="sv-stagger p-5" style={{ "--stagger-index": 2 } as React.CSSProperties}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-inksoft">Streak</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent">
                  <Icon name="flame" size={16} />
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-ink">
                {progress?.streak ?? 0}
                <span className="font-sans text-sm font-medium text-inksoft"> days</span>
              </p>
              <p className="mt-1 text-xs text-inksoft">consistency builds mastery</p>
            </Card>

            <Card glow className="sv-stagger p-5" style={{ "--stagger-index": 3 } as React.CSSProperties}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-inksoft">Study time</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-faint text-brand dark:text-brand-soft">
                  <Icon name="clock" size={16} />
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-ink">
                {progress?.total_minutes ?? 0}
                <span className="font-sans text-sm font-medium text-inksoft"> min</span>
              </p>
              <p className="mt-1 text-xs text-inksoft">planned &amp; logged</p>
            </Card>
          </div>

          {/* Asymmetric Bento row: Timetable + Daily Quote Spotlight */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7">
              <SectionTitle
                title="Today's timetable"
                subtitle={sessions.length ? `${sessions.length} session(s) planned` : "No sessions yet"}
              />
              {sessions.length === 0 ? (
                <Card className="p-6 text-center">
                  <p className="text-sm text-inksoft">
                    {isGuest
                      ? "Guests don't store personal timetables. Sign in to create one."
                      : "Plan your first study session — it takes 30 seconds."}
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
                <div className="space-y-2.5">
                  {sessions.map((s) => (
                    <Card key={s.id} glow className="flex items-center justify-between gap-3 p-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={cx(
                            "grid h-9 w-9 place-items-center rounded-lg",
                            s.status === "completed" ? "bg-positive/15 text-positive" : "bg-brand-faint text-brand dark:text-brand-soft"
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
                        <Badge tone="neutral" className="font-mono tabular-nums">
                          {s.start_time.slice(0, 5)}
                        </Badge>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 space-y-4">
              <SectionTitle title="Daily inspiration" subtitle="Stay grounded & curious" />
              {quote ? (
                <Card glass className="border-l-4 border-l-accent p-6">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 text-accent">
                      <Icon name="quote" size={22} />
                    </span>
                    <div>
                      <p className="font-display text-lg font-medium italic leading-relaxed text-ink">
                        “{quote.text}”
                      </p>
                      {quote.author ? (
                        <p className="mt-2 text-sm font-medium text-inksoft">— {quote.author}</p>
                      ) : null}
                    </div>
                  </div>
                </Card>
              ) : (
                <Card glass className="p-6 text-sm text-inksoft">
                  Focus on one chapter at a time — consistency compounds faster than intensity.
                </Card>
              )}
            </section>
          </div>

          {/* Quick access */}
          <section>
            <SectionTitle title="Quick access" subtitle="Your study modules" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_LINKS.map((q, idx) => (
                <Link
                  key={q.href}
                  href={q.href}
                  style={{ "--stagger-index": idx } as React.CSSProperties}
                  className="sv-stagger block cursor-pointer"
                >
                  <Card glow className="group p-5">
                    <div className="flex items-start justify-between">
                      <span
                        className={cx(
                          "inline-grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3",
                          q.tone
                        )}
                      >
                        <Icon name={q.icon} size={20} />
                      </span>
                      <Icon
                        name="arrowRight"
                        size={16}
                        className="text-inksoft opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                      />
                    </div>
                    <p className="mt-3 font-bold text-ink transition-colors group-hover:text-brand dark:group-hover:text-brand-soft">
                      {q.label}
                    </p>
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
                <Link href={ROUTES.library} className="text-sm font-semibold text-brand hover:underline dark:text-brand-soft">
                  Browse library →
                </Link>
              }
            />
            {resources.length === 0 ? (
              <Card className="p-6 text-center text-sm text-inksoft">
                No resources published yet. Check back soon!
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {resources.map((r) => (
                  <Card key={r.id} glow className="flex items-center gap-3 p-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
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
          <Card className="sv-pop p-5 shadow-lifted">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white">
                  <Icon name="telegram" size={18} />
                </span>
                <p className="font-bold text-ink">StuVity Community</p>
              </div>
              <button
                onClick={() => setTelegramOpen(false)}
                aria-label="Dismiss"
                className="cursor-pointer text-inksoft hover:text-ink"
              >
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
          className="fixed bottom-5 right-5 z-40 grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-brand text-white shadow-clay-lg transition-transform hover:scale-105 active:translate-y-[2px]"
          aria-label="Open Telegram community"
        >
          <Icon name="telegram" size={22} />
        </button>
      )}
    </div>
  );
}
