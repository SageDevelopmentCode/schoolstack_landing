-- Date: 2026-12-10 — Backfill /admin/research interaction history from the Discord alerts received
-- before opens were saved (📮 Letter QR scanned / 🧭 Demo opened). Times are as Discord showed them,
-- in America/Chicago. Needs add_outreach_page_views_2026_12_10.sql first
-- (supabase/migrations/20261186_outreach_page_views.sql on local/CI).
-- outreach_page_views_cta_events_2026_12_10.sql can run before or after this insert:
-- these rows use kind/via values the original checks already allow.
-- Safe to run twice: rows that already exist (same slug, kind, time) are skipped.

insert into public.outreach_page_views (demo_slug, kind, via, occurred_at, source)
select v.demo_slug, v.kind, v.via, v.occurred_at, 'backfill'
from (
  values
    ('piedmont-forest-school',      'snapshot_opened', 'letter', timestamptz '2026-12-07 15:25:00 America/Chicago'),
    -- Same minute as the scan; 30s later so it sorts after it.
    ('piedmont-forest-school',      'demo_opened',     'letter', timestamptz '2026-12-07 15:25:30 America/Chicago'),
    ('coastal-sage-montessori',     'snapshot_opened', 'letter', timestamptz '2026-12-08 11:42:00 America/Chicago'),
    ('coastal-sage-montessori',     'demo_opened',     'letter', timestamptz '2026-12-08 11:44:00 America/Chicago'),
    ('paradise-earth-academy',      'snapshot_opened', 'letter', timestamptz '2026-12-08 13:39:00 America/Chicago'),
    ('paradise-earth-academy',      'demo_opened',     'letter', timestamptz '2026-12-08 13:40:00 America/Chicago'),
    ('bright-minds-future-leaders', 'snapshot_opened', 'letter', timestamptz '2026-12-09 09:26:00 America/Chicago'),
    ('bright-minds-future-leaders', 'snapshot_opened', 'letter', timestamptz '2026-12-09 18:27:00 America/Chicago')
) as v(demo_slug, kind, via, occurred_at)
where not exists (
  select 1
  from public.outreach_page_views p
  where p.demo_slug = v.demo_slug
    and p.kind = v.kind
    and p.occurred_at = v.occurred_at
);
