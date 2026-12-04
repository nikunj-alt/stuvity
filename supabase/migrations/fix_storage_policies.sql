-- ============================================================================
-- Fix storage-bucket leak for the private `stuvity-books` bucket.
--
-- Problem:
--   The original `stuvity_books_select` policy granted SELECT on EVERY object in
--   the private bucket to any authenticated user:
--
--       create policy stuvity_books_select on storage.objects
--         for select to authenticated using (bucket_id = 'stuvity-books');
--
--   Because `storage.objects` enables per-object access, any signed-in student
--   could enumerate the bucket (including unpublished files) and mint signed
--   URLs, bypassing the application-level `published = true` gate that exists
--   only in the server-side `/api/resource-download` route.
--
-- Fix:
--   Narrow the policy so a non-admin authenticated user may only access a
--   storage object when it is referenced by a *published* resource row
--   (`stuvity.resources.published = true`, matched on storage_path). Admins
--   retain full read access via `stuvity.is_admin()`.
--
-- Idempotent: safe to run repeatedly; drops and recreates the policy.
-- ============================================================================

drop policy if exists stuvity_books_select on storage.objects;

create policy stuvity_books_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'stuvity-books'
    and (
      stuvity.is_admin()
      or exists (
        select 1
        from stuvity.resources r
        where r.published = true
          and r.storage_path = storage.objects.name
      )
    )
  );
