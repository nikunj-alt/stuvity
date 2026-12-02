"use client";

import { useState } from "react";
import Link from "next/link";
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { Button, Card, Input, Alert } from "@/components/ui";
import { APP_EMAIL } from "@/lib/constants";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sent" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    if (!isSupabaseConfigured) {
      setState("error");
      setMessage("Password reset is not available until Supabase is configured.");
      return;
    }
    setBusy(true);
    setState("idle");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthRedirectUrl(
        `/auth/callback?next=${encodeURIComponent("/settings?tab=password")}`
      ),
    });
    setBusy(false);
    if (error) {
      setState("error");
      setMessage(error.message || "Something went wrong.");
    } else {
      setState("sent");
    }
  }

  return (
    <div className="w-full max-w-md">
      <Card className="p-7 sv-pop">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-ink">Reset password</h1>
          <p className="mt-1 text-sm text-inksoft">
            Enter your account email and we&apos;ll send a reset link.
          </p>
        </div>

        {state === "sent" && (
          <Alert tone="success" className="mb-4">
            <span>
              If an account exists for <strong>{email}</strong>, a reset link is on its way. Check
              your inbox (and spam folder).
            </span>
          </Alert>
        )}
        {state === "error" && message && (
          <Alert tone="error" className="mb-4">
            <span>{message}</span>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            icon="mail"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" size="lg" loading={busy}>
            Send reset link
          </Button>
        </form>
      </Card>

      <p className="mt-5 text-center text-sm text-inksoft">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-inksoft">
        Still stuck?{" "}
        <a href={`mailto:${APP_EMAIL}`} className="font-medium text-brand hover:underline">
          {APP_EMAIL}
        </a>
      </p>
    </div>
  );
}
