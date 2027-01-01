-- Promoted to supabase/migrations/20261202_staff_program_access.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.
-- Run before deploying the app code that reads staff_members.program_access.
-- Run after: add_tuition_invoice_request_key_2026_12_15.sql
-- Safe to re-run.

-- Limit a staff member's portal to certain programs.
--
-- staff_members.program_access is 'all' (whole school, the default) or 'selected'
-- (only the programs in staff_program_access). The mode is explicit on purpose:
-- deleting a program removes its access row, and a limited person with no rows left
-- sees no program instead of the whole school.
--
-- Teacher pages on web and the mobile app read Supabase with the staff member's own
-- session, so the limit is enforced here with RESTRICTIVE policies. They are ANDed with
-- the existing policies and change nothing for anyone who isn't limited. Server routes
-- that use the service role apply the same scope in src/lib/staff/staff-program-scope.ts.
--
-- Run after: 20261201_tuition_invoice_request_key.sql
-- Safe to apply before the code deploy: nobody is limited until an admin chooses it.

-- ── 1. Data ─────────────────────────────────────────────────────────────────

alter table public.staff_members
  add column if not exists program_access text not null default 'all';

alter table public.staff_members
  drop constraint if exists staff_members_program_access_check;
alter table public.staff_members
  add constraint staff_members_program_access_check
  check (program_access in ('all', 'selected'));

create table if not exists public.staff_program_access (
  staff_member_id  uuid not null references public.staff_members(id) on delete cascade,
  program_id       uuid not null references public.programs(id) on delete cascade,
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  created_at       timestamptz not null default now(),
  primary key (staff_member_id, program_id)
);

create index if not exists staff_program_access_program_id_idx
  on public.staff_program_access (program_id);
create index if not exists staff_program_access_organization_id_idx
  on public.staff_program_access (organization_id);

alter table public.staff_program_access enable row level security;

revoke all on public.staff_program_access from anon, authenticated;
grant select on public.staff_program_access to authenticated;
grant all on public.staff_program_access to service_role;

-- Writes go through set_staff_program_access (service role), so there is no write policy.
drop policy if exists "Staff read staff_program_access" on public.staff_program_access;
create policy "Staff read staff_program_access"
  on public.staff_program_access
  for select
  to authenticated
  using (public.is_platform_admin() or public.user_is_staff_org_member(organization_id));

-- ── 2. Save mode and programs together ──────────────────────────────────────

