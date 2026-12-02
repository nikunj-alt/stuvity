-- ============================================================================
-- StuVity database schema (Supabase / PostgreSQL)
-- Mirrors src/lib/supabase/database.types.ts — everything lives in `stuvity`.
-- Includes tables, constraints, indexes, RLS policies, auth triggers,
-- the private `stuvity-books` storage bucket and the daily-quote seed.
-- ============================================================================

create schema if not exists stuvity;

grant usage on schema stuvity to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists stuvity.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  class_level integer check (class_level between 8 and 12),
  stream text check (stream in ('Science', 'Commerce', 'Humanities/Arts')),
  language text not null default 'en' check (language in ('en', 'hi')),
  study_preferences jsonb not null default '{}'::jsonb,
  daily_study_time integer default 60,
  role text not null default 'student' check (role in ('student', 'admin')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists stuvity.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references stuvity.profiles (id) on delete cascade,
  title text not null,
  subject text,
  chapter text,
  session_date date not null,
  start_time time,
  end_time time,
  target_type text not null default 'new' check (target_type in ('new', 'revision', 'practice')),
  status text not null default 'planned' check (status in ('planned', 'completed', 'missed', 'skipped')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists stuvity.study_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references stuvity.profiles (id) on delete cascade,
  progress_date date not null,
  total_minutes integer not null default 0,
  sessions_completed integer not null default 0,
  sessions_planned integer not null default 0,
  streak integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, progress_date)
);

create table if not exists stuvity.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references stuvity.profiles (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  billing_period text check (billing_period in ('monthly', 'yearly')),
  amount_paid integer not null default 0,
  active boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists stuvity.subscription_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references stuvity.profiles (id) on delete cascade,
  event_type text not null check (event_type in ('subscribe', 'upgrade', 'downgrade', 'cancel', 'expire', 'renew')),
  plan text not null default 'free',
  billing_period text,
  amount integer not null default 0,
  occurred_at timestamptz not null default now()
);

create table if not exists stuvity.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references stuvity.profiles (id) on delete cascade,
  model text,
  mode text,
  subject text,
  tokens_in integer not null default 0,
  tokens_out integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists stuvity.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  class_level integer check (class_level between 8 and 12),
  stream text check (stream in ('Science', 'Commerce', 'Humanities/Arts')),
  subject text,
  chapter text,
  resource_type text check (resource_type in ('notes', 'summary', 'material', 'revision', 'worksheet', 'sample_paper', 'questions', 'document')),
  storage_path text,
  file_type text,
  file_size bigint,
  uploaded_by uuid references stuvity.profiles (id) on delete set null,
  downloads_count integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists stuvity.daily_quotes (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  author text,
  category text,
  used_on date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists stuvity.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists stuvity.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references stuvity.profiles (id) on delete set null,
  name text not null,
  email text not null,
  category text,
  subject text,
  message text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'closed')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists study_sessions_user_date_idx on stuvity.study_sessions (user_id, session_date);
create index if not exists study_progress_user_date_idx on stuvity.study_progress (user_id, progress_date);
create index if not exists ai_usage_user_created_idx on stuvity.ai_usage (user_id, created_at desc);
create index if not exists resources_published_created_idx on stuvity.resources (published, created_at desc);
create index if not exists daily_quotes_active_idx on stuvity.daily_quotes (active);
create index if not exists support_requests_created_idx on stuvity.support_requests (created_at desc);

-- ---------------------------------------------------------------------------
-- Functions & triggers
-- ---------------------------------------------------------------------------

create or replace function stuvity.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function stuvity.is_admin()
returns boolean
language sql
stable
security definer
set search_path = stuvity, public
as $$
  select exists (
    select 1 from stuvity.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Users may edit their own profile but must never promote themselves.
create or replace function stuvity.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = stuvity, public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not stuvity.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

-- Create the profile row for every new auth user (email, OAuth, invites).
create or replace function stuvity.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = stuvity, public
as $$
begin
  insert into stuvity.profiles (id, full_name, email, class_level, stream, language)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, ''), '@', 1)),
    new.email,
    case
      when (new.raw_user_meta_data ->> 'class_level') ~ '^[0-9]{1,2}$'
       and (new.raw_user_meta_data ->> 'class_level')::int between 8 and 12
      then (new.raw_user_meta_data ->> 'class_level')::int
      else null
    end,
    case
      when new.raw_user_meta_data ->> 'stream' in ('Science', 'Commerce', 'Humanities/Arts')
      then new.raw_user_meta_data ->> 'stream'
      else null
    end,
    case
      when new.raw_user_meta_data ->> 'language' in ('en', 'hi')
      then new.raw_user_meta_data ->> 'language'
      else 'en'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function stuvity.handle_new_user();

