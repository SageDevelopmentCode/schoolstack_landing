-- Promoted to supabase/migrations/20261204_staff_program_access_linked_families.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.
-- Run after: add_staff_program_access_2027_01_01.sql
-- Safe to re-run.

begin;

-- Program-limited staff keep their own family when their parent login is a separate,
-- linked account.
--
-- 20261202 lets a limited teacher read their own children outside their programs, but only
-- looked at guardians.user_id = auth.uid(). parent_portal_access() also counts linked logins,
-- so a teacher login linked to a parent login could open the parent portal and find no
-- children in it. "Own" now means the caller or a login linked to them at the same school,
-- the same rule as portal_account_link_peer_user_ids().
--
-- Run after: 20261202_staff_program_access.sql
-- Independent of 20261203. No code deploy is required.

-- ── 1. The caller's own family ──────────────────────────────────────────────
-- No arguments, so policies can use them as subqueries that run once per query.

create or replace function public.staff_program_own_family_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select g.family_id
  from public.guardians g
  where g.user_id = auth.uid()
  union
  select g.family_id
  from public.organization_portal_account_link_members me
  join public.organization_portal_account_link_members peer
    on peer.group_id = me.group_id
   and peer.organization_id = me.organization_id
  join public.guardians g
    on g.user_id = peer.user_id
   and g.organization_id = me.organization_id
  where me.user_id = auth.uid();
$$;

create or replace function public.staff_program_own_student_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select s.id
  from public.students s
  where s.family_id in (select public.staff_program_own_family_ids());
$$;

revoke all on function public.staff_program_own_family_ids() from public, anon;
revoke all on function public.staff_program_own_student_ids() from public, anon;
grant execute on function public.staff_program_own_family_ids() to authenticated, service_role;
grant execute on function public.staff_program_own_student_ids() to authenticated, service_role;

-- ── 2. Scope functions ──────────────────────────────────────────────────────
-- Same as 20261202 except for the "own" half. Grants are kept by create or replace.

-- Students enrolled in the caller's programs, plus their own children.
create or replace function public.staff_program_scope_student_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select e.student_id
  from public.enrollments e
  where e.status = 'enrolled'
    and e.program_id in (select public.staff_program_scope_program_ids())
  union
  select public.staff_program_own_student_ids();
$$;

-- Families of those students, plus the caller's own family.
create or replace function public.staff_program_scope_family_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select s.family_id
  from public.students s
  where s.family_id is not null
    and s.id in (select public.staff_program_scope_student_ids())
  union
  select public.staff_program_own_family_ids();
$$;

-- ── 3. Policies that checked the current login themselves ───────────────────

-- Own children only, not every student in scope: a learner in the caller's program can
-- also be enrolled in a program the caller wasn't given.
drop policy if exists "Limited staff read only their programs" on public.enrollments;
create policy "Limited staff read only their programs"
  on public.enrollments as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id in (select public.staff_program_scope_program_ids())
    or student_id in (select public.staff_program_own_student_ids())
  );

-- created_by covers drafts that have no family yet.
drop policy if exists "Limited staff read only their programs" on public.applications;
create policy "Limited staff read only their programs"
  on public.applications as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id in (select public.staff_program_scope_program_ids())
    or family_id in (select public.staff_program_own_family_ids())
    or created_by_user_id in (
      select public.portal_account_link_peer_user_ids(organization_id)
    )
  );

drop policy if exists "Limited staff read only their programs" on public.admissions_scheduled_visits;
create policy "Limited staff read only their programs"
  on public.admissions_scheduled_visits as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or application_id in (select a.id from public.applications a)
    or family_id in (select public.staff_program_own_family_ids())
  );

drop policy if exists "Limited staff read only their programs" on public.document_signatures;
create policy "Limited staff read only their programs"
  on public.document_signatures as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or signed_by_user_id in (
      select public.portal_account_link_peer_user_ids(organization_id)
    )
    or id in (
      select i.document_signature_id
      from public.enrollment_checklist_items i
      where i.document_signature_id is not null
    )
  );

commit;
