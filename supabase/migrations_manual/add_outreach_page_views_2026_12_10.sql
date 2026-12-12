-- Promoted to supabase/migrations/20261186_outreach_page_views.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.
-- Run before backfill_outreach_page_views_2026_12_10.sql.

-- Prospect engagement for /admin/research: one row each time a school opens its outreach snapshot
-- (`/snapshot/<slug>/<token>`, via = 'letter' when they scanned the handwritten letter's QR card)
-- or its walkthrough demo (`/demo/<slug>`, via = where they came from). Written by the beacon routes
-- (/api/outreach-snapshot/view, /api/demo/view) with the service role; read by platform admins.
-- Keyed by demo slug: the beacons only know the slug, and the CRM links schools by schools.demo_slug.
-- Run after: 20261185_organization_settings_public_grants.sql

create table if not exists public.outreach_page_views (
  id           uuid primary key default gen_random_uuid(),
  demo_slug    text not null,
  kind         text not null check (kind in ('snapshot_opened', 'demo_opened')),
  via          text check (via in ('letter', 'snapshot', 'direct')),
  occurred_at  timestamptz not null default now(),
  source       text not null default 'beacon' check (source in ('beacon', 'backfill')),
  created_at   timestamptz not null default now()
);

create index if not exists outreach_page_views_slug_occurred_idx
  on public.outreach_page_views (demo_slug, occurred_at desc);

alter table public.outreach_page_views enable row level security;

drop policy if exists "Platform admins read outreach page views"
  on public.outreach_page_views;
create policy "Platform admins read outreach page views"
  on public.outreach_page_views
  for select
  to authenticated
  using (public.is_platform_admin());
