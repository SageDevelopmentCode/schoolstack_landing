-- student_documents_storage_org_id is called from a storage.objects policy.
-- Since 20261146, new functions are not executable by authenticated, and a
-- missing EXECUTE aborts every storage read (the policy is evaluated even for
-- other buckets). The helper only parses the first path segment into a uuid.
-- Run after: 20261195_add_student_documents.sql

revoke all on function public.student_documents_storage_org_id(text) from public, anon, authenticated;
grant execute on function public.student_documents_storage_org_id(text) to authenticated, service_role;
