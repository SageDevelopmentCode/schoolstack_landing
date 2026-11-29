-- Promoted to supabase/migrations/20261179_lock_down_parent_writes_and_file_reads.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.
-- Wrapped in one transaction: if any statement fails, no policy is left dropped.
-- Run after: 20261178_rls_initplan_and_fk_indexes.sql

begin;

-- Phase 1 security hardening (school admin portal audit, 2026-11-28).
--
-- Parents can call PostgREST and Storage directly with the browser anon key and their own
-- session, so RLS is the only thing between them and these rows. Every legitimate parent flow
-- that writes to the tables below already goes through a server route using the service role
-- (applicant bootstrap, submit, checklist items, autopay, payment methods), so the guardian
-- write policies removed here have no callers. The one parent write that stays is the browser
-- draft save on `applications` (responses + acknowledgments), which keeps working.
--
-- 1. application-files storage: "Org members read" let any active member (every parent and
--    applicant) read every family's uploads. Staff-only now; guardians keep their own-file,
--    checklist and template policies.
-- 2. applications: guardians may only change responses/acknowledgments, and may only insert
--    fresh drafts. Status, fees and timestamps are server-owned.
-- 3. enrollment_checklists / enrollment_checklist_items / tuition_billing_accounts /
--    family_payment_methods: guardian write policies dropped (read policies are separate).
-- 4. organizations: plan, status, slug and crm_school_id are platform-owned.
-- 5. student/guardian/staff photo buckets: the anon "Public read" SELECT policies let anyone
--    list every school's photos. Buckets stay public (known URLs keep working); listing and
--    upsert reads are limited to the org admins and platform admins who manage them.
-- 6. activity_events: inserts must target an org the caller belongs to.
-- 7. message threads: only staff and the service role add threads or participants.
-- 8. document_signatures: the signer must be the caller.

-- ── Shared: is the current statement from an end user who is not an org/platform admin? ─────
-- SECURITY INVOKER on purpose: `current_user` must be the caller's role. Statements from the
-- service role, from postgres (migrations, tests) or from inside SECURITY DEFINER functions
-- (owned by postgres) are trusted and skip the guards.
create or replace function public.is_restricted_end_user(p_organization_id uuid)
returns boolean
language plpgsql
stable
set search_path = public
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return false;
  end if;
  if public.is_platform_admin() then
    return false;
  end if;
  if p_organization_id is not null and public.user_is_org_admin(p_organization_id) then
    return false;
  end if;
  return true;
end;
$$;

revoke all on function public.is_restricted_end_user(uuid) from public;
-- The guard triggers call this on every write, whoever the caller is (service role included).
grant execute on function public.is_restricted_end_user(uuid) to authenticated, anon, service_role;

-- ── 1. application-files storage ─────────────────────────────────────────────────────────────
drop policy if exists "Org members read application-files storage" on storage.objects;
drop policy if exists "Staff read application-files storage" on storage.objects;
create policy "Staff read application-files storage"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'application-files'
    and public.user_is_staff_org_member(public.application_file_storage_org_id(name))
  );

-- ── 2. applications: column guard for parents ────────────────────────────────────────────────
create or replace function public.guard_applications_end_user_write()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  allowed_changes constant text[] := array['responses', 'acknowledgments', 'updated_at'];
begin
  if not public.is_restricted_end_user(new.organization_id) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'draft'
      or new.fee_status not in ('not_required', 'pending')
      or new.fee_paid_at is not null
      or new.submitted_at is not null
      or new.student_id is not null
    then
      raise exception 'Applications can only be started as drafts.'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if (to_jsonb(new) - allowed_changes) is distinct from (to_jsonb(old) - allowed_changes) then
    raise exception 'Only application answers can be changed here.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_applications_end_user_write on public.applications;
create trigger guard_applications_end_user_write
  before insert or update on public.applications
  for each row execute function public.guard_applications_end_user_write();

-- ── 3. Enrollment and billing: guardian writes go through server routes only ─────────────────
drop policy if exists "Guardians can update own enrollment checklist items"
  on public.enrollment_checklist_items;
drop policy if exists "Guardians can update own enrollment checklists"
  on public.enrollment_checklists;
drop policy if exists "Guardians update own tuition_billing_accounts"
  on public.tuition_billing_accounts;
-- "Guardians read own family_payment_methods" and the family-portal read policy stay.
drop policy if exists "Guardians manage own family_payment_methods"
  on public.family_payment_methods;

-- ── 4. organizations: platform-owned columns ─────────────────────────────────────────────────
create or replace function public.guard_organizations_end_user_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_platform_admin() then
    return new;
  end if;

  if new.id is distinct from old.id
    or new.plan is distinct from old.plan
    or new.status is distinct from old.status
    or new.slug is distinct from old.slug
    or new.crm_school_id is distinct from old.crm_school_id
  then
    raise exception 'Plan, status and address changes are made by MudKitchen.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_organizations_end_user_write on public.organizations;
create trigger guard_organizations_end_user_write
  before update on public.organizations
  for each row execute function public.guard_organizations_end_user_write();

-- ── 5. Profile photo buckets: no public listing ──────────────────────────────────────────────
drop policy if exists "Public read student-photos storage" on storage.objects;
drop policy if exists "Public read guardian-photos storage" on storage.objects;
drop policy if exists "Public read staff-photos storage" on storage.objects;

drop policy if exists "Org admins read student-photos storage" on storage.objects;
create policy "Org admins read student-photos storage"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'student-photos'
    and public.user_is_org_admin(public.student_photos_storage_org_id(name))
  );

drop policy if exists "Org admins read guardian-photos storage" on storage.objects;
create policy "Org admins read guardian-photos storage"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'guardian-photos'
    and public.user_is_org_admin(public.guardian_photos_storage_org_id(name))
  );

drop policy if exists "Org admins read staff-photos storage" on storage.objects;
create policy "Org admins read staff-photos storage"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'staff-photos'
    and public.user_is_org_admin(public.staff_photos_storage_org_id(name))
  );

-- ── 6. activity_events: only into your own school ────────────────────────────────────────────
drop policy if exists "Authenticated users insert activity_events" on public.activity_events;
create policy "Authenticated users insert activity_events"
  on public.activity_events
  for insert
  to authenticated
  with check (
    (actor_user_id is null or actor_user_id = (select auth.uid()))
    and (
      organization_id is null
      or public.user_is_active_org_member(organization_id)
      or public.is_platform_admin()
    )
  );

-- ── 7. Message threads: participants can't add people ────────────────────────────────────────
-- Org admins and platform admins keep their "manage" policies; server routes use the service role.
drop policy if exists "Participants insert message_threads" on public.message_threads;
drop policy if exists "Participants insert message_thread_participants"
  on public.message_thread_participants;

-- ── 8. document_signatures: sign as yourself ─────────────────────────────────────────────────
drop policy if exists "Guardians can insert document signatures" on public.document_signatures;
create policy "Guardians can insert document signatures"
  on public.document_signatures
  for insert
  to authenticated
  with check (
    public.user_is_active_org_member(organization_id)
    and signed_by_user_id = (select auth.uid())
  );

commit;
