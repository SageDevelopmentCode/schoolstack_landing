-- Promoted to supabase/migrations/20261196_grant_student_documents_storage_org_id.sql for local/CI.
-- Run this file in the Supabase SQL Editor on remote if that migration has not been applied.
-- student_documents_storage_org_id is used by a storage.objects policy. Without
-- EXECUTE for authenticated, every signed-in storage read fails with
-- "permission denied for function student_documents_storage_org_id".
-- Safe to re-run.

revoke all on function public.student_documents_storage_org_id(text) from public, anon, authenticated;
grant execute on function public.student_documents_storage_org_id(text) to authenticated, service_role;
