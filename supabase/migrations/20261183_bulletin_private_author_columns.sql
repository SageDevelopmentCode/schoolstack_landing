-- Keep private bulletin author and review fields out of direct reads.
-- Parents and staff read published posts with their own session (RLS), and RLS
-- filters rows, not columns. Without this, any reader could request
-- author_user_id, author_guardian_id, author_family_id, author_staff_member_id,
-- reviewed_by_user_id, submitted_at, reviewed_at, decline_reason and
-- admin_notified_at on posts they can see.
--
-- anon and authenticated get SELECT only on the public columns below. Columns added
-- later stay hidden from them until granted here. service_role (admin, submission
-- and notification routes) keeps full access. Keep this list in sync with
-- BULLETIN_VIEWER_POST_SELECT in src/lib/school-bulletin/mappers.ts.
-- Run after: 20261182_expand_push_kinds_bulletin_submissions.sql

revoke select on public.school_bulletin_posts from anon, authenticated;

grant select (
  id,
  organization_id,
  title,
  body,
  status,
  audiences,
  program_ids,
  published_at,
  expires_at,
  created_by,
  created_at,
  updated_at,
  published_email_sent_at,
  author_kind,
  author_display_name,
  author_role_label
) on public.school_bulletin_posts to authenticated;
