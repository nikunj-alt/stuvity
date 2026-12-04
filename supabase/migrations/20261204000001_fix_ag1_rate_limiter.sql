-- ============================================================================
-- StuVity AG1: atomic fail-closed rate limiter backing state + RPCs
--
-- Backs src/lib/gemini/usage.ts:
--   consumeRateLimit() -> stuvity.consume_rate_limit (advisory-lock serialized)
--   appendGuestUsage()  -> stuvity.record_guest_usage
--
-- Fail-closed contract: if these objects are missing or error, usage.ts
-- throws RateLimitError and the gyani route denies the request (never allows).
--
-- Idempotent (guard with IF NOT EXISTS / create or replace).
-- ============================================================================

create table if not exists stuvity.rate_limit_state (
  key text primary key,
  window_start timestamptz not null default now(),
  count integer not null default 0
);

create or replace function stuvity.consume_rate_limit(
  p_key text,
  p_max integer,
  p_window_ms integer
) returns table(count integer, allowed boolean, reset_at timestamptz)
language plpgsql
security definer
set search_path = public, stuvity
as $$
declare
  v_window_start timestamptz;
  v_count integer;
begin
  -- serialize concurrent requests for the same limiter key
  perform pg_advisory_xact_lock(hashtext(p_key)::bigint);

  v_window_start := now() - make_interval(secs => (greatest(p_window_ms, 1000) / 1000.0)::float8);

  -- evict expired window rows, then reserve a slot
  delete from stuvity.rate_limit_state
   where key = p_key and window_start < v_window_start;

  insert into stuvity.rate_limit_state (key, window_start, count)
  values (p_key, now(), 0)
  on conflict (key) do update set window_start = excluded.window_start
   where stuvity.rate_limit_state.window_start < v_window_start;

  update stuvity.rate_limit_state r
     set count = r.count + 1
   where r.key = p_key
   returning r.count into v_count;

  return query
    select v_count, v_count <= p_max,
           now() + make_interval(secs => (p_window_ms / 1000.0)::float8);
end;
$$;

revoke all on function stuvity.consume_rate_limit(text, integer, integer) from public;
grant execute on function stuvity.consume_rate_limit(text, integer, integer) to anon, authenticated;

create table if not exists stuvity.guest_usage (
  key text primary key,
  created_at timestamptz not null default now(),
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  model text,
  mode text
);

create or replace function stuvity.record_guest_usage(
  p_key text,
  p_prompt_tokens integer,
  p_completion_tokens integer,
  p_model text,
  p_mode text
) returns void
language sql
security definer
set search_path = public, stuvity
as $$
  insert into stuvity.guest_usage (key, prompt_tokens, completion_tokens, model, mode)
  values (p_key, p_prompt_tokens, p_completion_tokens, p_model, p_mode);
$$;

revoke all on function stuvity.record_guest_usage(text, integer, integer, text, text) from public;
grant execute on function stuvity.record_guest_usage(text, integer, integer, text, text) to anon, authenticated;
