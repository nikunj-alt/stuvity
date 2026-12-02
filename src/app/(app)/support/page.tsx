"use client";

import { useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, Input, Select, Textarea, Alert } from "@/components/ui";
import { Icon } from "@/components/icons";
import { APP_EMAIL, SUPPORT_CATEGORIES } from "@/lib/constants";

export default function SupportPage() {
  const { user, profile, isGuest } = useAuth();
  const [form, setForm] = useState({
    name: profile?.full_name || "",
    email: profile?.email || user?.email || "",
    category: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Please enter your name.";
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email.";
    if (!form.category) e.category = "Pick a category.";
    if (!form.subject.trim()) e.subject = "Add a short subject.";
    if (form.message.trim().length < 10) e.message = "Message should be at least 10 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    if (!isSupabaseConfigured) {
      setErrors({ form: `Support database is not configured yet. Please email us directly at ${APP_EMAIL}.` });
      return;
    }
    setBusy(true);

    const { error } = await supabase.from("support_requests").insert({
      user_id: !isGuest ? user?.id : null,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      category: form.category,
      subject: form.subject.trim(),
      message: form.message.trim(),
      status: "open",
    });
    setBusy(false);

    if (error) {
      setErrors({ form: error.message || "Could not submit. Please try again or email us." });
      return;
    }
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="p-8 text-center sv-pop">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-positive/10 text-positive">
            <Icon name="check" size={26} />
          </div>
          <h1 className="text-xl font-extrabold text-ink">Request received</h1>
          <p className="mt-2 text-sm text-inksoft">
            Thanks, {form.name}. We&apos;ll get back to you at <strong>{form.email}</strong> soon.
          </p>
          <Button className="mt-5 w-full" onClick={() => setSubmitted(false)}>
            Submit another request
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Support</h1>
        <p className="mt-1 text-sm text-inksoft">
          We reply to every request. For urgent help, email{" "}
          <a href={`mailto:${APP_EMAIL}`} className="font-medium text-brand hover:underline">
            {APP_EMAIL}
          </a>
          .
        </p>
      </div>

      {errors.form && (
        <Alert tone="error">
          <span>{errors.form}</span>
        </Alert>
      )}

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Your name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              icon="user"
              error={errors.name}
            />
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              icon="mail"
              error={errors.email}
            />
          </div>
          <Select label="Category" value={form.category} onChange={(e) => set("category", e.target.value)} error={errors.category}>
            <option value="">Select a category</option>
            {SUPPORT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Input
            label="Subject"
            value={form.subject}
            onChange={(e) => set("subject", e.target.value)}
            placeholder="Brief summary"
            error={errors.subject}
          />
          <Textarea
            label="Message"
            rows={5}
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            placeholder="Tell us what's going on…"
            error={errors.message}
          />
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Send request
          </Button>
        </form>
      </Card>

      <p className="text-center text-xs text-inksoft">
        By submitting, you agree to our{" "}
        <a href="/privacy" className="text-brand hover:underline">
          Privacy Policy
        </a>{" "}
        and{" "}
        <a href="/terms" className="text-brand hover:underline">
          Terms
        </a>
        .
      </p>
    </div>
  );
}
