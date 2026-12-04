-- ============================================================================
-- StuVity: subscription entitlement RPC + tighten anonymous (anon) grants
--
-- Defense-in-depth hardening. The base schema granted blanket ALL on every table
-- to anon, authenticated and service_role (including via ALTER DEFAULT
-- PRIVILEGES, which auto-exposed every FUTURE table to anonymous writes). This
-- migration:
--   1. adds stuvity.has_active_subscription(uuid) -- a stable, server-side
--      entitlement check for paywall / plan gating;
--   2. removes anonymous WRITE grants from tables that must not be anonymously
--      writable (and removes ALL anon grants from fully-private user tables),
--      while leaving the RLS policies and the intended public-read tables intact.
--
-- Idempotent: safe to run more than once. Authored for review only -- it is
-- NOT applied to a live database.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Subscription entitlement RPC
--    SECURITY DEFINER so the function can read stuvity.subscriptions even
--    though the anon role no longer holds a direct SELECT grant on that table.
-- ---------------------------------------------------------------------------

create or replace function stuvity.has_active_subscription(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = stuvity, public
as $$
  select coalesce(
    (select true
       from stuvity.subscriptions
      where user_id = p_user
        and plan = 'pro'
        and active = true
        and expires_at > now()),
    false
  );
$$;

grant execute on function stuvity.has_active_subscription(uuid) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Revoke blanket anon grants (defense-in-depth)
--    Fully-private user tables: anon gets NO access at all. RLS already blocks
--    reads/writes here (anon has no auth.uid()); removing the underlying grants
--    adds a backstop if a policy is ever misconfigured or RLS is bypassed.
-- ---------------------------------------------------------------------------

revoke all on table stuvity.profiles from anon;
revoke all on table stuvity.study_sessions from anon;
revoke all on table stuvity.study_progress from anon;
revoke all on table stuvity.subscriptions from anon;
revoke all on table stuvity.subscription_events from anon;
revoke all on table stuvity.ai_usage from anon;

-- Public-read tables: anon keeps SELECT (drives resource / quote / announcement
-- browsing, per their RLS policies) but must never write.

revoke insert, update, delete on table stuvity.resources from anon;
revoke insert, update, delete on table stuvity.daily_quotes from anon;
revoke insert, update, delete on table stuvity.announcements from anon;

-- support_requests intentionally keeps anonymous INSERT (contact form); its
-- row-level policies already gate what anon may read/update.

-- ---------------------------------------------------------------------------
-- 3. Stop FUTURE tables in stuvity from inheriting all-grants to anon.
--    The base schema's ALTER DEFAULT PRIVILEGES exposed every new table to
--    anonymous writes; reset that default for anon (unauthenticated and
--    service_role defaults are unchanged).
-- ---------------------------------------------------------------------------

alter default privileges in schema stuvity revoke all on tables from anon;
