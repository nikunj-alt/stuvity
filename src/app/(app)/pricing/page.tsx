"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, Badge, Spinner, Alert, cx } from "@/components/ui";
import { Icon } from "@/components/icons";
import { PLANS, APP_EMAIL } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";

type Sub = Database["stuvity"]["Tables"]["subscriptions"]["Row"];
type Event = Database["stuvity"]["Tables"]["subscription_events"]["Row"];

export default function PricingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [period, setPeriod] = useState<"monthly" | "yearly">("yearly");
  const [sub, setSub] = useState<Sub | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [subLoading, setSubLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      await Promise.resolve();
      setSubLoading(false);
      return;
    }
    const res = await fetch("/api/subscription");
    const data = await res.json().catch(() => ({}));
    setSub(data.sub ?? null);
    const { data: ev } = await supabase
      .from("subscription_events")
      .select("*")
      .eq("user_id", user.id)
      .order("occurred_at", { ascending: false })
      .limit(10);
    setEvents(ev ?? []);
    setSubLoading(false);
  }, [user]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        if (user && isSupabaseConfigured) {
          const res = await fetch("/api/subscription");
          const data = await res.json().catch(() => ({}));
          if (ignore) return;
          setSub(data.sub ?? null);
          const { data: ev } = await supabase
            .from("subscription_events")
            .select("*")
            .eq("user_id", user.id)
            .order("occurred_at", { ascending: false })
            .limit(10);
          if (ignore) return;
          setEvents(ev ?? []);
        }
      } finally {
        if (!ignore) setSubLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [user]);

  async function act(action: "subscribe" | "cancel", plan?: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await fetch("/api/subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, plan, period }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Request failed.");
      return;
    }
    setSub(data.sub);
    setNotice(action === "cancel" ? "Subscription cancelled. You're on the Free plan." : "Great — subscription updated!");
    load();
  }

  if (loading || subLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner />
      </div>
    );
  }

  const isPro = sub?.plan === "pro" && sub?.active;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-ink">Pricing</h1>
        <p className="mt-2 text-sm text-inksoft">
          Start free, upgrade when you&apos;re ready. Cancel anytime.
        </p>
      </div>

      {/* Billing toggle */}
      <div className="flex justify-center">
        <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1">
          {(["monthly", "yearly"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cx(
                "rounded-full px-5 py-2 text-sm font-semibold transition-colors",
                period === p ? "bg-brand text-white" : "text-inksoft hover:text-ink"
              )}
            >
              {p === "monthly" ? "Monthly" : "Yearly"}
              {p === "yearly" && <span className="ml-1 text-xs opacity-80">-20%</span>}
            </button>
          ))}
        </div>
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

      {/* Current subscription banner */}
      {isPro && sub && (
        <Card className="flex flex-col items-center justify-between gap-3 border-brand/30 bg-brand/5 p-5 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-brand text-white">
              <Icon name="crown" size={20} />
            </span>
            <div>
              <p className="font-bold text-ink">Pro plan active</p>
              <p className="text-xs text-inksoft">
                {sub.billing_period === "yearly" ? "Yearly" : "Monthly"} ·{" "}
                {sub.expires_at ? `expires ${new Date(sub.expires_at).toLocaleDateString()}` : "active"}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => act("cancel")} loading={busy}>
            Cancel subscription
          </Button>
        </Card>
      )}

      {/* Plans */}
      <div className="grid gap-6 md:grid-cols-2">
        {PLANS.map((plan, idx) => {
          const price = period === "yearly" ? plan.yearly : plan.monthly;
          const isCurrent =
            (plan.id === "free" && !isPro) || (plan.id === "pro" && isPro);
          return (
            <Card
              key={plan.id}
              glow
              glass={plan.id === "pro"}
              style={{ "--stagger-index": idx } as React.CSSProperties}
              className={cx(
                "sv-stagger flex flex-col p-7",
                plan.id === "pro" && "border-tea/45 shadow-natural"
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-2xl font-medium text-ink">{plan.name}</h2>
                  <p className="mt-1 text-sm text-moss">{plan.tagline}</p>
                </div>
                {plan.id === "pro" && <Badge tone="accent">Popular</Badge>}
                {isCurrent && <Badge tone="positive">Current</Badge>}
              </div>

              <div className="mt-5 flex items-end gap-1">
                <span className="text-4xl font-extrabold text-ink">₹{price}</span>
                <span className="mb-1 text-sm text-inksoft">
                  /{period === "yearly" ? "year" : "month"}
                </span>
              </div>

              <ul className="mt-6 flex-1 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-inksoft">
                    <span className="mt-0.5 text-positive">
                      <Icon name="check" size={15} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>

              <div className="mt-6">
                {!user ? (
                  <Button
                    className="w-full"
                    size="lg"
                    variant={plan.id === "pro" ? "gradient" : "outline"}
                    onClick={() => router.push("/register")}
                  >
                    Sign up to get {plan.name}
                  </Button>
                ) : isCurrent ? (
                  <Button className="w-full" size="lg" variant="outline" disabled>
                    Your current plan
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    size="lg"
                    variant={plan.id === "pro" ? "gradient" : "outline"}
                    loading={busy}
                    onClick={() => act("subscribe", plan.id)}
                  >
                    {plan.id === "pro" ? "Upgrade to Pro" : `Switch to Free`}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Demo checkout note */}
      <Card className="border-dashed p-5 text-center">
        <p className="text-sm text-inksoft">
          <strong className="text-ink">Demo checkout:</strong> This school demo simulates billing
          (no real payment). The Pro upgrade enters a demo state so judges can see the full
          entitlement flow. For a real launch, we&apos;ll connect live payments.
        </p>
      </Card>

      {/* History */}
      {user && events.length > 0 && (
        <Card className="p-6">
          <h3 className="font-bold text-ink">Subscription history</h3>
          <div className="mt-4 space-y-2">
            {events.map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-lg bg-surface2/60 px-4 py-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{e.event_type}</Badge>
                  <span className="capitalize text-ink">{e.plan}</span>
                  {e.billing_period && <span className="text-xs text-inksoft">({e.billing_period})</span>}
                </div>
                <span className="text-xs text-inksoft">
                  ₹{e.amount} · {new Date(e.occurred_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <p className="text-center text-sm text-inksoft">
        Questions?{" "}
        <a href={`mailto:${APP_EMAIL}`} className="font-medium text-brand hover:underline">
          {APP_EMAIL}
        </a>
      </p>
    </div>
  );
}
