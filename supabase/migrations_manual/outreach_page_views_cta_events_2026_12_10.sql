-- Promoted to supabase/migrations/20261187_outreach_cta_events.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.
-- Run after: add_outreach_page_views_2026_12_10.sql

-- Outreach page events beyond opens, for /admin/research: on the snapshot or demo a school tapped
-- Book a walkthrough (book_opened), tapped Text Julius (text_tapped), booked a walkthrough (booked),
-- or got N of M steps into the demo (demo_step_reached; one row per visit, moved on as they go).
-- via = 'snapshot' or 'demo' for these: the page it happened on.
-- Run after: 20261186_outreach_page_views.sql

alter table public.outreach_page_views
  add column if not exists step smallint check (step is null or step > 0),
  add column if not exists step_count smallint check (step_count is null or step_count > 0);

alter table public.outreach_page_views
  drop constraint if exists outreach_page_views_kind_check;
alter table public.outreach_page_views
  add constraint outreach_page_views_kind_check
  check (kind in ('snapshot_opened', 'demo_opened', 'book_opened', 'text_tapped', 'booked', 'demo_step_reached'));

alter table public.outreach_page_views
  drop constraint if exists outreach_page_views_via_check;
alter table public.outreach_page_views
  add constraint outreach_page_views_via_check
  check (via in ('letter', 'snapshot', 'direct', 'demo'));
