-- Custom invoices: one-off charges a school admin writes by hand (incidentals,
-- or a tuition prepayment a family wants to pay early, e.g. for a tax credit).
-- Title lives in label; kind and description live in metadata.
-- Run after: 20261199_outreach_page_view_visit_id.sql

alter table public.tuition_charges
  drop constraint if exists tuition_charges_charge_type_check;

alter table public.tuition_charges
  add constraint tuition_charges_charge_type_check
  check (charge_type in ('tuition', 'fee', 'adjustment_credit', 'late_fee', 'invoice'));

create index if not exists tuition_charges_invoice_idx
  on public.tuition_charges (organization_id, family_id)
  where charge_type = 'invoice';
