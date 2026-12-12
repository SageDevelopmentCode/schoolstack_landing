-- Promoted to supabase/migrations/20261197_scope_student_document_writes_to_school.sql for local/CI.
-- Run this file in the Supabase SQL Editor on remote if that migration has not been applied.
-- Safe to re-run. If step 5 fails, a document row points outside its own folder: look at it before going further.

-- Student documents: keep every write inside one school.
-- The org-admin write policies checked only each row's own organization_id, so
-- an admin of school A (anyone can open a free school) could, through the API
-- with their own session:
--   * add a selected-staff access row in school A pointing at school B's
--     document and their own staff record at school B, and then read that
--     restricted document as B staff;
--   * add a document in school A whose storage_path points at a file in school
--     B's folder, and then open it through the admin file route, which signs
--     storage_path with the service role.
-- Now the document, student, staff member and file path must all belong to the
-- row's school, and the reader ignores access rows from another school.
-- Run after: 20261196_grant_student_documents_storage_org_id.sql

-- 1. Reader: a selected-staff grant counts only within the document's school.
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
        and a.organization_id = d.organization_id
        and sm.organization_id = d.organization_id
        and sm.user_id in (select public.portal_account_link_peer_user_ids(d.organization_id))
    )
    else false
  end;
end;
$$;

revoke all on function public.user_can_view_student_document(uuid) from public, anon;
grant execute on function public.user_can_view_student_document(uuid) to authenticated, service_role;

-- 2. Remove any access row that crosses schools.
delete from public.student_document_staff_access a
where not exists (
    select 1 from public.student_documents d
    where d.id = a.document_id and d.organization_id = a.organization_id
  )
  or not exists (
    select 1 from public.staff_members sm
    where sm.id = a.staff_member_id and sm.organization_id = a.organization_id
  );

-- 3. Access rows: the document and the staff member must be at the row's school.
drop policy if exists "Org admins manage student_document_staff_access"
  on public.student_document_staff_access;
create policy "Org admins manage student_document_staff_access"
  on public.student_document_staff_access for all to authenticated
  using (public.user_is_org_admin(organization_id))
  with check (
    public.user_is_org_admin(organization_id)
    and exists (
      select 1 from public.student_documents d
      where d.id = student_document_staff_access.document_id
        and d.organization_id = student_document_staff_access.organization_id
    )
    and exists (
      select 1 from public.staff_members sm
      where sm.id = student_document_staff_access.staff_member_id
        and sm.organization_id = student_document_staff_access.organization_id
    )
  );

-- 4. Documents: the student must be at the row's school.
drop policy if exists "Org admins manage student_documents" on public.student_documents;
create policy "Org admins manage student_documents"
  on public.student_documents for all to authenticated
  using (public.user_is_org_admin(organization_id))
  with check (
    public.user_is_org_admin(organization_id)
    and exists (
      select 1 from public.students s
      where s.id = student_documents.student_id
        and s.organization_id = student_documents.organization_id
    )
  );

-- 5. The file must live under this document's own folder, for every writer
--    (service role included). Matches buildStudentDocumentStoragePath:
--    {organization_id}/students/{student_id}/{document_id}/{file}
alter table public.student_documents
  drop constraint if exists student_documents_storage_path_scoped;
alter table public.student_documents
  add constraint student_documents_storage_path_scoped check (
    storage_path like organization_id::text || '/students/' || student_id::text || '/' || id::text || '/%'
  );
