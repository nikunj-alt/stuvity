"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import { Button, Card, Input, Select, Alert, Skeleton, cx } from "@/components/ui";
import { SUBJECTS_BY_CLASS } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";

type Session = Database["stuvity"]["Tables"]["study_sessions"]["Row"];

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Build the next 7 dates as local day keys (handles timezone via local date).
function nextWeekDates(): { key: string; label: string; date: Date }[] {
  const out: { key: string; label: string; date: Date }[] = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const localKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    out.push({ key: localKey, label: i === 0 ? "Today" : DAY_LABELS[d.getDay()], date: d });
  }
  return out;
}

export default function PanditPage() {
  const { user, profile, isGuest } = useAuth();
  const router = useRouter();
  const week = useMemo(() => nextWeekDates(), []);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(() => Boolean(isSupabaseConfigured && user));
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const [dateKey, setDateKey] = useState(week[0].key);
  const [startTime, setStartTime] = useState("16:00");
  const [endTime, setEndTime] = useState("17:00");
  const [targetType, setTargetType] = useState("new");

  // Generate state
  const [genPoints, setGenPoints] = useState("60");
  const [genStart, setGenStart] = useState("09:00");
  const [genEnd, setGenEnd] = useState("20:00");
  const [genBusy, setGenBusy] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const cls = (profile?.class_level ?? Number(user?.user_metadata?.class_level)) || 0;
  const stream = (profile?.stream as string) || (user?.user_metadata?.stream as string) || "";
  const subjectPool =
    cls >= 11 && stream && SUBJECTS_BY_CLASS[stream]
      ? SUBJECTS_BY_CLASS[stream]
      : SUBJECTS_BY_CLASS.core;

  const load = useCallback(async () => {
    if (!user || !supabase) {
      setLoading(false);
      return;
    }
    try {
      const { data, error: queryErr } = await supabase
        .from("study_sessions")
        .select("*")
        .eq("user_id", user.id)
        .gte("session_date", week[0].key)
        .lte("session_date", week[6].key)
        .order("session_date", { ascending: true })
        .order("start_time", { ascending: true });
      if (queryErr) throw queryErr;
      setSessions(data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your study timetable.");
    } finally {
      setLoading(false);
    }
  }, [user, week]);

  useEffect(() => {
    if (!user || !supabase) return;
    const sb = supabase;
    let ignore = false;
    (async () => {
      try {
        const { data, error: queryErr } = await sb
          .from("study_sessions")
          .select("*")
          .eq("user_id", user.id)
          .gte("session_date", week[0].key)
          .lte("session_date", week[6].key)
          .order("session_date", { ascending: true })
          .order("start_time", { ascending: true });
        if (ignore) return;
        if (queryErr) throw queryErr;
        setSessions(data ?? []);
      } catch (e) {
        if (!ignore) {
          setError(e instanceof Error ? e.message : "Could not load your study timetable.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [user, week]);

  // Auto-dismiss the delete confirmation if the user idles for a few seconds.
  useEffect(() => {
    if (!deleteConfirmId) return;
    const t = setTimeout(() => setDeleteConfirmId(null), 4000);
    return () => clearTimeout(t);
  }, [deleteConfirmId]);

  function minutesOf(t?: string | null) {
    if (!t) return null;
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  }

  function overlaps(a: { start?: string | null; end?: string | null }, b: { start?: string | null; end?: string | null }) {
    const as = minutesOf(a.start), ae = minutesOf(a.end);
    const bs = minutesOf(b.start), be = minutesOf(b.end);
    if (as == null || bs == null) return false;
    const aEnd = ae ?? as + 60, bEnd = be ?? bs + 60;
    return as < bEnd && bs < aEnd;
  }

  async function addSession() {
    if (!user || !supabase) return;
    setError(null);
    if (!title.trim() || !dateKey) {
      setError("Give the session a title and pick a day.");
      return;
    }
    const s = minutesOf(startTime), e = minutesOf(endTime);
    if (s != null && e != null && e <= s) {
      setError("End time must be after start time.");
      return;
    }
    const conflict = sessions.some(
      (x) =>
        x.session_date === dateKey &&
        overlaps({ start: x.start_time, end: x.end_time }, { start: startTime, end: endTime })
    );
    if (conflict) {
      setError("That time overlaps another session. Pick a free slot.");
      return;
    }

    const { error: err } = await supabase.from("study_sessions").insert({
      user_id: user.id,
      title: title.trim(),
      subject: subject || null,
      chapter: chapter.trim() || null,
      session_date: dateKey,
      start_time: startTime || null,
      end_time: endTime || null,
      target_type: targetType,
      status: "planned",
    });
    if (err) {
      setError(err.message || "Could not create session.");
      return;
    }
    setTitle("");
    setChapter("");
    await load();
  }

  async function generateWeek() {
    if (!user || !supabase) return;
    setError(null);
    setGenBusy(true);
    const budget = Number(genPoints);
    const startMin = minutesOf(genStart) ?? 540;
    const endMin = minutesOf(genEnd) ?? 1200;
    if (!budget || budget <= 0) {
      setError("Enter a daily study time.");
      setGenBusy(false);
      return;
    }
    const slots: { date: string; start: string; end: string; subject: string }[] = [];
    const subj = subjectPool.length ? subjectPool : ["General"];

    for (const day of week) {
      // gather occupied intervals for that day
      const occ = sessions
        .filter((s) => s.session_date === day.key)
        .map((s) => ({
          start: minutesOf(s.start_time) ?? 0,
          end: minutesOf(s.end_time) ?? 1440,
        }));

      let remaining = budget;
      let cursor = startMin;
      let subIdx = 0;
      while (remaining > 0 && cursor < endMin) {
        const len = Math.min(45, remaining);
        let segStart = cursor;
        // advance past overlap
        while (occ.some((o) => segStart < o.end && segStart + len > o.start)) {
          const next = Math.min(...occ.filter((o) => segStart < o.end && segStart + len > o.start).map((o) => o.end));
          segStart = Math.max(segStart + 1, next);
          if (segStart >= endMin) break;
        }
        if (segStart + len > endMin) break;
        const fmt = (m: number) =>
          `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
        slots.push({
          date: day.key,
          start: fmt(segStart),
          end: fmt(segStart + len),
          subject: subj[subIdx % subj.length],
        });
        occ.push({ start: segStart, end: segStart + len });
        cursor = segStart + len + 5; // 5 min break
        remaining -= len;
        subIdx++;
      }
    }

    if (slots.length === 0) {
      setError("No free slots found for a week. Adjust your time window.");
      setGenBusy(false);
      return;
    }

    const inserts = slots.map((s) => ({
      user_id: user.id,
      title: `${s.subject} session`,
      subject: s.subject,
      session_date: s.date,
      start_time: s.start,
      end_time: s.end,
      target_type: "new",
      status: "planned",
    }));
    const { error: err } = await supabase.from("study_sessions").insert(inserts);
    setGenBusy(false);
    if (err) {
      setError(err.message || "Could not generate timetable.");
      return;
    }
    await load();
  }

  async function setStatus(id: string, status: Session["status"]) {
    if (!user || !supabase) return;
    const patch: Partial<Session> = { status };
    if (status === "completed") patch.completed_at = new Date().toISOString();
    else patch.completed_at = null;
    await supabase.from("study_sessions").update(patch).eq("id", id).eq("user_id", user.id);
    await load();
  }

  async function removeSession(id: string) {
    if (!user || !supabase) return;
    await supabase.from("study_sessions").delete().eq("id", id).eq("user_id", user.id);
    await load();
  }

  const grouped = useMemo(() => {
    const map = new Map<string, Session[]>();
    for (const s of sessions) {
      const k = s.session_date;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(s);
    }
    return map;
  }, [sessions]);

  const totalPlanned = sessions.length;
  const totalCompleted = sessions.filter((s) => s.status === "completed").length;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-72" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-16 w-24 rounded-2xl" />
            <Skeleton className="h-16 w-24 rounded-2xl" />
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isGuest) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="p-8 text-center">
          <Icon name="calendar" size={40} className="mx-auto text-brand" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">Punctual Pandit</h1>
          <p className="mt-2 text-sm text-inksoft">
            This planner saves your personal timetable. Sign in (or create a free account) to plan
            your study week.
          </p>
          <Button className="mt-5" onClick={() => router.push("/login")}>
            Sign in to plan
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header + stats */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Punctual Pandit</h1>
          <p className="mt-1 text-sm text-inksoft">Your smart, non-overlapping study planner.</p>
        </div>
        <div className="flex gap-3">
          <Card className="px-4 py-2.5 text-center">
            <p className="font-mono text-xl font-extrabold tabular-nums text-brand dark:text-brand-soft">{totalPlanned}</p>
            <p className="text-xs text-inksoft">planned</p>
          </Card>
          <Card className="px-4 py-2.5 text-center">
            <p className="font-mono text-xl font-extrabold tabular-nums text-positive">{totalCompleted}</p>
            <p className="text-xs text-inksoft">completed</p>
          </Card>
        </div>
      </div>

      {error && (
        <Alert tone="error">
          <span>{error}</span>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column: add session */}
        <Card className="p-5 lg:col-span-1">
          <h2 className="font-bold text-ink">Add a session</h2>
          <div className="mt-4 space-y-3">
            <Input label="Title" placeholder="e.g. Revise trigonometry" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Select label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">General</option>
              {subjectPool.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Input label="Chapter (optional)" placeholder="e.g. Triangles" value={chapter} onChange={(e) => setChapter(e.target.value)} />
            <Select label="Day" value={dateKey} onChange={(e) => setDateKey(e.target.value)}>
              {week.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label} · {d.key}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              <Input label="End" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
            <Select label="Target" value={targetType} onChange={(e) => setTargetType(e.target.value)}>
              <option value="new">New learning</option>
              <option value="revision">Revision</option>
              <option value="practice">Practice</option>
            </Select>
            <Button className="w-full" onClick={addSession} icon="plus">
              Add session
            </Button>
          </div>
        </Card>

        {/* Middle column: auto-generate */}
        <Card className="p-5 lg:col-span-1">
          <h2 className="font-bold text-ink">Auto-generate week</h2>
          <p className="mt-1 text-xs text-inksoft">
            Pandit will place non-overlapping sessions across the next 7 days.
          </p>
          <div className="mt-4 space-y-3">
            <Select label="Daily study time" value={genPoints} onChange={(e) => setGenPoints(e.target.value)}>
              {["30", "60", "90", "120", "180", "240"].map((v) => (
                <option key={v} value={v}>
                  {v} minutes
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Start window" type="time" value={genStart} onChange={(e) => setGenStart(e.target.value)} />
              <Input label="End window" type="time" value={genEnd} onChange={(e) => setGenEnd(e.target.value)} />
            </div>
            <Button variant="gradient" className="w-full" onClick={generateWeek} loading={genBusy} icon="zap">
              Generate timetable
            </Button>
          </div>
        </Card>

        {/* Right column: week view */}
        <Card className="p-5 lg:col-span-1">
          <h2 className="font-bold text-ink">This week</h2>
          <div className="mt-3 space-y-4">
            {week.map((d) => {
              const daySessions = grouped.get(d.key) ?? [];
              return (
                <div key={d.key}>
                  <p className="text-xs font-bold text-inksoft">
                    {d.label} · {d.key}
                  </p>
                  {daySessions.length === 0 ? (
                    <p className="mt-1 text-xs text-inksoft">No sessions.</p>
                  ) : (
                    <div className="mt-1 space-y-1.5">
                      {daySessions.map((s) => (
                        <div key={s.id} className="flex items-center gap-2 rounded-lg border border-line bg-surface2/60 px-3 py-2">
                          <span
                            className={cx(
                              "h-2 w-2 shrink-0 rounded-full",
                              s.status === "completed"
                                ? "bg-positive"
                                : s.status === "missed"
                                  ? "bg-accent"
                                  : "bg-brand"
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">{s.title}</p>
                            <p className="text-xs text-inksoft">
                              {s.start_time?.slice(0, 5) || "–"}–{s.end_time?.slice(0, 5) || "–"} · {s.subject || "General"}
                            </p>
                          </div>
                          {s.status === "planned" && (
                            <Button variant="ghost" size="sm" onClick={() => setStatus(s.id, "completed")} title="Mark complete" aria-label="Mark session complete" className="min-h-[44px] min-w-[44px]">
                              <Icon name="check" size={15} className="text-positive" />
                            </Button>
                          )}
                          {s.status === "planned" && (
                            <Button variant="ghost" size="sm" onClick={() => setStatus(s.id, "missed")} title="Mark missed" aria-label="Mark session missed" className="min-h-[44px] min-w-[44px]">
                              <Icon name="x" size={15} className="text-accent" />
                            </Button>
                          )}
                          {deleteConfirmId === s.id ? (
                            <>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  setDeleteConfirmId(null);
                                  removeSession(s.id);
                                }}
                                title="Confirm delete"
                                aria-label="Confirm delete session"
                                className="min-h-[44px] min-w-[44px]"
                              >
                                <Icon name="trash" size={15} />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => setDeleteConfirmId(null)} title="Cancel delete" aria-label="Cancel delete" className="min-h-[44px] min-w-[44px]">
                                <Icon name="x" size={15} />
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteConfirmId((prev) => (prev === s.id ? null : s.id))}
                              title="Delete"
                              aria-label="Delete session"
                              className="min-h-[44px] min-w-[44px]"
                            >
                              <Icon name="trash" size={15} className="text-inksoft hover:text-danger" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
