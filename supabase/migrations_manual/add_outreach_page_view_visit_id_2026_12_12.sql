-- Promoted to supabase/migrations/20261199_outreach_page_view_visit_id.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.

-- One demo walkthrough is one outreach_page_views row, keyed by the visit id the page sends.
-- A further step in that visit updates the row; a different id is a new visit and a new time.
-- Older rows and other event kinds leave visit_id null.
-- Run after: 20261187_outreach_cta_events.sql

alter table public.outreach_page_views
  add column if not exists visit_id uuid;

comment on column public.outreach_page_views.visit_id is
  'Client id for one demo walkthrough. demo_step_reached rows for the same visit update in place; a different id is a new visit. Null on older rows and on other event kinds.';

create unique index if not exists outreach_page_views_visit_id_uidx
  on public.outreach_page_views (visit_id)
  where visit_id is not null;
