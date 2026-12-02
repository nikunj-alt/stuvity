"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, Input, Alert, Spinner } from "@/components/ui";
import { APP_EMAIL } from "@/lib/constants";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="grid place-items-center py-20">
          <Spinner />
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
      <div className="grid place-items-center py-20">
        <Spinner />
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
    <div className="w-full max-w-md">
      <Card className="p-7 sv-pop">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-ink">Welcome back 👋</h1>
          <p className="mt-1 text-sm text-inksoft">Sign in to continue your study streak.</p>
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
            <Link href="/forgot-password" className="text-sm font-medium text-brand hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" variant="gradient" className="w-full" size="lg" loading={busy}>
            Sign in
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-inksoft">
          <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
        </div>

        <Button variant="outline" className="w-full" size="lg" onClick={handleGoogle} loading={oauthBusy}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
            <path fill="#FBBC05" d="M5.84 14.1a7.2 7.2 0 0 1 0-4.2V7.06H2.18a11.86 11.86 0 0 0 0 10.88l3.66-2.84Z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
          </svg>
          Continue with Google
        </Button>

        <div className="mt-5 rounded-xl border border-dashed border-line bg-surface2/60 p-3 text-center">
          <p className="text-sm font-semibold text-ink">Just exploring?</p>
          <Button variant="accent" className="mt-2 w-full" size="md" onClick={handleGuest}>
            Explore as Guest Demo
          </Button>
          <p className="mt-2 text-xs text-inksoft">
            Try everything, including real AI answers, without an account.
          </p>
        </div>
      </Card>

      <p className="mt-5 text-center text-sm text-inksoft">
        New to StuVity?{" "}
        <Link href="/register" className="font-semibold text-brand hover:underline">
          Create an account
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-inksoft">
        Need help?{" "}
        <a href={`mailto:${APP_EMAIL}`} className="font-medium text-brand hover:underline">
          {APP_EMAIL}
        </a>
      </p>
    </div>
  );
}
