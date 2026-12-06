-- Daily bulletin submission cap. Withdrawing a pending post deletes that row, so
-- counting school_bulletin_posts let someone submit and withdraw past the limit
-- while each submit still notified admins. This table keeps one row per successful
-- submit. Deleting the post sets post_id null and leaves the row in place.
-- Written only by service-role submission routes; no public access.
-- Run after: 20261183_bulletin_private_author_columns.sql

create table if not exists public.school_bulletin_submission_attempts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  author_user_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid references public.school_bulletin_posts (id) on delete set null,
  submitted_at timestamptz not null
);

comment on table public.school_bulletin_submission_attempts is
  'One row per successful community bulletin submit. Survives post withdrawal so the daily cap still counts it.';

create index if not exists school_bulletin_submission_attempts_author_day_idx
  on public.school_bulletin_submission_attempts (organization_id, author_user_id, submitted_at desc);

create index if not exists school_bulletin_submission_attempts_post_id_fk_idx
  on public.school_bulletin_submission_attempts (post_id);

create index if not exists school_bulletin_submission_attempts_author_user_id_fk_idx
  on public.school_bulletin_submission_attempts (author_user_id);

alter table public.school_bulletin_submission_attempts enable row level security;

revoke all on table public.school_bulletin_submission_attempts from public, anon, authenticated;
grant all on table public.school_bulletin_submission_attempts to service_role;
