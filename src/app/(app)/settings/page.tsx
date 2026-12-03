"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { THEME_OPTIONS, useTheme } from "@/components/theme-provider";
import { Button, Card, Input, Alert, Spinner, cx } from "@/components/ui";
import { Icon } from "@/components/icons";
import { APP_EMAIL } from "@/lib/constants";

const TABS = [
  { id: "account", label: "Account", icon: "user" },
  { id: "password", label: "Password", icon: "lock" },
  { id: "preferences", label: "Preferences", icon: "settings" },
] as const;

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid place-items-center py-24">
          <Spinner />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}

function SettingsContent() {
  const params = useSearchParams();
  const [tab, setTab] = useState<string>(params.get("tab") || "account");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Settings</h1>
        <p className="mt-1 text-sm text-inksoft">Manage your account and preferences.</p>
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

      {tab === "account" && <AccountTab />}
      {tab === "password" && <PasswordTab />}
      {tab === "preferences" && <PreferencesTab />}
    </div>
  );
}

function AccountTab() {
  const { user, profile } = useAuth();
  return (
    <Card className="p-6">
      <h2 className="font-bold text-ink">Account</h2>
      <div className="mt-4 space-y-3 text-sm">
        <Row label="Name" value={profile?.full_name || "—"} />
        <Row label="Email" value={profile?.email || user?.email || "—"} />
        <Row label="Class" value={profile?.class_level ? `Class ${profile.class_level}` : "—"} />
        <Row label="Stream" value={profile?.stream || "—"} />
        <Row label="Role" value={profile?.role || "student"} />
      </div>
      <p className="mt-5 text-xs text-inksoft">
        Want to update your details? Visit your{" "}
        <a href="/profile" className="font-medium text-brand hover:underline">
          profile
        </a>
        .
      </p>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-surface2/60 px-4 py-2.5">
      <span className="text-inksoft">{label}</span>
      <span className="font-medium text-ink">{value}</span>
    </div>
  );
}

function PasswordTab() {
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function change() {
    setError(null);
    setNotice(null);
    if (!isSupabaseConfigured) {
      setError("Authentication is not configured yet.");
      return;
    }
    if (!supabase) {
      setError("Database is not configured yet.");
      return;
    }
    if (pw.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (pw !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (err) {
      setError(err.message || "Could not update password.");
      return;
    }
    setPw("");
    setConfirm("");
    setNotice("Password updated.");
  }

  return (
    <Card className="p-6">
      <h2 className="font-bold text-ink">Change password</h2>
      {notice && (
        <Alert tone="success" className="mt-3">
          <span>{notice}</span>
        </Alert>
      )}
      {error && (
        <Alert tone="error" className="mt-3">
          <span>{error}</span>
        </Alert>
      )}
      <div className="mt-4 space-y-4">
        <Input label="New password" type="password" icon="lock" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" />
        <Input label="Confirm password" type="password" icon="lock" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Re-enter password" />
        <Button onClick={change} loading={busy}>
          Update password
        </Button>
      </div>
      <p className="mt-4 text-xs text-inksoft">
        Forgot your password? Use{" "}
        <a href="/forgot-password" className="font-medium text-brand hover:underline">
          reset link
        </a>
        .
      </p>
    </Card>
  );
}

function PreferencesTab() {
  const { profile, refreshProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const [dailyTime, setDailyTime] = useState(String(profile?.daily_study_time || 60));
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    setNotice(null);
    if (!profile) {
      setError("Sign in to save study preferences.");
      return;
    }
    if (!supabase) {
      setError("Database is not configured yet.");
      return;
    }
    setBusy(true);
    await supabase.from("profiles").update({ daily_study_time: Number(dailyTime) }).eq("id", profile.id);
    await refreshProfile();
    setBusy(false);
    setNotice("Preferences saved.");
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="font-bold text-ink">Studio Theme</h2>
        <p className="mt-1 text-xs text-inksoft">
          Pick a colour palette and atmospheric mood for your workspace.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {THEME_OPTIONS.map((opt) => {
            const active = opt.id === theme;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={cx(
                  "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5",
                  active
                    ? "border-leaf-deep bg-leaf-deep/10 ring-1 ring-leaf-deep/30 shadow-soft"
                    : "border-line bg-kraft/70 dark:bg-kraft/50 hover:border-tea/50"
                )}
              >
                <span className="flex -space-x-1.5">
                  {opt.swatches.map((c, idx) => (
                    <span
                      key={idx}
                      className="h-6 w-6 rounded-full border-2 border-white/40 shadow-sm"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">{opt.label}</p>
                  <p className="text-xs text-inksoft">{opt.tagline}</p>
                </div>
                {active && <Icon name="check" size={16} className="text-brand" />}
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-bold text-ink">Study preferences</h2>
        {notice && (
          <Alert tone="success" className="mt-3">
            <span>{notice}</span>
          </Alert>
        )}
        {error && (
          <Alert tone="error" className="mt-3">
            <span>{error}</span>
          </Alert>
        )}
        <div className="mt-4 space-y-4">
          <Input
            label="Daily study time (minutes)"
            type="number"
            value={dailyTime}
            onChange={(e) => setDailyTime(e.target.value)}
          />
          <Button onClick={save} loading={busy}>
            Save preferences
          </Button>
        </div>
        <p className="mt-4 text-xs text-inksoft">
          Need help?{" "}
          <a href={`mailto:${APP_EMAIL}`} className="font-medium text-brand hover:underline">
            {APP_EMAIL}
          </a>
        </p>
      </Card>
    </div>
  );
}
