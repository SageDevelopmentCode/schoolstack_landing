# Manual SQL scripts

Files here are **not** applied by `supabase db reset`. Run them manually in the Supabase SQL Editor when needed.

| File | Notes |
|------|-------|
| `add_product_timeline_bootstrap.sql` | Overlaps `add_product_organizations.sql` + progress log; skipped in local CLI order to avoid duplicate policy errors |
| `clone_rooted_meadows_demo.sql` | Clones `rooted-meadows-school` into `rooted-meadows-demo` for sandbox demos; run teardown at bottom before re-running |
| `clone_rooted_meadows_production.sql` | Clones `rooted-meadows-demo` into `rooted-meadows` (production); keeps only Ritchie + Olson submissions; skips Stripe, slots, memberships; run teardown at bottom before re-running |
| `import_rooted_meadows_submission_ritchie_olivia.sql` | Imports Olivia Ritchie legacy Google Form application into `rooted-meadows-demo`; upload PDF first via `node scripts/import-rooted-meadows-submission.mjs ritchie-olivia` |
| `import_rooted_meadows_submission_olson_joseph.sql` | Imports Joseph Olson legacy Google Form application into `rooted-meadows-demo`; link `bolsonmft@gmail.com` after import |
| `import_rooted_meadows_submission_calvert_arrow.sql` | Imports Arrow Calvert legacy Google Form application into `rooted-meadows` production; optional PDF via `node scripts/import-rooted-meadows-submission.mjs calvert-arrow`; link `canidcafe@gmail.com` after import |
| `backfill_calvert_arrow_enrollment_checklist_2026_07_26.sql` | Backfills Arrow's completed enrollment checklist + ledger; re-run safe — syncs missing template items when checklist already completed |
| `sync_arrow_calvert_split_fee_steps_2026_07_27.sql` | Adds Supply Fee + Activities Fee checklist instances for Arrow when template was split after backfill; no new ledger rows |
| `remove_rooted_meadows_duplicate_fee_steps_2026_07_27.sql` | Removes duplicate Supply Fee + Activities Fee checklist steps; keeps bundled $650 Payment step; cleans admin-bypass ledger dupes |
| `accept_and_start_enrollment_rooted_meadows_submitted_2026_07_27.sql` | Accepts all 11 submitted rooted-meadows applications and starts enrollment (enrolling + in_progress checklist); families see Start enrollment in portal |
| `import_rooted_meadows_submission_edwards_eben.sql` | Imports Eben Edwards legacy Google Form application into `rooted-meadows` production; optional PDF via `node scripts/import-rooted-meadows-submission.mjs edwards-eben`; link `pegandsam@gmail.com` after import |
| `import_rooted_meadows_submission_caballero_helene_clara.sql` | Imports Helene + Clara Caballero (two applications, one family) into `rooted-meadows` production; optional PDF via `node scripts/import-rooted-meadows-submission.mjs caballero-helene-clara`; link `jaz.h.cab@gmail.com` after import |
| `update_helene_caballero_last_name_to_miller_2026_08_10.sql` | Updates Helene's student + application last name to Miller on `rooted-meadows` production; Clara Caballero unchanged |
| `import_rooted_meadows_submission_patterson_eli.sql` | Imports Eli Patterson legacy Google Form application into `rooted-meadows` production; optional PDF via `node scripts/import-rooted-meadows-submission.mjs patterson-eli`; link `anniepatterson980@gmail.com` after import |
| `import_rooted_meadows_submission_sekyere_claire_olivia_georgie.sql` | Imports Claire, Olivia + Georgie Sekyere (three applications, one family) into `rooted-meadows` production; optional PDF via `node scripts/import-rooted-meadows-submission.mjs sekyere-claire-olivia-georgie`; link `lifeschoolingfam@gmail.com` after import |
| `import_rooted_meadows_submission_sparhawk_olivia_daniella.sql` | Imports Olivia + Daniella Sparhawk (two applications, one family) into `rooted-meadows` production; optional PDF via `node scripts/import-rooted-meadows-submission.mjs sparhawk-olivia-daniella`; link `rakel.sparhawk@gmail.com` after import |
| `link_sparhawk_family_to_admin_rooted_meadows_2026_08_04.sql` | Links Rachael Sparhawk guardian + Olivia/Daniella applications to `admin@rootedmeadowswaldorf.org` for unified admin + family portal access |
| `link_sparhawk_portal_accounts_rooted_meadows_2026_11_16.sql` | Puts `admin@rootedmeadowswaldorf.org` (primary), `sparhawk.r@rootedmeadows.org` and `rakel.sparhawk@gmail.com` in one account-link group so Rachael can switch School admin / Staff portal / Parent portal; run only after the teacher-portal staff-record fix is deployed |
| `import_rooted_meadows_submission_thompson_nina_maggie.sql` | Imports Nina + Maggie Thompson (two applications, one family) into `rooted-meadows` production; optional PDF via `node scripts/import-rooted-meadows-submission.mjs thompson-nina-maggie`; link `ameliasisco@gmail.com` after import |
| `reset_rooted_meadows_demo_tuition.sql` | Clears tuition rate catalog + billing for `rooted-meadows-demo` so the Tuition setup wizard shows; or run `node scripts/reset-rooted-meadows-demo-tuition.mjs` |
| `remove_ritchie_olson_from_rooted_meadows_demo_2026_07_23.sql` | Removes Ritchie + Olson demo duplicates and links parents to `rooted-meadows` production |
| `remove_zach_fredrickson_arrow_calvert_2026_07_27.sql` | Removes Zach Fredrickson Parent 2 fields from Arrow Calvert application; updates Hayley marital status to divorced; keeps Zach portal membership disabled |
| `outreach_touch_mail_channel_2026_11_22.sql` | Adds `mail` to `crm_outreach_touches.channel` so /admin/research can log a handwritten founder letter as mailed (same as migration `20261175`) |
| `bulletin_community_submissions_2026_12_05.sql` | Adds `pending`/`declined` bulletin statuses, author snapshot + review columns so families and staff can submit bulletin posts for admin approval (same as migration `20261181`). Apply before deploying the community-posts code |
| `expand_push_bulletin_submission_kinds_2026_12_05.sql` | Adds `bulletin.submission_admin` + `bulletin.submission_reviewed` push kinds (same as migration `20261182`) |
| `bulletin_private_author_columns_2026_12_06.sql` | Limits parent/staff `SELECT` on `school_bulletin_posts` to public columns so author ids and review fields stay server-only (same as migration `20261183`). Run after deploying the code that uses `BULLETIN_VIEWER_POST_SELECT` |
| `organization_settings_public_grants_2026_12_06.sql` | Leaves anon/authenticated with only `SELECT` on `organization_settings_public` and documents why the view is `security_invoker = false` (same as migration `20261185`). Safe to run any time |

Client-specific seeds live in [`migrations/rooted-meadows/`](../migrations/rooted-meadows/).
