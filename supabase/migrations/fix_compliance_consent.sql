-- ============================================================================
-- StuVity: parental consent + age schema (India DPDP compliance)
--
-- Purpose: make the "anonymized, consent-based" AI-tutor claim verifiable by
-- giving the app a schema to record a child user's declared age and verifiable
-- parental/guardian consent. Adds:
--   1. age/consent columns on stuvity.profiles;
--   2. a stuvity.consent_records audit table holding the provenance of each
--      consent decision (type, status, guardian contact reference, timestamps).
--
-- Idempotent: safe to run repeatedly (all guards use IF NOT EXISTS / drop-if-
-- exists). Authored for review only -- it is NOT applied to a live database.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Profiles: declared age + parental consent
-- ---------------------------------------------------------------------------

alter table stuvity.profiles
  add column if not exists age_declared integer check (age_declared between 3 and 120),
  add column if not exists parental_consent boolean not null default false,
  add column if not exists consent_at timestamptz,
  add column if not exists guardian_verification text;

comment on column stuvity.profiles.age_declared is
  'Age declared by the user at sign-up / onboarding (basis for DPDP minor handling).';
comment on column stuvity.profiles.parental_consent is
  'True when a verifiable parental/guardian consent record exists for this user.';
comment on column stuvity.profiles.consent_at is
  'Timestamp of the most recent verified parental consent.';
comment on column stuvity.profiles.guardian_verification is
  'Verification evidence reference (e.g. consent record id / token / guardian info).';

-- ---------------------------------------------------------------------------
-- 2. Consent records (verifiable provenance)
-- ---------------------------------------------------------------------------

create table if not exists stuvity.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references stuvity.profiles (id) on delete cascade,
  type text not null default 'parental'
    check (type in ('parental', 'guardian', 'age_verification')),
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'revoked', 'expired')),
  phone text,
  email text,
  created_at timestamptz not null default now()
);

comment on table stuvity.consent_records is
  'Audit trail of verifiable parental/guardian consent decisions (India DPDP).';
comment on column stuvity.consent_records.type is
  'Kind of consent / verification recorded.';
comment on column stuvity.consent_records.status is
  'Lifecycle state of the consent record.';
comment on column stuvity.consent_records.phone is
  'Guardian contact reference (phone) used to verify consent, if applicable.';
comment on column stuvity.consent_records.email is
  'Guardian contact reference (email) used to verify consent, if applicable.';

create index if not exists consent_records_user_idx
  on stuvity.consent_records (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 3. Row level security (mirrors the rest of the stuvity schema)
-- ---------------------------------------------------------------------------

alter table stuvity.consent_records enable row level security;

drop policy if exists consent_records_select_self on stuvity.consent_records;
create policy consent_records_select_self on stuvity.consent_records
  for select to public using (user_id = auth.uid() or stuvity.is_admin());

drop policy if exists consent_records_insert_self on stuvity.consent_records;
create policy consent_records_insert_self on stuvity.consent_records
  for insert to public with check (user_id = auth.uid() or stuvity.is_admin());

drop policy if exists consent_records_admin on stuvity.consent_records;
create policy consent_records_admin on stuvity.consent_records
  for all to public
  using (stuvity.is_admin())
  with check (stuvity.is_admin());
