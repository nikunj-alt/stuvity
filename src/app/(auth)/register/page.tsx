"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { Button, Card, Input, Select, Alert } from "@/components/ui";
import { CLASSES, STREAMS, PREFERRED_LANGUAGES, APP_EMAIL } from "@/lib/constants";

function computeAge(dob: string): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age -= 1;
  return age;
}

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    class_level: "",
    stream: "",
    language: "en",
    dob: "",
  });
  const [parentalConsent, setParentalConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState(false);
  const [busy, setBusy] = useState(false);

  const cls = form.class_level ? Number(form.class_level) : 0;
  const showStream = cls >= 11;
  const age = computeAge(form.dob);
  const isMinor = age !== null && age < 18;
  const isChild = age !== null && age < 13;

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured) {
      setError("Account registration is not configured yet. Please try Guest Demo from the sign-in page.");
      return;
    }
    if (!form.full_name.trim() || !form.email.trim() || !form.password) {
      setError("Please fill in name, email and password.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!form.class_level) {
      setError("Please select your class.");
      return;
    }
    if (showStream && !form.stream) {
      setError("Please select your stream.");
      return;
    }
    if (!form.dob) {
      setError("Please select your date of birth.");
      return;
    }
    if (age === null) {
      setError("Please enter a valid date of birth.");
      return;
    }
    if (age < 13) {
      setError(
        "You must be at least 13 to create an account. A parent or guardian must complete the verification flow first."
      );
      return;
    }
    if (isMinor && !parentalConsent) {
      setError("Parental consent is required to continue.");
      return;
    }

    if (!supabase) {
      setError("Sign-up is unavailable until Supabase is configured.");
      return;
    }
    setBusy(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: getAuthRedirectUrl("/auth/callback?next=/onboarding"),
        data: {
          full_name: form.full_name.trim(),
          class_level: cls,
          stream: showStream ? form.stream : null,
          language: form.language,
          age_declared: age,
          parental_consent: isMinor ? parentalConsent : null,
          consent_at: isMinor && parentalConsent ? new Date().toISOString() : null,
        },
      },
    });
    setBusy(false);

    if (err) {
      setError(err.message || "Unable to create account.");
      return;
    }

    const user = data.user;
    if (data.session && user) {
      // Create/update profile row when signup returned an authenticated session.
      const { error: profileErr } = await supabase.from("profiles").upsert({
        id: user.id,
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        class_level: cls,
        stream: showStream ? form.stream : null,
        language: form.language,
        age_declared: age,
        parental_consent: isMinor ? parentalConsent : null,
        consent_at: isMinor && parentalConsent ? new Date().toISOString() : null,
      } as never);
      if (profileErr) {
        console.warn("Profile upsert deferred to onboarding:", profileErr.message);
      }
      router.replace("/onboarding");
      return;
    }

    // No live session -> email confirmation required.
    setVerificationNotice(true);
  }

  if (verificationNotice) {
    return (
      <div className="w-full max-w-md">
        <Card className="p-7 sv-pop text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-positive/10 text-positive">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />
            </svg>
          </div>
          <h1 className="text-xl font-extrabold text-ink">Check your inbox</h1>
          <p className="mt-2 text-sm text-inksoft">
            We sent a verification link to <strong className="text-ink">{form.email}</strong>.
            Click it to activate your account, then sign in.
          </p>
          <Link href="/login">
            <Button className="mt-5 w-full" size="lg">
              Go to sign in
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg">
      <Card className="p-7 sv-pop max-h-[90vh] overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-ink">Create your account</h1>
          <p className="mt-1 text-sm text-inksoft">Join StuVity and study with velocity.</p>
        </div>

        {error && (
          <Alert tone="error" className="mb-4">
            <span>{error}</span>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full name"
            icon="user"
            placeholder="e.g. Aarav Sharma"
            value={form.full_name}
            onChange={(e) => set("full_name", e.target.value)}
          />
          <Input
            label="Email"
            type="email"
            icon="mail"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            icon="lock"
            placeholder="At least 6 characters"
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Class" value={form.class_level} onChange={(e) => set("class_level", e.target.value)}>
              <option value="">Select class</option>
              {CLASSES.map((c) => (
                <option key={c} value={c}>
                  Class {c}
                </option>
              ))}
            </Select>
            <Select label="Preferred language" value={form.language} onChange={(e) => set("language", e.target.value)}>
              {PREFERRED_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </div>
          <Input
            label="Date of birth"
            type="date"
            value={form.dob}
            onChange={(e) => set("dob", e.target.value)}
          />
          {isChild && (
            <Alert tone="warning">
              <span>
                You must be at least 13 to create an account. A parent or guardian must complete the verification flow first. Please contact{" "}
                <a href={`mailto:${APP_EMAIL}`} className="font-semibold underline">
                  {APP_EMAIL}
                </a>
                .
              </span>
            </Alert>
          )}
          {isMinor && !isChild && (
            <label className="flex items-start gap-3 rounded-xl border border-kraft-dark bg-white/60 px-4 py-3 text-sm text-ink dark:bg-kraft">
              <input
                type="checkbox"
                checked={parentalConsent}
                onChange={(e) => setParentalConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-leaf-deep"
              />
              <span>
                I confirm that my parent or guardian has reviewed StuVity&apos;s services and consents to my use of the platform, including AI tutoring.
              </span>
            </label>
          )}
          {showStream && (
            <Select label="Stream" value={form.stream} onChange={(e) => set("stream", e.target.value)}>
              <option value="">Select your stream</option>
              {STREAMS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          )}
          <Button type="submit" className="w-full" size="lg" loading={busy}>
            Create account
          </Button>
        </form>
      </Card>

      <p className="mt-5 text-center text-sm text-inksoft">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-inksoft">
        Having trouble?{" "}
        <a href={`mailto:${APP_EMAIL}`} className="font-medium text-brand hover:underline">
          {APP_EMAIL}
        </a>
      </p>
    </div>
  );
}
