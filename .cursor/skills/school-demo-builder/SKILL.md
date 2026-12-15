---
name: school-demo-builder
description: >-
  Build a full school demo in schoolstack_landing — website config, admin/parent/teacher
  portal configs, shared dashboard components, lazy loading, walkthrough, and Scaled* wiring.
  Use when the user asks to create a new school demo, spec-demo landing page, or provides
  a school website URL, logo, and redesign guide (e.g. guides/demos/*_redesign_guide.md).
disable-model-invocation: true
---

# School Demo Builder

Repeatable workflow for adding a new school demo at `/demo/{slug}`. Canonical reference: **Luff Learning** (its `DEMO_ROUTES` entry in `src/data/school-demos/demo-routes.ts`).

## Required inputs

Ask the user if any are missing:

| Input | Example |
|---|---|
| School name | Luff Learning Fine Arts Academy |
| Website URL | https://lufflearning.org/ |
| Logo path | `public/images/demo/lufflearning/Logo....png` |
| Redesign guide | `guides/demos/luff_learning_redesign_guide.md` |
| URL slug (optional) | `luff-learning` — derive kebab-case from name if omitted |

If no redesign guide exists, copy [redesign-guide-template.md](redesign-guide-template.md) to `guides/demos/{school}_redesign_guide.md`, scrape the site to fill it, then proceed.

## Architecture

```mermaid
flowchart TD
  Inputs["Website + Logo + Guide"] --> Research["Phase0: Scrape and reconcile brand"]
  Research --> Data["Phase1: school-demos data files"]
  Data --> Route["Phase2: demo-routes.ts entry"]
  Data --> Components["Phase3: Dashboard configs + website wrapper"]
  Components --> Registry["dashboard-registry.ts"]
  Data --> Walkthrough["Phase4: walkthrough placeholder"]
  Registry --> Scaled["Phase5: Scaled previews (shared loaders)"]
  Walkthrough --> Shell["SchoolDemoShell"]
  Route --> Shell
  Scaled --> Shell
```

## Phase 0 — Research (before coding)

1. Read the redesign guide — copy themes, programs, testimonials, FAQ, contact info.
2. Scrape the live site — homepage, programs, FAQ, events, stories; supplement guide gaps.
3. Reconcile brand colors — cross-check guide hex values against logo + live CSS. WP/Kadence scrapes often mislabel roles (e.g. `#efad1f` labeled "purple" but is gold). Then map them to the **Garden roles** the demo uses (see [reference.md](reference.md#color-reconciliation)):
   - `theme.dark` → the **action colour**: every CTA button, accent words in headings, and the one dark panel. It must read with white text (deep navy, forest, plum…). `readableOn()` in `site-garden-theme.ts` falls back to ink text for light colours, but a light `dark` makes the whole site look washed out — pick a dark brand colour.
   - `theme.primary` → the **brand tint**: sticky notes, washi tape and marker highlights (mixed with paper, so bright yellows/oranges work well).
4. Logo handling — the website nav and footer are light paper, and the walkthrough sidebar's co-brand card (MudKitchen | school logo) is white, so pick a logo that reads on light backgrounds (white/reverse logos need `logoOnLightClassName`, e.g. `brightness-0`; `SchoolDemoWordmark` applies it everywhere). Set width/height in config.
5. Document live-site fonts in the redesign guide for **copy tone only**. Every demo uses the Garden fonts (Bricolage Grotesque display, Nunito body, a little Gochi Hand), applied by the website template's own scope (`SITE_SCOPE_CLASS` in `site-garden-theme.ts`) and by the real Garden portals. The shared `src/app/demo/[slug]/layout.tsx` applies them; do not add per-school fonts.

## Phase 1 — Data layer

Create in `src/data/school-demos/`:

| File | Exports |
|---|---|
| `{slug}.ts` | `{camelCase}Config: SchoolWebsiteDemoConfig` |
| `{slug}-admin-demo.ts` | `*_LOGO`, `*_ADMIN_COLORS`, `*_ADMIN_COMPACT_ROWS`, `{camelCase}AdminDemoConfig` |
| `{slug}-parent-demo.ts` | Logo/colors constants + `{camelCase}ParentDemoConfig` |
| `{slug}-teacher-demo.ts` | `*_TEACHER_PROGRAM_LABELS`, `*_TEACHER_PROGRAM_ORDER`, `{camelCase}TeacherDemoConfig` |

Model `{slug}.ts` on `lighthouse-homeschool.ts` or `luff-learning.ts`. Register in `index.ts` (named export + registry key).

Export `*DemoConfig` objects typed from `demo-dashboard-types.ts` (see `luff-learning-admin-demo.ts`). Then register each config in `dashboard-registry.ts` under `schoolAdminDemoConfigs`, `schoolParentDemoConfigs`, and `schoolTeacherDemoConfigs`.

Website config must include: `theme`, `hero`, `signatureSection`, `stats`, `welcome`, `marquee`, `programs` (3–4 cards), `socialProof` (testimonials), `founder`, `form`, `faq`, `closingCta`, `footer`.

Testimonials must use `DemoTestimonial` shape — see [reference.md](reference.md#testimonial-shape).

## Phase 2 — App route (one manifest entry, no route folder)

Every demo is served by the one dynamic route `src/app/demo/[slug]/` (`page.tsx` → `SchoolDemoShell`, `layout.tsx` → `SchoolDemoWebsiteFonts` + `pageMetadata` with `noIndex: true`). To add a school, import its website config and walkthrough placeholder in `src/data/school-demos/demo-routes.ts` and add an entry to `DEMO_ROUTES`, keyed by the URL slug:

```ts
"luff-learning": {
  schoolName: "Luff Learning Fine Arts Academy",
  title: "Luff Learning Website Demo",
  description: "A private website redesign concept for …",
  config: luffLearningConfig,
  steps: luffLearningWalkthroughPlaceholder,
},
```

**Never create `src/app/demo/{slug}/` folders.** 87 near-identical per-school routes, each pulling in every school's lazy demo chunks, made the Vercel build run out of memory (8 GB). The key must match `schoolDemoHref(slug)` (usually the slug itself; see `DEMO_ROUTE_SLUG_OVERRIDES` in `index.ts`).

## Phase 3 — Dashboard data (no TSX forks)

Shared portal UI: `src/components/demo/shared/School*DashboardDemo.tsx`.

Per school, export `*DemoConfig` from `{slug}-admin-demo.ts`, `{slug}-parent-demo.ts`, and `{slug}-teacher-demo.ts`, then register in `dashboard-registry.ts`.

**Optional admin mock overrides:** If leads, events, or emails should differ from the canonical Luff demo, add `src/data/school-demos/admin-content/{slug}.ts` and reference it from `SchoolAdminDemoConfig.contentOverrides` (see `lighthouse-homeschool` admin config). Do not edit the shared admin component for school-specific copy.

Component folder needs `{Brand}WebsiteDashboardDemo.tsx` only. The mobile step is shared (Phase 4), so there is no per-school mobile code.

**Do not** fork admin/parent/teacher dashboard TSX — per-school forks caused Vercel build OOM. The walkthrough's portal steps render the **real Garden portals** from these configs (see Phase 3b).

Naming conventions: [reference.md](reference.md#naming-conventions).

## Phase 3b — Portal steps render the real Garden portals

Walkthrough steps 3–10 show the **real** school portal components (the same code families use), in `previewMode`, fed by demo fixtures. Nothing is fetched and the walkthrough URL is never written. Each school's colours and logo come from its admin/parent/teacher configs through the `apply*DemoRuntime` helpers.

| Step | Demo wrapper (`src/components/demo/shared/`) | Real components it renders |
|---|---|---|
| 3 view-lead, 4 send-application-link | `DemoAdminGardenAdmissions` (inside `DemoAdminGardenShell`) | `SchoolAdminBaseline` (Garden sidebar, preview mode) + `ApplicationSubmissionsPageShell` (`preview` prop) + `ApplicationSubmissionDetailPanel` (`previewDetail`), `StartEnrollmentModal` (preview) |
| 5 parent-enrollment | `DemoParentEnrollmentChecklist` | `ApplyPortalPageShell` + `EnrollmentChecklistExperience` (`mode="preview"`) |
| 6 parent-pays-tuition (also any `home` parent tab) | `DemoParentGardenPortal` | `SchoolParentBaseline` (`embeddedPreview`) + `ParentBillingPageShell` (`initialPreviewData`) |
| 7 admin-tuition | `DemoAdminGardenTuition` (inside `DemoAdminGardenShell`) | `TuitionDashboard` (`previewMode`, `TuitionPreviewDataProvider`) |
| 8 committees | `DemoAdminGardenCommittees` (inside `DemoAdminGardenShell`) | `CommitteesGardenOverview` + `CommitteeWorkspaceShell` (`CommitteePreviewDataProvider`), on `generic-committees-fixtures.ts` (Honeycomb has its own) |
| 9 teacher-attendance | `DemoTeacherGardenPortal` | `SchoolTeacherHeader` (`embeddedPreview`) + `TeacherAttendancePage` (`initialRoster`, `syncDateToUrl={false}`) |
| 10 teacher-messages | `SchoolTeacherDashboardDemo` (shared) | the teacher Messages tab |

Fixtures live in `src/data/school-demos/demo-*-fixtures.ts` (`demo-admin-admissions-fixtures.ts`, `demo-admin-submission-detail-fixtures.ts`, `demo-parent-portal-fixtures.ts`, `demo-teacher-portal-fixtures.ts`). The demo attendance roster is always dated today.

Rules:
- **Keep the accent identical** across `{slug}-admin-demo.ts` (`colors.accent`), `{slug}-parent-demo.ts` and `{slug}-teacher-demo.ts` (`accent`), so all three portals share one school colour.
- Feed data through the real components' `previewMode` / `initial*` / preview props. **Never** stub `window.fetch` in a demo, and never import route files from `src/app/school/`.
- Need a new portal moment in the walkthrough? Add a preview seam to the **real** component (as `previewDetail`, `embeddedPreview` and `initialRoster` were added) — don't build a demo copy. Follow the portal's Garden skill: `admin-portal-garden-design`, `parent-portal-garden-design`, `teacher-portal-garden-design`.
- Dialogs and toasts must render inside the scaled preview card (`GDialog` `portalContainer`), not over the walkthrough page.
- Which parent tabs go to the Garden wrappers is decided by `usesGardenParentDemo` in `ScaledParentDemoPreview.tsx` (`enrollment`, `home`, `billing`); the other parent and teacher tabs use the shared `SchoolParentDashboardDemo` / `SchoolTeacherDashboardDemo`. Those shells now have a Garden header (`DemoPortalGardenHeader`) and a mix of Garden pages (`shared/parent-garden/*`, `shared/teacher-garden/*`, `garden-feed/`) and older Story pages. The admin tuition and committees steps render the real Garden pages (`DemoAdminGardenTuition`, `DemoAdminGardenCommittees`); other admin pages (My School) still use the Story `SchoolAdminDashboardDemo`. All of these read the same configs, so new schools need no changes there. **Rooted Meadows** keeps its own custom portal forks (`src/components/demo/rootedmeadows/`); don't copy that pattern.

## Phase 3c — Website step: school-branded Garden

The website preview (steps 1–2) is one shared template, `src/components/sections/WebsiteDashboardDemo.tsx` + `src/components/sections/website-demo/**`, styled in MudKitchen Garden with the school's colours (skill: `mudkitchen-garden-design`). New schools only add a config — no website TSX forks.

- **Theme:** `src/components/sections/website-demo/site-garden-theme.ts` — `siteGardenScopeStyle(theme)` maps the school `DemoTheme` onto the Garden tokens (`--sf-clay` = `theme.dark`, `--sf-butter` = `theme.primary` tint, …), `SITE_SCOPE_CLASS` turns on the Garden fonts, and `SITE_*` constants hold buttons, cards, type and tints.
- **Kit:** `src/components/sections/website-demo/garden/SiteKit.tsx` — `SiteSectionIntro`, `SiteReveal`, `SitePolaroid`, `SiteStickyNote`, `SitePill`, `SiteAccent`, `keepHyphenated`.
- **Sizes use container queries** (`@3xl/site`, `@5xl/site`, `cqw`): the site renders at 375 / 1024 / 1440 design widths inside a scaled frame, so viewport `lg:` breakpoints never match.
- **Motion:** framer `whileInView` via `SiteReveal`. Garden's GSAP `Reveal` / `Draw` watch the window, but the site scrolls inside its own container, so content would stay hidden.
- **Copy:** every string comes from the school config; handwritten notes are decorative only.
- **One dark panel** per page (`SitePhotoBand`, in `theme.dark`).
- Keep section ids `programs`, `welcome`, `form`, `faq` with `scroll-mt-[88px]`: the nav links and walkthrough step 2 (`inquire`, scroll to `form`) depend on them.
- Signature sections (`website-demo/*Section.tsx`) are chosen by `signatureSection.type`; reuse an existing type rather than adding a new section.

## Phase 4 — Walkthrough

Create `src/data/school-demos/walkthroughs/{slug}.ts` exporting `{camelCase}WalkthroughPlaceholder`, add an `export * from "./walkthroughs/{slug}";` line to the barrel `src/data/school-demos/walkthrough-placeholder.ts`, and have the page import from `@/data/school-demos/walkthroughs/{slug}`. Don't import the barrel from a page: it bundles every school's steps. Every walkthrough has these 12 steps:

1. discover (website)
2. inquire (form; the id may name the school's own form, e.g. `discovery-call`, `schedule-tour`)
3. view-lead (admin)
4. send-application-link (admin) — title **"Start enrollment"**: the real Accept → Start enrollment flow runs (`initialSelectedLeadId: "l0"`, `autoSendEnrollmentLink: true`)
5. parent-enrollment (parent) — with `interactivePayment: true` and `tryThis: "When the fee comes up, tap Pay."`, so the visitor pays the registration fee themselves
6. parent-pays-tuition (parent)
7. admin-tuition (admin): `createAdminTuitionWalkthroughStep()`
8. committees (admin): `createCommitteesWalkthroughStep()`
9. teacher-attendance (teacher)
10. teacher-messages (teacher): `createTeacherMessagesWalkthroughStep()`
11. mobile-app (mobile): `createMobileAppWalkthroughStep()`. It's the same MudKitchen app screenshot gallery for every school
12. get-in-touch (contact)

Steps 7, 8, 10 and 11 come from the builders in `./shared`; write the other eight in the school's own words. Copy the structure from `walkthroughs/luff-learning.ts`. `walkthrough-placeholder.test.ts` fails if a walkthrough doesn't have these 12 steps in this order, or if the mobile step isn't directly before contact. The committees step needs no per-school data: `DemoAdminGardenCommittees` builds three generic committees (`generic-committees-fixtures.ts`) in the school's name and its teacher demo's classrooms. To bring older 9-step walkthroughs up to 12, run `npx tsx scripts/demo-walkthroughs/add-tour-steps.ts`.

**Walkthrough chrome is Garden and needs no per-school work.** `SchoolDemoShell` → `DemoWalkthroughPanel` (desktop) / `DemoWalkthroughMobileSheet` (mobile) draw the co-brand card, butter progress bar, sticky-note hint and taped step cards from Garden tokens. The school accent comes from `config.theme` via `buildSchoolConceptWalkthroughTheme` (`src/lib/marketing/school-concept-walkthrough-theme.ts`, `theme.primary`). Steps carry no colours: `DemoWalkthroughStepList` reads only each step's `icon`, title and description (the old per-step `theme` field was removed).

## Phase 5 — Scaled preview wiring (required)

Register the school slug in:

- `src/data/school-demos/dashboard-registry.ts` — import and add to all three maps: `schoolAdminDemoConfigs`, `schoolParentDemoConfigs`, `schoolTeacherDemoConfigs`
- `src/components/demo/shared/lazySchoolWebsiteDemo.tsx` (`WEBSITE_DEMO_LOADERS` — if new website wrapper path)

Admin/parent/teacher `Scaled*` previews need **no per-school edits** once configs are in the registry — shared loaders resolve by `demoSlug`, and the previews route the admissions, enrollment, billing, tuition, committees and attendance steps to the Garden wrappers (Phase 3b) automatically. **Rooted Meadows** is the only standard demo with custom dashboard forks (`src/components/demo/rootedmeadows/`). Sagefield is a separate customer demo — out of scope here.

## Phase 5b — Mobile step (no per-school work)

Step 11 renders `src/components/demo/ScaledMobileAppPreview.tsx`: the MudKitchen app store screenshots (`DOWNLOAD_APP_SLIDES`, `/images/mobileapp/*.webp`) as a Garden gallery (recipe 27b in `mudkitchen-garden-design`). It's the same for every school, so don't build per-school phone mock-ups. To change the screenshots, re-export them from Marketing Studio → App store (`src/components/admin/marketing/carousels/app-store-screens.tsx`).

## Phase 6 — Verify

- [ ] `npm run build` — route appears as `/demo/{slug}`
- [ ] Walkthrough sidebar (desktop panel and mobile sheet): the co-brand card shows the school logo clearly on white, and the progress bar and step cards use the Garden look
- [ ] Website step: headings in Bricolage (not Lora/Poppins), CTAs in the school's `theme.dark`, logo readable on the paper nav, testimonials render (correct shape)
- [ ] Website at 375 / 1024 / 1440 frame widths: no horizontal scroll inside the site; step 2 CTA scrolls to the form
- [ ] Step 3: the Garden admin sidebar + Submissions page in the school colour; the new application slides in and the counts tick up
- [ ] Step 4: the real drawer opens; Accept → Start enrollment dialog and "Enrollment started" toast stay inside the preview card
- [ ] Step 5: the Garden enrollment checklist ticks off items and stops on the fee; Pay → card or bank finishes it
- [ ] Step 6: the Garden parent header + Billing page
- [ ] Step 7: the Garden admin Tuition page in the school colour
- [ ] Step 8: the Committees board opens on the Family Events Committee's tasks with the school's name; a task moves
- [ ] Step 9: the Garden staff header + Attendance with "Today's roster"; teacher program labels match `{slug}-teacher-demo.ts`
- [ ] Step 10: the teacher Messages tab renders
- [ ] Step 11: the app screenshot gallery fits the frame (desktop stage and phone snap rail), and the hint note shows
- [ ] Every step: no `/api` or `/rest/v1` requests, no console errors, and the URL only changes `?step=`
- [ ] Dev note: each step's chunk compiles on first load and can take ~30–40s in `next dev`; wait before calling it broken

## Usage example

User prompt:

> Build a demo for {School Name}. Website: {url}. Logo: {path}. Guide: {guides/demos/...md}

Follow phases 0–6. Mark todos if present. Run build before finishing.

## Out of scope

- Committing or opening PRs (unless user asks)
- Editing plan files
- Rewriting admin dashboard UI from scratch

## Additional resources

- [reference.md](reference.md) — naming table, file checklist, palette rules
- [redesign-guide-template.md](redesign-guide-template.md) — starter guide when none exists