drop trigger if exists trg_profiles_updated_at on stuvity.profiles;
create trigger trg_profiles_updated_at before update on stuvity.profiles
  for each row execute function stuvity.handle_updated_at();

drop trigger if exists trg_profiles_protect_role on stuvity.profiles;
create trigger trg_profiles_protect_role before update on stuvity.profiles
  for each row execute function stuvity.protect_profile_role();

drop trigger if exists trg_sessions_updated_at on stuvity.study_sessions;
create trigger trg_sessions_updated_at before update on stuvity.study_sessions
  for each row execute function stuvity.handle_updated_at();

drop trigger if exists trg_progress_updated_at on stuvity.study_progress;
create trigger trg_progress_updated_at before update on stuvity.study_progress
  for each row execute function stuvity.handle_updated_at();

drop trigger if exists trg_subscriptions_updated_at on stuvity.subscriptions;
create trigger trg_subscriptions_updated_at before update on stuvity.subscriptions
  for each row execute function stuvity.handle_updated_at();

drop trigger if exists trg_resources_updated_at on stuvity.resources;
create trigger trg_resources_updated_at before update on stuvity.resources
  for each row execute function stuvity.handle_updated_at();

drop trigger if exists trg_announcements_updated_at on stuvity.announcements;
create trigger trg_announcements_updated_at before update on stuvity.announcements
  for each row execute function stuvity.handle_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table stuvity.profiles enable row level security;
alter table stuvity.study_sessions enable row level security;
alter table stuvity.study_progress enable row level security;
alter table stuvity.subscriptions enable row level security;
alter table stuvity.subscription_events enable row level security;
alter table stuvity.ai_usage enable row level security;
alter table stuvity.resources enable row level security;
alter table stuvity.daily_quotes enable row level security;
alter table stuvity.announcements enable row level security;
alter table stuvity.support_requests enable row level security;

-- profiles
drop policy if exists profiles_select_self on stuvity.profiles;
create policy profiles_select_self on stuvity.profiles
  for select to public using (id = auth.uid() or stuvity.is_admin());

drop policy if exists profiles_insert_self on stuvity.profiles;
create policy profiles_insert_self on stuvity.profiles
  for insert to public with check (id = auth.uid());

drop policy if exists profiles_update_self on stuvity.profiles;
create policy profiles_update_self on stuvity.profiles
  for update to public using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists profiles_update_admin on stuvity.profiles;
create policy profiles_update_admin on stuvity.profiles
  for update to public using (stuvity.is_admin()) with check (stuvity.is_admin());

drop policy if exists profiles_delete_admin on stuvity.profiles;
create policy profiles_delete_admin on stuvity.profiles
  for delete to public using (stuvity.is_admin());

-- study_sessions
drop policy if exists sessions_user on stuvity.study_sessions;
create policy sessions_user on stuvity.study_sessions
  for all to public
  using (user_id = auth.uid() or stuvity.is_admin())
  with check (user_id = auth.uid() or stuvity.is_admin());

-- study_progress
drop policy if exists progress_user on stuvity.study_progress;
create policy progress_user on stuvity.study_progress
  for all to public
  using (user_id = auth.uid() or stuvity.is_admin())
  with check (user_id = auth.uid() or stuvity.is_admin());

-- subscriptions
drop policy if exists subscriptions_user on stuvity.subscriptions;
create policy subscriptions_user on stuvity.subscriptions
  for all to public
  using (user_id = auth.uid() or stuvity.is_admin())
  with check (user_id = auth.uid() or stuvity.is_admin());

-- subscription_events
drop policy if exists sub_events_user on stuvity.subscription_events;
create policy sub_events_user on stuvity.subscription_events
  for select to public using (user_id = auth.uid() or stuvity.is_admin());

drop policy if exists sub_events_admin on stuvity.subscription_events;
create policy sub_events_admin on stuvity.subscription_events
  for insert to public with check (user_id = auth.uid() or stuvity.is_admin());

