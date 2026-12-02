import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const PLANS_PRICES: Record<string, Record<string, number>> = {
  pro: { monthly: 49, yearly: 599 },
};
const FREE = { monthly: 0, yearly: 0 };

// Public BAT: current active subscription state.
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
    .single();
  const active = data && data.active && (!data.expires_at || new Date(data.expires_at) > new Date());

  // Auto-expire if past expiry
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

  const { action, plan, period } = await req.json().catch(() => ({}));
  const prices = PLANS_PRICES[plan] || FREE;
  const billingPeriod = period === "yearly" ? "yearly" : "monthly";
  const amount = prices[billingPeriod] || 0;

  let existing = null;
  const { data: cur } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  existing = cur;

  const now = new Date();
  const expires = new Date(now);
  if (amount > 0) {
    if (billingPeriod === "yearly") expires.setFullYear(expires.getFullYear() + 1);
    else expires.setMonth(expires.getMonth() + 1);
  } else {
    expires.setFullYear(now.getFullYear() + 100); // free never expires
  }

  // Compute event type (upgrade / downgrade / subscribe / cancel)
  let eventType = "subscribe";
  if (action === "cancel") {
    eventType = "cancel";
  } else if (existing) {
    const curIsFree = !existing.active || existing.plan === "free";
    const nextIsFree = amount === 0;
    if (curIsFree && !nextIsFree) eventType = "upgrade";
    else if (!curIsFree && nextIsFree) eventType = "downgrade";
    else eventType = "renew";
  }

  const upsert = {
    user_id: user.id,
    plan: amount > 0 ? plan : "free",
    billing_period: amount > 0 ? billingPeriod : null,
    amount_paid: amount,
    active: action !== "cancel",
    expires_at: action === "cancel" ? now.toISOString() : expires.toISOString(),
  };

  const { data: row, error } = await supabase
    .from("subscriptions")
    .upsert(upsert, { onConflict: "user_id" })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await supabase.from("subscription_events").insert({
    user_id: user.id,
    event_type: eventType,
    plan: upsert.plan,
    billing_period: upsert.billing_period,
    amount: upsert.amount_paid,
  });

  return NextResponse.json({ sub: row });
}
