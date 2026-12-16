-- Custom invoices: a request key the new-invoice dialog sends with every
-- attempt, so retrying after a lost response returns the invoice already
-- saved for a child instead of billing them twice. The unique index holds
-- even when a retry runs while the first request is still creating.
-- Run after: 20261200_add_tuition_invoice_charge_type.sql

alter table public.tuition_charges
  add column if not exists request_key uuid;

create unique index if not exists tuition_charges_invoice_request_key_uniq
  on public.tuition_charges (assignment_id, request_key)
  where request_key is not null;