-- ai_usage
drop policy if exists ai_usage_user on stuvity.ai_usage;
create policy ai_usage_user on stuvity.ai_usage
  for all to public
  using (user_id = auth.uid() or stuvity.is_admin())
  with check (user_id = auth.uid() or stuvity.is_admin());

-- resources
drop policy if exists resources_select on stuvity.resources;
create policy resources_select on stuvity.resources
  for select to public using (published = true);

drop policy if exists resources_admin on stuvity.resources;
create policy resources_admin on stuvity.resources
  for all to public
  using (stuvity.is_admin())
  with check (stuvity.is_admin());

-- daily_quotes
drop policy if exists quotes_select on stuvity.daily_quotes;
create policy quotes_select on stuvity.daily_quotes
  for select to public using (active = true);

drop policy if exists quotes_admin on stuvity.daily_quotes;
create policy quotes_admin on stuvity.daily_quotes
  for all to public
  using (stuvity.is_admin())
  with check (stuvity.is_admin());

-- announcements
drop policy if exists announcements_select on stuvity.announcements;
create policy announcements_select on stuvity.announcements
  for select to public using (published = true);

drop policy if exists announcements_admin on stuvity.announcements;
create policy announcements_admin on stuvity.announcements
  for all to public
  using (stuvity.is_admin())
  with check (stuvity.is_admin());

-- support_requests
drop policy if exists support_insert on stuvity.support_requests;
create policy support_insert on stuvity.support_requests
  for insert to public with check (true);

drop policy if exists support_select on stuvity.support_requests;
create policy support_select on stuvity.support_requests
  for select to public using (user_id = auth.uid() or stuvity.is_admin());

drop policy if exists support_admin on stuvity.support_requests;
create policy support_admin on stuvity.support_requests
  for update to public using (stuvity.is_admin()) with check (stuvity.is_admin());

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

grant all on all tables in schema stuvity to anon, authenticated, service_role;
grant execute on all functions in schema stuvity to anon, authenticated, service_role;

alter default privileges in schema stuvity grant all on tables to anon, authenticated, service_role;
alter default privileges in schema stuvity grant execute on functions to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Storage: private bucket for Padhaku Corner files
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('stuvity-books', 'stuvity-books', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists stuvity_books_select on storage.objects;
create policy stuvity_books_select on storage.objects
  for select to authenticated using (bucket_id = 'stuvity-books');

drop policy if exists stuvity_books_admin_insert on storage.objects;
create policy stuvity_books_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'stuvity-books' and stuvity.is_admin());

drop policy if exists stuvity_books_admin_update on storage.objects;
create policy stuvity_books_admin_update on storage.objects
  for update to authenticated using (bucket_id = 'stuvity-books' and stuvity.is_admin());

drop policy if exists stuvity_books_admin_delete on storage.objects;
create policy stuvity_books_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'stuvity-books' and stuvity.is_admin());

-- ---------------------------------------------------------------------------
-- Seed: daily quotes shown on the home dashboard
-- ---------------------------------------------------------------------------

insert into stuvity.daily_quotes (text, author, category)
select v.text, v.author, v.category
from (values
  ('Discipline is choosing between what you want now and what you want most.', 'Abraham Lincoln', 'motivation'),
  ('The secret of getting ahead is getting started.', 'Mark Twain', 'motivation'),
  ('Success is the sum of small efforts, repeated day in and day out.', 'Robert Collier', 'study'),
  ('Do not wait to strike till the iron is hot; but make it hot by striking.', 'William Butler Yeats', 'motivation'),
  ('It always seems impossible until it is done.', 'Nelson Mandela', 'study'),
  ('Learning never exhausts the mind.', 'Leonardo da Vinci', 'study'),
  ('The beautiful thing about learning is that no one can take it away from you.', 'B.B. King', 'study'),
  ('Education is the most powerful weapon which you can use to change the world.', 'Nelson Mandela', 'study'),
  ('Push yourself, because no one else is going to do it for you.', 'Unknown', 'motivation'),
  ('Start where you are. Use what you have. Do what you can.', 'Arthur Ashe', 'motivation'),
  ('Strive for progress, not perfection.', 'Unknown', 'study'),
  ('Your only limit is your mind.', 'Unknown', 'motivation')
) as v(text, author, category)
where not exists (select 1 from stuvity.daily_quotes);
