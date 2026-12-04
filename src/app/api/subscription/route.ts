import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

/**
 * Server-side entitlement check via the `stuvity.has_active_subscription(uuid)`
 * RPC (SECURITY DEFINER, defined in
 * supabase/migrations/20261204000000_fix_subscription_rpc.sql). It is not yet
 * typed in database.types.ts, so it is invoked through a narrow shim.
 */
async function hasActiveSubscription(
  supabase: NonNullable<SupabaseServer>,
  userId: string
) {
  const { data, error } = await (
    supabase.rpc as unknown as (
      name: string,
      args?: Record<string, unknown>
    ) => Promise<{ data: boolean | null; error: unknown }>
  )("has_active_subscription", { p_user: userId });
  return { active: data === true, error };
}

// Public API: current active subscription state.
export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ sub: null }, { status: 200 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ sub: null }, { status: 200 });

  const { data } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  // Authoritative server-side entitlement via the RPC; fall back to the row if
  // the RPC is unavailable (e.g. the migration has not been applied).
  let active = false;
  try {
    const ent = await hasActiveSubscription(supabase, user.id);
    active = ent.active;
  } catch {
    active = Boolean(
      data && data.active && (!data.expires_at || new Date(data.expires_at) > new Date())
    );
  }

  // Best-effort cleanup of an expired but still-active row.
  if (data && data.active && data.expires_at && new Date(data.expires_at) <= new Date()) {
    await supabase.from("subscriptions").update({ active: false }).eq("id", data.id);
    await supabase.from("subscription_events").insert({
      user_id: user.id,
      event_type: "expire",
      plan: data.plan,
      billing_period: data.billing_period,
      amount: 0,
    });
  }

  return NextResponse.json({
    sub: active ? data : { ...(data || {}), active: false, plan: "free" },
  });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { action } = body;

  // Cancellation is a downgrade initiated from the user's own account; it grants
  // no entitlement and only clears the subscription, so it does not require
  // payment verification. It never trusts client-supplied plan/period/amount.
  if (action === "cancel") {
    const { data: existing } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ sub: { active: false, plan: "free" } }, { status: 200 });
    }

    const { data: row, error } = await supabase
      .from("subscriptions")
      .update({ active: false, expires_at: new Date().toISOString() })
      .eq("id", existing.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase.from("subscription_events").insert({
      user_id: user.id,
      event_type: "cancel",
      plan: row?.plan ?? "free",
      billing_period: row?.billing_period ?? null,
      amount: 0,
    });

    return NextResponse.json({ sub: row });
  }

  // ---- Self-grant / upgrade / renew path ------------------------------------
  // A signed-in user must never be able to grant themselves a paid subscription
  // by POSTing plan/period/active/expires_at. Activation of Pro is gated behind
  // PAYMENT_VERIFICATION_ENABLED, and even then it is only activated after a
  // server-verified payment event. This is demo-only until a real payment
  // provider is wired in.
  if (process.env.PAYMENT_VERIFICATION_ENABLED !== "true") {
    console.warn(
      `[subscription] Rejected self-grant attempt user=${user.id} action=${String(action)}`
    );
    return NextResponse.json(
      { error: "Payment verification is not enabled; paid subscriptions cannot be granted." },
      { status: 403 }
    );
  }

  // PAYMENT_VERIFICATION_ENABLED=true: only activate after a verified payment
  // event. No payment provider is wired yet, so no verified event can exist here
  // — reject every grant until that integration (webhook / verified payload) is
  // implemented and records a verified payment event per user.
  console.error(
    `[subscription] Payment verification enabled but no provider wired; refusing grant user=${user.id}`
  );
  return NextResponse.json(
    { error: "No verified payment event on record; subscription unavailable." },
    { status: 502 }
  );
}
