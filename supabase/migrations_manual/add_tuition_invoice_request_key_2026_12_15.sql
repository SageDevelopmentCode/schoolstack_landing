-- Promoted to supabase/migrations/20261201_tuition_invoice_request_key.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.
-- Run after: add_tuition_invoice_charge_type_2026_12_15.sql

-- Custom invoices: a request key the new-invoice dialog sends with every
-- attempt, so retrying after a lost response returns the invoice already
-- saved for a child instead of billing them twice. The unique index holds
-- even when a retry runs while the first request is still creating.

alter table public.tuition_charges
  add column if not exists request_key uuid;

create unique index if not exists tuition_charges_invoice_request_key_uniq
  on public.tuition_charges (assignment_id, request_key)
  where request_key is not null;
