-- Promoted to supabase/migrations/20261198_update_student_document_atomic.sql for local/CI.
-- Run this file in the Supabase SQL Editor on remote if that migration has not been applied.
-- Deploy the app code that calls update_student_document_atomic only after this exists.
-- Safe to re-run.

-- Save a student document's fields and its named-staff list in one locked
-- transaction. Before this, the server updated the document, deleted the staff
-- list and inserted the new one as separate requests: a failed insert left the
-- list empty, and two admins saving together could end with both lists.
-- The row lock also decides "first shared with the family" exactly once.

create or replace function public.update_student_document_atomic(
  p_organization_id uuid,
  p_document_id uuid,
  p_patch jsonb,
  p_selected_staff_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_patch jsonb := coalesce(p_patch, '{}'::jsonb);
  v_doc public.student_documents%rowtype;
  v_staff_ids uuid[];
  v_found_count integer;
  v_family_visible boolean;
  v_first_shared boolean := false;
begin
  select *
  into v_doc
  from public.student_documents
  where id = p_document_id
    and organization_id = p_organization_id
  for update;

  if not found then
    raise exception 'student_document:not_found';
  end if;

  if p_selected_staff_ids is not null then
    select coalesce(array_agg(distinct id), '{}')
    into v_staff_ids
    from unnest(p_selected_staff_ids) as id
    where id is not null;

    select count(*)
    into v_found_count
    from public.staff_members
    where organization_id = p_organization_id
      and id = any(v_staff_ids);

    if v_found_count <> coalesce(array_length(v_staff_ids, 1), 0) then
      raise exception 'student_document:invalid_staff';
    end if;
  end if;

  if v_patch ? 'family_visible' then
    v_family_visible := (v_patch ->> 'family_visible')::boolean;
    v_first_shared := v_family_visible and v_doc.shared_with_family_at is null;
  end if;

  update public.student_documents
  set
    title = case when v_patch ? 'title' then v_patch ->> 'title' else title end,
    description = case when v_patch ? 'description' then v_patch ->> 'description' else description end,
    category = case when v_patch ? 'category' then v_patch ->> 'category' else category end,
    staff_access = case when v_patch ? 'staff_access' then v_patch ->> 'staff_access' else staff_access end,
    family_visible = case when v_patch ? 'family_visible' then v_family_visible else family_visible end,
    shared_with_family_at = case when v_first_shared then now() else shared_with_family_at end,
    archived_at = case
      when v_patch ? 'archived' then
        case when (v_patch ->> 'archived')::boolean then now() else null end
      else archived_at
    end
  where id = p_document_id
    and organization_id = p_organization_id;

  if p_selected_staff_ids is not null then
    delete from public.student_document_staff_access
    where organization_id = p_organization_id
      and document_id = p_document_id;

    insert into public.student_document_staff_access (organization_id, document_id, staff_member_id)
    select p_organization_id, p_document_id, staff_id
    from unnest(v_staff_ids) as staff_id;
  end if;

  return jsonb_build_object('first_shared_with_family', v_first_shared);
end;
$$;

revoke execute on function public.update_student_document_atomic(uuid, uuid, jsonb, uuid[])
  from public, anon, authenticated;

grant execute on function public.update_student_document_atomic(uuid, uuid, jsonb, uuid[])
  to service_role;
