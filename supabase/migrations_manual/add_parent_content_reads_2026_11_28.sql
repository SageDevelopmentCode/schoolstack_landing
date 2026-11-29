-- Promoted to supabase/migrations/20261180_parent_content_reads.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.

-- Per-parent read marks for bulletin posts and newsletter editions.
-- Drives the "New for you" strip on the parent Home (web and mobile): an item stays there until
-- the parent opens it (or it is older than 14 days).
-- Writes go through POST /api/parent-portal/content-reads with the service role, so parents only
-- get a read policy on their own rows.
-- Run after: 20261179_lock_down_parent_writes_and_file_reads.sql

create table if not exists public.parent_content_reads (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  content_type     text not null,
  content_id       uuid not null,
  read_at          timestamptz not null default now(),
  created_at       timestamptz not null default now(),

  constraint parent_content_reads_content_type_check
    check (content_type in ('bulletin_post', 'newsletter_edition')),

  constraint parent_content_reads_user_content_unique
    unique (user_id, content_type, content_id)
);

create index if not exists parent_content_reads_user_org_idx
  on public.parent_content_reads (user_id, organization_id);

create index if not exists parent_content_reads_organization_id_idx
  on public.parent_content_reads (organization_id);

alter table public.parent_content_reads enable row level security;

drop policy if exists "Parents read own content reads" on public.parent_content_reads;

create policy "Parents read own content reads"
  on public.parent_content_reads
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    and public.user_has_enrolled_parent_access(organization_id)
  );
