"use client";

import { useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, Input, Select, Alert, Spinner } from "@/components/ui";
import { APP_EMAIL, CLASSES, STREAMS, PREFERRED_LANGUAGES } from "@/lib/constants";

export default function ProfilePage() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(profile?.full_name || "");
  const [cls, setCls] = useState(profile?.class_level ? String(profile.class_level) : "");
  const [stream, setStream] = useState(profile?.stream || "");
  const [lang, setLang] = useState(profile?.language || "en");

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner />
      </div>
    );
  }

  async function save() {
    if (!user) {
      setError("Sign in to save profile changes.");
      return;
    }
    if (!isSupabaseConfigured) {
      setError("Database is not configured yet.");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    const { error: err } = await supabase
      .from("profiles")
      .update({
        full_name: name.trim(),
        class_level: cls ? Number(cls) : null,
        stream: Number(cls) >= 11 ? stream || null : null,
        language: lang,
      })
      .eq("id", user.id);
    setSaving(false);
    if (err) {
      setError(err.message || "Could not save.");
      return;
    }
    await refreshProfile();
    setNotice("Profile updated.");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Profile</h1>
        <p className="mt-1 text-sm text-inksoft">Manage your details.</p>
      </div>

      {notice && (
        <Alert tone="success">
          <span>{notice}</span>
        </Alert>
      )}
      {error && (
        <Alert tone="error">
          <span>{error}</span>
        </Alert>
      )}

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-strong text-xl font-extrabold text-white">
            {(name || "S").charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="text-lg font-bold text-ink">{name || "Student"}</p>
            <p className="text-sm text-inksoft">{profile?.email || user?.email}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-bold text-ink">Edit details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} icon="user" />
          </div>
          <Select label="Class" value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="">Select class</option>
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </Select>
          <Select label="Preferred language" value={lang} onChange={(e) => setLang(e.target.value)}>
            {PREFERRED_LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </Select>
          {Number(cls) >= 11 && (
            <div className="sm:col-span-2">
              <Select label="Stream" value={stream} onChange={(e) => setStream(e.target.value)}>
                <option value="">Select stream</option>
                {STREAMS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
        <Button className="mt-5" onClick={save} loading={saving}>
          Save changes
        </Button>
        <p className="mt-4 text-xs text-inksoft">
          Email &amp; security settings live in{" "}
          <a href="/settings" className="font-medium text-brand hover:underline">
            Settings
          </a>
          . Need help?{" "}
          <a href={`mailto:${APP_EMAIL}`} className="font-medium text-brand hover:underline">
            {APP_EMAIL}
          </a>
        </p>
      </Card>
    </div>
  );
}
