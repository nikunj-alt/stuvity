"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, Select, Spinner } from "@/components/ui";
import { SUBJECTS_BY_CLASS } from "@/lib/constants";

const TIME_OPTIONS = [
  { value: "30", label: "~30 min / day" },
  { value: "60", label: "~1 hour / day" },
  { value: "90", label: "~1.5 hours / day" },
  { value: "120", label: "~2 hours / day" },
  { value: "180", label: "~3 hours / day" },
  { value: "240", label: "3+ hours / day" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, profile, loading, refreshProfile, isGuest } = useAuth();
  const [dailyTime, setDailyTime] = useState("60");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);

  const cls = (profile?.class_level ?? Number(user?.user_metadata?.class_level)) || 0;
  const stream = (profile?.stream as string) || (user?.user_metadata?.stream as string) || "";
  const subjectPool = useMemo(() => {
    if (cls >= 11 && stream && SUBJECTS_BY_CLASS[stream]) return SUBJECTS_BY_CLASS[stream];
    return SUBJECTS_BY_CLASS.core;
  }, [cls, stream]);

  useEffect(() => {
    if (!loading && (isGuest || !user)) {
      router.replace("/home");
    }
  }, [loading, isGuest, user, router]);

  if (loading || isGuest || !user) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner />
      </div>
    );
  }

  function toggleSubject(s: string) {
    setSubjects((list) =>
      list.includes(s) ? list.filter((x) => x !== s) : [...list, s]
    );
  }

  async function finish() {
    if (!user) return;
    setBusy(true);
    if (isSupabaseConfigured) {
      const prefs = {
        subjects: subjectPool.filter((s) => subjects.includes(s)),
        goal,
      };
      await supabase
        .from("profiles")
        .update({ daily_study_time: Number(dailyTime), study_preferences: prefs })
        .eq("id", user.id);
      await refreshProfile();
    }
    setBusy(false);
    router.replace("/home");
  }

  return (
    <div className="w-full max-w-2xl">
      <Card className="p-7 sv-pop">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-ink">Let&apos;s set up your study</h1>
          <p className="mt-1 text-sm text-inksoft">
            {profile?.full_name || user.user_metadata?.full_name || "Student"} · Class {cls || "—"}
            {cls >= 11 && stream ? ` · ${stream}` : ""}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-medium text-ink">How much can you study daily?</p>
            <Select value={dailyTime} onChange={(e) => setDailyTime(e.target.value)}>
              {TIME_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-ink">Your main goal</p>
            <Select value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option value="">Select a goal</option>
              <option value="boards">Board exam preparation</option>
              <option value="school">School exams / tests</option>
              <option value="competitive">Competitive exams</option>
              <option value="concepts">Build strong concepts</option>
              <option value="overall">Overall improvement</option>
            </Select>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm font-medium text-ink">
            Subjects you want to focus on ({subjectPool.length} available)
          </p>
          <div className="flex flex-wrap gap-2">
            {subjectPool.map((s) => {
              const on = subjects.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSubject(s)}
                  className={
                    "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors " +
                    (on
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-surface text-inksoft hover:border-brand hover:text-brand")
                  }
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.replace("/home")}
            className="text-sm font-medium text-inksoft hover:text-ink"
          >
            Skip for now
          </button>
          <Button size="lg" onClick={finish} loading={busy}>
            Finish setup
          </Button>
        </div>
      </Card>
    </div>
  );
}
