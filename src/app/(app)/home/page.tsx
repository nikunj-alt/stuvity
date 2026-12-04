"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { Badge, Card, SectionTitle, Skeleton, cx } from "@/components/ui";
import { ROUTES, TELEGRAM_URL, TELEGRAM_HANDLE } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";

type Session = Database["stuvity"]["Tables"]["study_sessions"]["Row"];
type Quote = Database["stuvity"]["Tables"]["daily_quotes"]["Row"];
type Resource = Database["stuvity"]["Tables"]["resources"]["Row"];
type Progress = Database["stuvity"]["Tables"]["study_progress"]["Row"];

const QUICK_LINKS = [
  { href: ROUTES.gyani, label: "Gyani Baba", icon: "bot", desc: "Personal AI tutor across 5 study modes" },
  { href: ROUTES.pandit, label: "Punctual Pandit", icon: "calendar", desc: "Conflict-free 7-day timetable builder" },
  { href: ROUTES.library, label: "Padhaku Corner", icon: "library", desc: "Board notes, worksheets & sample papers" },
  { href: ROUTES.chillama, label: "Chillama", icon: "gamepad", desc: "Mindful movies & anime break lounge" },
] as const;

function greetingForHour(h: number): string {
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
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-56 lg:col-span-7" />
        <Skeleton className="h-56 lg:col-span-5" />
      </div>
    </div>
  );
}

const emptySubscribe = () => () => {};
const getTodayKey = () => new Date().toISOString().slice(0, 10);
const getCurrentHour = () => new Date().getHours();

