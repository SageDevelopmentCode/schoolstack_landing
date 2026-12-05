-- Promoted to supabase/migrations/20261181_bulletin_community_submissions.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.
-- Apply BEFORE deploying the code that writes pending/declined bulletin posts.

-- Community bulletin submissions: families and staff can send a post that waits
-- for a school admin to approve (publish) or decline it. Adds the pending and
-- declined statuses, author snapshots for the "By Sarah M. · Parent" byline, and
-- review bookkeeping. No RLS change: reader policies already require
-- status = 'published' (school_bulletin_post_is_active) and authors write through
-- service-role API routes.

alter table public.school_bulletin_posts
  drop constraint if exists school_bulletin_posts_status_check;

alter table public.school_bulletin_posts
  add constraint school_bulletin_posts_status_check
  check (status in ('draft', 'pending', 'published', 'declined', 'archived'));

alter table public.school_bulletin_posts
  add column if not exists author_kind text not null default 'admin',
  add column if not exists author_user_id uuid references auth.users(id) on delete set null,
  add column if not exists author_guardian_id uuid references public.guardians(id) on delete set null,
  add column if not exists author_family_id uuid references public.families(id) on delete set null,
  add column if not exists author_staff_member_id uuid references public.staff_members(id) on delete set null,
  add column if not exists author_display_name text,
  add column if not exists author_role_label text,
  add column if not exists submitted_at timestamptz,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by_user_id uuid references auth.users(id) on delete set null,
  add column if not exists decline_reason text,
  add column if not exists admin_notified_at timestamptz;

alter table public.school_bulletin_posts
  drop constraint if exists school_bulletin_posts_author_kind_check,
  drop constraint if exists school_bulletin_posts_decline_reason_len,
  drop constraint if exists school_bulletin_posts_review_states_community,
  drop constraint if exists school_bulletin_posts_community_author;

alter table public.school_bulletin_posts
  add constraint school_bulletin_posts_author_kind_check
    check (author_kind in ('admin', 'family', 'staff')),
  add constraint school_bulletin_posts_decline_reason_len
    check (decline_reason is null or char_length(decline_reason) <= 500),
  add constraint school_bulletin_posts_review_states_community
    check (status not in ('pending', 'declined') or author_kind <> 'admin'),
  add constraint school_bulletin_posts_community_author
    check (
      author_kind = 'admin'
      or (author_display_name is not null and submitted_at is not null)
    );

create index if not exists school_bulletin_posts_org_pending_idx
  on public.school_bulletin_posts (organization_id, submitted_at desc)
  where status = 'pending';

create index if not exists school_bulletin_posts_author_user_idx
  on public.school_bulletin_posts (organization_id, author_user_id, created_at desc)
  where author_user_id is not null;

create index if not exists school_bulletin_posts_author_guardian_idx
  on public.school_bulletin_posts (author_guardian_id)
  where author_guardian_id is not null;

create index if not exists school_bulletin_posts_author_family_idx
  on public.school_bulletin_posts (author_family_id)
  where author_family_id is not null;

create index if not exists school_bulletin_posts_author_staff_idx
  on public.school_bulletin_posts (author_staff_member_id)
  where author_staff_member_id is not null;

create index if not exists school_bulletin_posts_reviewed_by_idx
  on public.school_bulletin_posts (reviewed_by_user_id)
  where reviewed_by_user_id is not null;
