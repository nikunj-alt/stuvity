"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Icon, type IconName } from "@/components/icons";
import { Button, Card, Input, Alert, Skeleton } from "@/components/ui";
import { APP_EMAIL } from "@/lib/constants";

const PILLARS: ReadonlyArray<{
  title: string;
  desc: string;
  icon: IconName;
}> = [
  {
    title: "Gyani Baba AI",
    desc: "Adaptive explanations across 5 modes in English & Hindi.",
    icon: "bot",
  },
  {
    title: "Punctual Pandit",
    desc: "Calm, conflict-free weekly timetable built around your hours.",
    icon: "calendar",
  },
  {
    title: "Padhaku Corner",
    desc: "Curated chapter notes, worksheets & sample papers.",
    icon: "library",
  },
  {
    title: "Chillama Zone",
    desc: "Mindful breaks when it is time to step away and recharge.",
    icon: "gamepad",
  },
];

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12">
          <div className="hidden space-y-4 lg:col-span-6 lg:block">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-28 w-full" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </div>
          </div>
          <div className="lg:col-span-6">
            <Skeleton className="mx-auto h-[500px] w-full max-w-md rounded-3xl" />
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackError = searchParams.get("error");
  const { startGuestSession, user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/home");
    }
  }, [loading, user, router]);

  if (loading || user) {
    return (
      <div className="w-full max-w-md">
        <Skeleton className="h-[460px] w-full rounded-3xl" />
      </div>
    );
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Authentication is not configured yet. Continue with Guest Demo below.");
      return;
    }
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (err) {
      setError(err.message || "Unable to sign in.");
      return;
    }
    router.replace("/home");
  }

  async function handleGoogle() {
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Google sign-in is not configured yet. Continue with Guest Demo below.");
      return;
    }
    setOauthBusy(true);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getAuthRedirectUrl("/auth/callback?next=/home"),
      },
    });
    setOauthBusy(false);
    if (err) setError(err.message || "Unable to start Google sign-in.");
  }

  function handleGuest() {
    startGuestSession();
    router.replace("/home");
  }

  return (
    <div className="grid w-full max-w-5xl items-center gap-12 lg:grid-cols-12">
      {/* Left editorial showcase (EcoBrew split-hero tone) */}
      <div className="hidden space-y-6 lg:col-span-6 lg:block">
        <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-tea">
          <span className="h-px w-10 bg-tea/55" />
          Classes 8–12 · India
        </p>

        <div className="space-y-1">
          <h1 className="font-display text-5xl font-bold tracking-tight text-leaf-deep dark:text-ink leading-none">
            STUDY
          </h1>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-serif text-5xl italic font-normal text-tea leading-none">
              SMARTER
            </span>
            <span className="font-display text-xl font-light text-moss">
              with <strong className="font-semibold text-ink">StuVity</strong>
            </span>
          </div>
        </div>

        <p className="max-w-lg text-base leading-relaxed text-moss">
          An unhurried, deeply focused study workspace — pairing a personal AI tutor with a
          conflict-free timetable and curated board notes.
        </p>

        <div className="grid grid-cols-2 gap-3.5 pt-2">
          {PILLARS.map((p, idx) => (
            <Card
              key={p.title}
              glow
              style={{ "--stagger-index": idx } as React.CSSProperties}
              className="sv-stagger p-4"
            >
              <span className="inline-grid h-9 w-9 place-items-center rounded-xl bg-leaf-deep/10 text-leaf-deep">
                <Icon name={p.icon} size={18} />
              </span>
              <p className="mt-2.5 font-display text-sm font-semibold text-ink">{p.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-inksoft">{p.desc}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Right Sign-In Card */}
      <div className="mx-auto w-full max-w-md lg:col-span-6">
        <Card glass className="sv-pop rounded-3xl p-5 sm:p-8">
          <div className="mb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-tea">
              Welcome back
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
              Sign in to your desk
            </h2>
            <p className="mt-1 text-sm text-moss">
              Pick up your study streak right where you left off.
            </p>
          </div>

          {(error || callbackError) && (
            <Alert tone="error" className="mb-4">
              <span>{error || callbackError}</span>
            </Alert>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <Input
              label="Email"
              type="email"
              icon="mail"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              icon="lock"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-leaf-deep hover:text-tea hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Button type="submit" className="w-full" size="lg" loading={busy}>
              Sign in
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-inksoft">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>

          <Button
            variant="outline"
            className="w-full"
            size="lg"
            onClick={handleGoogle}
            loading={oauthBusy}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
              <path fill="#FBBC05" d="M5.84 14.1a7.2 7.2 0 0 1 0-4.2V7.06H2.18a11.86 11.86 0 0 0 0 10.88l3.66-2.84Z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
            </svg>
            Continue with Google
          </Button>

          <div className="mt-5 rounded-2xl border border-dashed border-leaf-deep/25 bg-kraft/70 dark:bg-kraft-dark/40 p-4 text-center">
            <p className="text-xs font-semibold text-ink">Want to try without signing up?</p>
            <Button variant="accent" className="mt-2.5 w-full" size="sm" onClick={handleGuest}>
              Explore as Guest Demo
            </Button>
          </div>
        </Card>

        <p className="mt-5 text-center text-sm text-inksoft">
          New to StuVity?{" "}
          <Link href="/register" className="font-semibold text-leaf-deep hover:underline">
            Create an account
          </Link>
        </p>
        <p className="mt-1.5 text-center text-xs text-inksoft">
          Need help?{" "}
          <a href={`mailto:${APP_EMAIL}`} className="font-medium text-leaf-deep hover:underline">
            {APP_EMAIL}
          </a>
        </p>
      </div>
    </div>
  );
}