export default function HomePage() {
  const { profile, isGuest, user } = useAuth();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [telegramOpen, setTelegramOpen] = useState(false);

  const todayKey = useSyncExternalStore(emptySubscribe, getTodayKey, () => "");
  const currentHour = useSyncExternalStore(emptySubscribe, getCurrentHour, () => -1);
  const today = todayKey ? new Date(`${todayKey}T12:00:00`) : null;

  useEffect(() => {
    if (!supabase || !todayKey) return;
    const sb = supabase;

    let ignore = false;
    (async () => {
      try {
        const { data: quotes } = await sb
          .from("daily_quotes")
          .select("*")
          .eq("active", true)
          .limit(60);
        if (ignore) return;
        if (quotes?.length) {
          const dayIndex = Math.floor(Date.now() / 86400000);
          setQuote(quotes[dayIndex % quotes.length]);
        }

        const { data: res } = await sb
          .from("resources")
          .select("*")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(4);
        if (ignore) return;
        setResources(res ?? []);

        if (user) {
          const { data: sess } = await sb
            .from("study_sessions")
            .select("*")
            .eq("session_date", todayKey)
            .order("start_time", { ascending: true });
          if (ignore) return;
          setSessions(sess ?? []);

          const { data: prog } = await sb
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

  const displayName = profile?.full_name || user?.user_metadata?.full_name || "Student";

  return (
    <div className="space-y-12">
      {/* EcoBrew-style Atmospheric Editorial Hero Card */}
      <section className="relative isolate overflow-hidden rounded-3xl shadow-natural">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/backdrops/home.jpg"
            alt="StuVity twilight study desk"
            fill
            priority
            className="object-cover object-center scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101D17] via-[#101D17]/70 to-[#101D17]/40" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101D17]/85 via-transparent to-[#101D17]/60" />
        </div>

        <div className="relative z-10 grid items-center gap-6 sm:gap-8 p-5 sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:p-12">
          <div className="min-w-0">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-emerald-200 backdrop-blur-md">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 animate-pulse" />
              <span className="truncate">
                {today && currentHour >= 0
                  ? `${greetingForHour(currentHour)} · ${DAYS[today.getDay()]}, ${MONTHS[today.getMonth()]} ${today.getDate()}`
                  : "Study Studio · Today"}
              </span>
            </div>

            <div className="mt-5 space-y-1">
              <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-none break-words">
                {isGuest ? "WELCOME" : displayName.toUpperCase()}
              </h1>
              <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3">
                <span className="font-serif text-3xl sm:text-5xl italic font-normal text-amber-200 leading-none">
                  Study calmly
                </span>
                <span className="font-display text-base sm:text-lg font-light text-white/85">
                  {profile?.class_level ? `· Class ${profile.class_level}` : ""}
                  {profile?.class_level && profile.class_level >= 11 && profile.stream ? ` · ${profile.stream}` : ""}
                </span>
              </div>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-200 sm:text-base">
              Keep your daily rhythm simple: ask Gyani Baba when a concept feels foggy, track your
              scheduled blocks, and review curated notes before tests.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={ROUTES.gyani}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#101D17] shadow-natural transition-all hover:bg-stone-100 hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>Ask Gyani Baba</span>
                <Icon name="arrowRight" size={15} />
              </Link>
              {!isGuest && (
                <Link
                  href={ROUTES.pandit}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20"
                >
                  <Icon name="calendar" size={15} />
                  <span>Manage timetable</span>
                </Link>
              )}
            </div>
          </div>

          {/* Right Hero Card: Today's Study Snapshot */}
          <div className="glass-strong rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-tea-ink">
                  Daily Pulse
                </p>
                <p className="font-display text-lg font-semibold text-ink">
                  Today&apos;s Progress
                </p>
              </div>
              <span className="font-mono text-2xl font-bold tabular-nums text-leaf-deep">
                {pct}%
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-kraft-dark">
              <div
                className="h-full rounded-full bg-leaf-deep transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-2.5">
              <div className="min-w-0 rounded-xl border border-leaf-deep/10 bg-white/60 dark:bg-white/5 p-2.5 sm:p-3">
                <p className="truncate text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-tea-ink">
                  Sessions
                </p>
                <p className="mt-1 font-mono text-sm sm:text-base font-bold tabular-nums text-ink">
                  {completedToday}/{sessions.length}
                </p>
              </div>
              <div className="min-w-0 rounded-xl border border-leaf-deep/10 bg-white/60 dark:bg-white/5 p-2.5 sm:p-3">
                <p className="truncate text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-tea-ink">
                  Streak
                </p>
                <p className="mt-1 font-mono text-sm sm:text-base font-bold tabular-nums text-ink">
                  {progress?.streak ?? 0}d
                </p>
              </div>
              <div className="min-w-0 rounded-xl border border-leaf-deep/10 bg-white/60 dark:bg-white/5 p-2.5 sm:p-3">
                <p className="truncate text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-tea-ink">
                  Minutes
                </p>
                <p className="mt-1 font-mono text-sm sm:text-base font-bold tabular-nums text-ink">
                  {progress?.total_minutes ?? 0}m
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <HomeSkeleton />
      ) : (
        <>
          {/* Timetable + Daily Quote Editorial Grid */}
          <div className="grid gap-8 lg:grid-cols-12">
            <section className="lg:col-span-7">
              <SectionTitle
                eyebrow="Schedule"
                title="Today's timetable"
                subtitle={sessions.length ? `${sessions.length} session(s) planned` : "No sessions planned yet"}
              />
              {sessions.length === 0 ? (
                <Card className="p-6 text-center">
                  <p className="text-sm text-moss">
                    {isGuest
                      ? "Guest mode does not store personal timetables. Sign in to create one."
                      : "Plan your first study session — it takes 30 seconds."}
                  </p>
                  {!isGuest && (
                    <Link
                      href={ROUTES.pandit}
                      className="mt-4 inline-flex h-10 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full bg-leaf-deep px-4 text-sm font-medium text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-sprout-dark hover:shadow-natural active:scale-[0.98]"
                    >
                      <Icon name="plus" size={16} />
                      Add sessions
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
                            "grid h-9 w-9 place-items-center rounded-xl",
                            s.status === "completed"
                              ? "bg-emerald-500/15 text-leaf-deep"
                              : "bg-leaf-deep/10 text-leaf-deep"
                          )}
                        >
                          <Icon name={s.status === "completed" ? "check" : "clock"} size={16} />
                        </span>
                        <div>
                          <p className="font-medium text-ink">{s.title}</p>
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

            <section className="lg:col-span-5">
              <SectionTitle eyebrow="Reflection" title="Daily note" subtitle="A quiet thought before you begin" />
              {quote ? (
                <Card glass className="border-l-4 border-l-tea p-6">
                  <Icon name="quote" size={20} className="text-tea-ink" />
                  <p className="mt-3 font-serif text-xl italic leading-relaxed text-ink">
                    “{quote.text}”
                  </p>
                  {quote.author ? (
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-moss">
                      — {quote.author}
                    </p>
                  ) : null}
                </Card>
              ) : (
                <Card glass className="border-l-4 border-l-tea p-6">
                  <p className="font-serif text-xl italic leading-relaxed text-ink">
                    “Small daily discipline beats occasional marathons.”
                  </p>
                </Card>
              )}
            </section>
          </div>

          {/* Quick Access Tools */}
          <Reveal>
            <section>
              <SectionTitle
                eyebrow="Workspace"
                title="Everything you need"
                subtitle="Four focused tools designed for daily student clarity"
              />
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {QUICK_LINKS.map((q, idx) => (
                  <Link
                    key={q.href}
                    href={q.href}
                    style={{ "--stagger-index": idx } as React.CSSProperties}
                    className="sv-stagger group block cursor-pointer"
                  >
                    <Card glow className="h-full p-5">
                      <div className="flex items-start justify-between">
                        <span className="inline-grid h-11 w-11 place-items-center rounded-xl bg-leaf-deep/10 text-leaf-deep transition-colors group-hover:bg-leaf-deep group-hover:text-white">
                          <Icon name={q.icon} size={20} />
                        </span>
                        <Icon
                          name="arrowRight"
                          size={15}
                          className="text-tea-ink opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
                        />
                      </div>
                      <p className="mt-4 font-display text-lg font-semibold text-ink group-hover:text-leaf-deep">
                        {q.label}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-moss">{q.desc}</p>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          </Reveal>

          {/* Recent Resources */}
          <Reveal delay={90}>
            <section>
              <SectionTitle
                eyebrow="Library"
                title="Recently added notes"
                subtitle="Fresh study material from Padhaku Corner"
                action={
                  <Link href={ROUTES.library} className="text-sm font-medium text-leaf-deep hover:text-tea-ink hover:underline">
                    Browse library →
                  </Link>
                }
              />
              {resources.length === 0 ? (
                <Card className="p-6 text-center text-sm text-moss">
                  No resources published yet. Check back soon!
                </Card>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {resources.map((r) => (
                    <Card key={r.id} glow className="flex items-center gap-3.5 p-4">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tea/15 text-tea-ink">
                        <Icon name="download" size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{r.title}</p>
                        <p className="truncate text-xs text-inksoft">
                          Class {r.class_level} · {r.subject} · {r.resource_type}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </Reveal>
        </>
      )}

      {/* Telegram Community Floating Action */}
      {telegramOpen && (
        <div className="fixed bottom-24 right-4 md:bottom-5 md:right-5 z-40 w-[calc(100vw-2rem)] max-w-sm">
          <Card glass className="sv-pop p-5 shadow-natural">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-leaf-deep text-white">
                  <Icon name="telegram" size={17} />
                </span>
                <p className="font-display font-semibold text-ink">StuVity Community</p>
              </div>
              <button
                onClick={() => setTelegramOpen(false)}
                aria-label="Dismiss"
                className="cursor-pointer text-inksoft hover:text-ink"
              >
                <Icon name="x" size={18} />
              </button>
            </div>
            <p className="mt-2 text-sm text-moss">
              Join {TELEGRAM_HANDLE} for daily revision prompts and study groups.
            </p>
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex h-11 w-full cursor-pointer select-none items-center justify-center gap-2 rounded-full border border-leaf-deep/30 bg-white/50 px-6 text-sm font-medium text-leaf-deep transition-all duration-300 hover:border-tea-ink hover:bg-white/80 hover:text-tea-ink active:scale-[0.98] dark:bg-white/5 dark:text-ink dark:hover:bg-white/10"
            >
              <Icon name="external" size={16} />
              Open Telegram
            </a>
          </Card>
        </div>
      )}
      {!telegramOpen && (
        <button
          onClick={() => setTelegramOpen(true)}
          className="fixed bottom-24 right-4 md:bottom-5 md:right-5 z-40 grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-leaf-deep text-white shadow-natural transition-transform hover:scale-105"
          aria-label="Open Telegram community"
        >
          <Icon name="telegram" size={20} />
        </button>
      )}
    </div>
  );
}
