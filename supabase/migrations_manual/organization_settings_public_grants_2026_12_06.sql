-- organization_settings_public is security_invoker = false on purpose (see 20261128):
-- anon and parents read only branding, features and friday_branch of non-churned schools,
-- while organization_settings itself stays staff-only (20261151).
-- Supabase default privileges also gave anon/authenticated TRUNCATE, TRIGGER and REFERENCES
-- on the view; drop everything but SELECT.
-- Same as migration 20261185_organization_settings_public_grants.sql. Safe to re-run.

revoke all on public.organization_settings_public from anon, authenticated;
grant select on public.organization_settings_public to anon, authenticated;

comment on view public.organization_settings_public is
  'Intentionally security_invoker=false: exposes only branding, features and friday_branch of non-churned orgs to anon/authenticated. organization_settings itself is staff-only. See migration 20261128.';
