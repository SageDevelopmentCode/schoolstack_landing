-- Promoted to supabase/migrations/20261188_add_program_pinned_at.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.

-- Lets school admins pin (star) programs so their enrollment flows sort first.
-- A pin is shared by every admin of the school. Existing programs RLS covers updates.
alter table public.programs
  add column if not exists pinned_at timestamptz;

comment on column public.programs.pinned_at is
  'When an admin pinned this program on Enrollment flows; null when not pinned. Pinned programs sort first, oldest pin first.';
