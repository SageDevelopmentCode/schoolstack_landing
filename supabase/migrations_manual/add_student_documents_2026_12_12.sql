-- Promoted to supabase/migrations/20261195_add_student_documents.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.
-- Then run grant_student_documents_storage_org_id_2026_12_12.sql immediately after.
-- The storage policy calls student_documents_storage_org_id, which has no EXECUTE until that grant file runs.

-- Student documents: files a school attaches to one student (education plans,
-- evaluations, progress reports). Admins choose whether the family can see each
-- one and which staff can: admins only, the student's teachers, all staff, or
-- named staff members. Families can acknowledge ("I've read this").
-- Run after: 20261185_organization_settings_public_grants.sql

create table if not exists public.student_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null default 'other'
    check (category in ('education_plan', 'evaluation', 'progress_report', 'medical', 'other')),
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint not null default 0,
  family_visible boolean not null default false,
  staff_access text not null default 'assigned_teachers'
    check (staff_access in ('admins_only', 'assigned_teachers', 'all_staff', 'selected_staff')),
  uploaded_by_user_id uuid references auth.users(id) on delete set null,
  uploaded_by_name text,
  shared_with_family_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_documents_org_student_idx
  on public.student_documents (organization_id, student_id, created_at desc);

create index if not exists student_documents_org_created_idx
  on public.student_documents (organization_id, created_at desc);

drop trigger if exists on_student_documents_updated on public.student_documents;
create trigger on_student_documents_updated
  before update on public.student_documents
  for each row execute procedure public.handle_updated_at();

create table if not exists public.student_document_staff_access (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  document_id uuid not null references public.student_documents(id) on delete cascade,
  staff_member_id uuid not null references public.staff_members(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (document_id, staff_member_id)
);

create index if not exists student_document_staff_access_staff_idx
  on public.student_document_staff_access (staff_member_id);

create table if not exists public.student_document_acknowledgements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  document_id uuid not null references public.student_documents(id) on delete cascade,
  family_id uuid references public.families(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  acknowledged_by_name text,
  acknowledged_at timestamptz not null default now(),
  unique (document_id, user_id)
);

create index if not exists student_document_acknowledgements_document_idx
  on public.student_document_acknowledgements (document_id);

-- Is the signed-in user one of this student's teachers? Same set the admin
-- drawer's Teachers column shows: direct student_teacher_assignments plus lead
-- teachers of the classrooms on the student's enrolled enrollments.
create or replace function public.user_is_teacher_for_student(
  p_organization_id uuid,
  p_student_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.student_teacher_assignments sta
    join public.staff_members sm on sm.id = sta.staff_member_id
    where sta.organization_id = p_organization_id
      and sta.student_id = p_student_id
      and sm.user_id in (select public.portal_account_link_peer_user_ids(p_organization_id))
  )
  or exists (
    select 1
    from public.enrollments e
    join public.enrollment_classrooms ec on ec.enrollment_id = e.id
    join public.classroom_staff_assignments csa
      on csa.classroom_id = ec.classroom_id and csa.role = 'lead'
    join public.staff_members sm on sm.id = csa.staff_member_id
    where e.organization_id = p_organization_id
      and e.student_id = p_student_id
      and e.status = 'enrolled'
      and sm.user_id in (select public.portal_account_link_peer_user_ids(p_organization_id))
  );
$$;

create or replace function public.user_can_view_student_document(p_document_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  d public.student_documents%rowtype;
begin
  select * into d from public.student_documents where id = p_document_id;
  if not found then
    return false;
  end if;

  if public.is_platform_admin() or public.user_is_org_admin(d.organization_id) then
    return true;
  end if;

  if d.archived_at is not null then
    return false;
  end if;

  if d.family_visible and public.user_is_guardian_for_student(d.student_id) then
    return true;
  end if;

  if not public.user_is_staff_org_member(d.organization_id) then
    return false;
  end if;

  return case d.staff_access
    when 'all_staff' then true
    when 'assigned_teachers' then public.user_is_teacher_for_student(d.organization_id, d.student_id)
    when 'selected_staff' then exists (
      select 1
      from public.student_document_staff_access a
      join public.staff_members sm on sm.id = a.staff_member_id
      where a.document_id = d.id
        and sm.user_id in (select public.portal_account_link_peer_user_ids(d.organization_id))
    )
    else false
  end;
end;
$$;

revoke all on function public.user_is_teacher_for_student(uuid, uuid) from public, anon;
revoke all on function public.user_can_view_student_document(uuid) from public, anon;
grant execute on function public.user_is_teacher_for_student(uuid, uuid) to authenticated, service_role;
grant execute on function public.user_can_view_student_document(uuid) to authenticated, service_role;

alter table public.student_documents enable row level security;
alter table public.student_document_staff_access enable row level security;
alter table public.student_document_acknowledgements enable row level security;

-- student_documents
create policy "Platform admins manage student_documents"
  on public.student_documents for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy "Org admins manage student_documents"
  on public.student_documents for all to authenticated
  using (public.user_is_org_admin(organization_id))
  with check (public.user_is_org_admin(organization_id));

create policy "Allowed viewers read student_documents"
  on public.student_documents for select to authenticated
  using (public.user_can_view_student_document(id));

-- student_document_staff_access (admins only; staff learn their access via the helper)
create policy "Platform admins manage student_document_staff_access"
  on public.student_document_staff_access for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy "Org admins manage student_document_staff_access"
  on public.student_document_staff_access for all to authenticated
  using (public.user_is_org_admin(organization_id))
  with check (public.user_is_org_admin(organization_id));

-- student_document_acknowledgements
create policy "Platform admins manage student_document_acknowledgements"
  on public.student_document_acknowledgements for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy "Org admins read student_document_acknowledgements"
  on public.student_document_acknowledgements for select to authenticated
  using (public.user_is_org_admin(organization_id));

create policy "Guardians read own student_document_acknowledgements"
  on public.student_document_acknowledgements for select to authenticated
  using (
    exists (
      select 1
      from public.student_documents d
      where d.id = document_id
        and d.family_visible
        and d.archived_at is null
        and public.user_is_guardian_for_student(d.student_id)
    )
  );

create policy "Guardians acknowledge visible student_documents"
  on public.student_document_acknowledgements for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.student_documents d
      where d.id = document_id
        and d.organization_id = student_document_acknowledgements.organization_id
        and d.family_visible
        and d.archived_at is null
        and public.user_is_guardian_for_student(d.student_id)
    )
  );

-- Private bucket. Path: {organization_id}/students/{student_id}/{document_id}/{file}
-- Only admins touch storage directly; teachers and families get short-lived
-- signed URLs from API routes after the access check.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-documents',
  'student-documents',
  false,
  20971520,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'image/jpeg',
    'image/png'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.student_documents_storage_org_id(object_path text)
returns uuid
language sql
immutable
as $$
  select nullif((storage.foldername(object_path))[1], '')::uuid;
$$;

create policy "Platform admins manage student-documents storage"
  on storage.objects for all to authenticated
  using (bucket_id = 'student-documents' and public.is_platform_admin())
  with check (bucket_id = 'student-documents' and public.is_platform_admin());

create policy "Org admins manage student-documents storage"
  on storage.objects for all to authenticated
  using (
    bucket_id = 'student-documents'
    and public.user_is_org_admin(public.student_documents_storage_org_id(name))
  )
  with check (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[2] = 'students'
    and public.user_is_org_admin(public.student_documents_storage_org_id(name))
  );