create or replace function public.set_staff_program_access(
  p_organization_id uuid,
  p_staff_member_id uuid,
  p_program_access text,
  p_program_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_program_ids uuid[];
  v_found integer;
begin
  if p_program_access is null or p_program_access not in ('all', 'selected') then
    raise exception 'staff_program_access:invalid_mode';
  end if;

  perform 1
  from public.staff_members
  where id = p_staff_member_id
    and organization_id = p_organization_id
  for update;
  if not found then
    raise exception 'staff_program_access:staff_not_found';
  end if;

  select coalesce(array_agg(distinct id), '{}')
  into v_program_ids
  from unnest(coalesce(p_program_ids, '{}'::uuid[])) as id
  where id is not null and p_program_access = 'selected';

  if p_program_access = 'selected' then
    if cardinality(v_program_ids) = 0 then
      raise exception 'staff_program_access:no_programs';
    end if;

    select count(*) into v_found
    from public.programs
    where organization_id = p_organization_id
      and id = any(v_program_ids);
    if v_found <> cardinality(v_program_ids) then
      raise exception 'staff_program_access:invalid_program';
    end if;
  end if;

  delete from public.staff_program_access
  where staff_member_id = p_staff_member_id;

  insert into public.staff_program_access (staff_member_id, program_id, organization_id)
  select p_staff_member_id, id, p_organization_id
  from unnest(v_program_ids) as id;

  update public.staff_members
  set program_access = p_program_access
  where id = p_staff_member_id;
end;
$$;

revoke all on function public.set_staff_program_access(uuid, uuid, text, uuid[])
  from public, anon, authenticated;
grant execute on function public.set_staff_program_access(uuid, uuid, text, uuid[])
  to service_role;

-- ── 3. The caller's scope ───────────────────────────────────────────────────
-- These take no arguments and only describe the caller. Policies use them as
-- uncorrelated subqueries, so each runs once per query, not once per row.

-- Schools where the caller is limited. Linked logins count as one person: they are
-- limited only when every active staff login is, and never when one is an admin.
create or replace function public.staff_program_limited_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  with my_orgs as (
    select m.organization_id
    from public.organization_memberships m
    where m.user_id = auth.uid()
    union
    select l.organization_id
    from public.organization_portal_account_link_members l
    where l.user_id = auth.uid()
  ),
  logins as (
    select o.organization_id, m.role, coalesce(sm.program_access, 'all') as program_access
    from my_orgs o
    cross join lateral public.portal_account_link_peer_user_ids(o.organization_id) as peer(user_id)
    join public.organization_memberships m
      on m.organization_id = o.organization_id
     and m.user_id = peer.user_id
     and m.status = 'active'
    left join public.staff_members sm
      on sm.organization_id = o.organization_id
     and sm.user_id = peer.user_id
  )
  select organization_id
  from logins
  where not public.is_platform_admin()
  group by organization_id
  having bool_or(role in ('teacher', 'staff'))
     and not bool_or(role in ('owner', 'admin'))
     and bool_and(role not in ('teacher', 'staff') or program_access = 'selected');
$$;

-- Programs the caller was given, in the schools where they are limited.
create or replace function public.staff_program_scope_program_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select distinct spa.program_id
  from public.staff_program_limited_org_ids() as limited(organization_id)
  cross join lateral public.portal_account_link_peer_user_ids(limited.organization_id) as peer(user_id)
  join public.organization_memberships m
    on m.organization_id = limited.organization_id
   and m.user_id = peer.user_id
   and m.status = 'active'
   and m.role in ('teacher', 'staff')
  join public.staff_members sm
    on sm.organization_id = limited.organization_id
   and sm.user_id = peer.user_id
  join public.staff_program_access spa
    on spa.staff_member_id = sm.id
   and spa.organization_id = limited.organization_id;
$$;

-- Students enrolled in those programs, plus the caller's own children.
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
  select s.id
  from public.guardians g
  join public.students s on s.family_id = g.family_id
  where g.user_id = auth.uid();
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
  select g.family_id
  from public.guardians g
  where g.user_id = auth.uid();
$$;

revoke all on function public.staff_program_limited_org_ids() from public, anon;
revoke all on function public.staff_program_scope_program_ids() from public, anon;
revoke all on function public.staff_program_scope_student_ids() from public, anon;
revoke all on function public.staff_program_scope_family_ids() from public, anon;
grant execute on function public.staff_program_limited_org_ids() to authenticated, service_role;
grant execute on function public.staff_program_scope_program_ids() to authenticated, service_role;
grant execute on function public.staff_program_scope_student_ids() to authenticated, service_role;
grant execute on function public.staff_program_scope_family_ids() to authenticated, service_role;

-- ── 4. Restrictive read policies ────────────────────────────────────────────
-- Shape: "not limited at this school, or the row is in scope".

drop policy if exists "Limited staff read only their programs" on public.students;
create policy "Limited staff read only their programs"
  on public.students as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or id in (select public.staff_program_scope_student_ids())
  );

drop policy if exists "Limited staff read only their programs" on public.families;
create policy "Limited staff read only their programs"
  on public.families as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or id in (select public.staff_program_scope_family_ids())
  );

drop policy if exists "Limited staff read only their programs" on public.guardians;
create policy "Limited staff read only their programs"
  on public.guardians as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or family_id in (select public.staff_program_scope_family_ids())
    or user_id = (select auth.uid())
  );

drop policy if exists "Limited staff read only their programs" on public.enrollments;
create policy "Limited staff read only their programs"
  on public.enrollments as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id in (select public.staff_program_scope_program_ids())
    or public.user_is_guardian_for_student(student_id)
  );

drop policy if exists "Limited staff read only their programs" on public.applications;
create policy "Limited staff read only their programs"
  on public.applications as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id in (select public.staff_program_scope_program_ids())
    or created_by_user_id = (select auth.uid())
    or (family_id is not null and public.user_is_guardian_for_family(family_id))
  );

drop policy if exists "Limited staff read only their programs" on public.student_health_items;
create policy "Limited staff read only their programs"
  on public.student_health_items as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or student_id in (select public.staff_program_scope_student_ids())
  );

drop policy if exists "Limited staff read only their programs" on public.student_documents;
create policy "Limited staff read only their programs"
  on public.student_documents as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or student_id in (select public.staff_program_scope_student_ids())
  );

drop policy if exists "Limited staff read only their programs" on public.student_teacher_assignments;
create policy "Limited staff read only their programs"
  on public.student_teacher_assignments as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or student_id in (select public.staff_program_scope_student_ids())
  );

drop policy if exists "Limited staff read only their programs" on public.friday_branch_class_enrollments;
create policy "Limited staff read only their programs"
  on public.friday_branch_class_enrollments as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or student_id in (select public.staff_program_scope_student_ids())
  );

-- A classroom with no program is shared, so it stays visible; its learners are still
-- filtered through enrollment_classrooms below.
drop policy if exists "Limited staff read only their programs" on public.classrooms;
create policy "Limited staff read only their programs"
  on public.classrooms as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id is null
    or program_id in (select public.staff_program_scope_program_ids())
  );

-- The tables below hang off a row that is already filtered above, so they ask
-- "can the caller read the parent row?".
drop policy if exists "Limited staff read only their programs" on public.enrollment_classrooms;
create policy "Limited staff read only their programs"
  on public.enrollment_classrooms as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or enrollment_id in (select e.id from public.enrollments e)
  );

drop policy if exists "Limited staff read only their programs" on public.application_files;
create policy "Limited staff read only their programs"
  on public.application_files as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or application_id in (select a.id from public.applications a)
  );

drop policy if exists "Limited staff read only their programs" on public.admissions_scheduled_visits;
create policy "Limited staff read only their programs"
  on public.admissions_scheduled_visits as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or application_id in (select a.id from public.applications a)
    or (family_id is not null and public.user_is_guardian_for_family(family_id))
  );

drop policy if exists "Limited staff read only their programs" on public.enrollment_checklists;
create policy "Limited staff read only their programs"
  on public.enrollment_checklists as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or enrollment_id in (select e.id from public.enrollments e)
    or application_id in (select a.id from public.applications a)
  );

drop policy if exists "Limited staff read only their programs" on public.enrollment_checklist_items;
create policy "Limited staff read only their programs"
  on public.enrollment_checklist_items as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or checklist_id in (select c.id from public.enrollment_checklists c)
  );

drop policy if exists "Limited staff read only their programs" on public.document_signatures;
create policy "Limited staff read only their programs"
  on public.document_signatures as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or signed_by_user_id = (select auth.uid())
    or id in (
      select i.document_signature_id
      from public.enrollment_checklist_items i
      where i.document_signature_id is not null
    )
  );

-- Calendar: school-wide events plus events for their programs (and, for a teacher who is
-- also a parent, their own children's programs).
drop policy if exists "Limited staff read only their programs" on public.organization_events;
create policy "Limited staff read only their programs"
  on public.organization_events as restrictive for select to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id is null
    or program_id in (select public.staff_program_scope_program_ids())
    or program_id in (select e.program_id from public.enrollments e)
  );

-- Staff allowed to manage the calendar write events from the app directly.
drop policy if exists "Limited staff add events only for their programs" on public.organization_events;
create policy "Limited staff add events only for their programs"
  on public.organization_events as restrictive for insert to authenticated
  with check (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id is null
    or program_id in (select public.staff_program_scope_program_ids())
  );

drop policy if exists "Limited staff edit events only for their programs" on public.organization_events;
create policy "Limited staff edit events only for their programs"
  on public.organization_events as restrictive for update to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id is null
    or program_id in (select public.staff_program_scope_program_ids())
  )
  with check (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id is null
    or program_id in (select public.staff_program_scope_program_ids())
  );

drop policy if exists "Limited staff delete events only for their programs" on public.organization_events;
create policy "Limited staff delete events only for their programs"
  on public.organization_events as restrictive for delete to authenticated
  using (
    organization_id not in (select public.staff_program_limited_org_ids())
    or program_id is null
    or program_id in (select public.staff_program_scope_program_ids())
  );

-- Uploaded application and checklist files. Blank template PDFs hold no family data.
drop policy if exists "Limited staff read only their programs' application files" on storage.objects;
create policy "Limited staff read only their programs' application files"
  on storage.objects as restrictive for select to authenticated
  using (
    -- CASE keeps the path parsing away from objects in other buckets.
    case
      when bucket_id <> 'application-files' then true
      when public.application_file_storage_org_id(name) not in (
        select public.staff_program_limited_org_ids()
      ) then true
      when (storage.foldername(name))[2] = 'checklist-templates' then true
      else exists (
          select 1 from public.application_files f
          where f.storage_path = storage.objects.name
        )
        or exists (
          select 1 from public.enrollment_checklist_items i
          where i.storage_path = storage.objects.name
        )
    end
  );
