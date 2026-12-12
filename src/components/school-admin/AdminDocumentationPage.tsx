"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Camera, ChevronRight, LifeBuoy, Monitor, Search, Smartphone } from "lucide-react";
import AdminDocumentationGuidePanel from "@/components/school-admin/AdminDocumentationGuidePanel";
import { useParentTheme } from "@/components/school-parent/ParentThemeContext";
import { GCard, GChip, gBtnPopSm, gLinkSm } from "@/components/school-parent/garden/ui";
import {
  AdminGardenPage,
  AdminGardenPageHeader,
  GardenEmptyState,
  GardenFilterChips,
} from "@/components/school-admin/garden/kit";
import { GardenSearchInput } from "@/components/school-admin/garden/blocks";
import { ROW_INTERACTIVE } from "@/components/school-admin/dashboard/garden/shared";
import {
  ALL_TOPICS,
  useAdminDocumentationModel,
  type AdminDocumentationModel,
} from "@/components/school-admin/help-center/useAdminDocumentationModel";
import type { AdminDocGuide } from "@/lib/school-admin/admin-documentation";
import { getAdminDocumentationCategoryVisual } from "@/lib/school-admin/admin-documentation-category-visual";
import { APPLE_APP_STORE_URL } from "@/lib/mobile-app-download/constants";
import type { OrganizationPlan } from "@/lib/organization-settings/plans";
import type { OrganizationBranding, OrganizationFeatures } from "@/lib/organization-settings/types";

type AdminDocumentationPageProps = {
  slug: string;
  schoolName: string;
  /** Kept for the route's props; the Garden theme comes from the admin shell. */
  branding?: OrganizationBranding;
  features: OrganizationFeatures;
  plan: OrganizationPlan;
};

function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/** Admin → How-to guides: the help center, with Web portal and Mobile app tabs. */
export default function AdminDocumentationPage({ slug, schoolName, features, plan }: AdminDocumentationPageProps) {
  const { theme } = useParentTheme();
  const model = useAdminDocumentationModel({ slug, features, plan });
  const platformName = model.platform === "web" ? "web portal" : "mobile app";
  const otherName = model.otherPlatform === "web" ? "Web portal" : "Mobile app";

  return (
    <AdminGardenPage
      theme={theme}
      data-testid="admin-documentation-page"
      overlays={
        <AdminDocumentationGuidePanel
          theme={theme}
          guide={model.activeGuide}
          open={model.activeGuide != null}
          onClose={model.closeGuide}
        />
      }
    >
      <AdminGardenPageHeader
        kicker="Help center"
        title={
          <>
            How-to <span className="text-[var(--sf-clay)]">guides</span>
          </>
        }
        subtitle={`${plural(model.counts.web, "web portal guide")} · ${plural(model.counts.mobile, "mobile app guide")} for ${schoolName}`}
        tabs={{
          ariaLabel: "Guide platform",
          activeKey: model.platform,
          onChange: (key) => model.setPlatform(key === "mobile" ? "mobile" : "web"),
          "data-testid": "admin-docs-platform-tabs",
          items: [
            {
              key: "web",
              label: "Web portal",
              icon: <Monitor className="h-4 w-4" aria-hidden />,
              testId: "admin-docs-tab-web",
            },
            {
              key: "mobile",
              label: "Mobile app",
              icon: <Smartphone className="h-4 w-4" aria-hidden />,
              testId: "admin-docs-tab-mobile",
            },
          ],
        }}
      />

      <div className="flex flex-col gap-3">
        <GardenSearchInput
          value={model.query}
          onChange={model.setQuery}
          label={`Search ${platformName} guides`}
          placeholder={model.platform === "web" ? "Search guides, like “shadow days” or “invoice”" : "Search app guides, like “attendance”"}
          className="w-full max-w-xl"
          data-testid="admin-docs-search"
        />
        {model.topicOptions.length > 2 ? (
          <GardenFilterChips
            ariaLabel="Filter guides by topic"
            options={model.topicOptions}
            value={model.topic}
            onChange={model.setTopic}
          />
        ) : null}
        {model.searching && model.otherPlatformMatches > 0 ? (
          <p className="m-0 text-[13px] font-semibold text-[var(--sf-ink)]/65" data-testid="admin-docs-other-matches">
            {plural(model.otherPlatformMatches, "more match", "more matches")} in the {otherName.toLowerCase()} guides.{" "}
            <button type="button" className={gLinkSm} onClick={() => model.setPlatform(model.otherPlatform)}>
              Show {otherName.toLowerCase()} results <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          </p>
        ) : null}
      </div>

      {model.platform === "mobile" && !model.searching && model.topic === ALL_TOPICS ? <GetTheAppCard /> : null}

      {model.groups.length > 0 ? (
        <div className="grid items-start gap-5 lg:grid-cols-2" data-testid="admin-docs-groups">
          {model.groups.map((group, index) => (
            <TopicCard
              key={group.category}
              topic={group.category}
              guides={group.guides}
              index={index}
              onOpen={model.openGuide}
            />
          ))}
        </div>
      ) : (
        <NoGuides model={model} />
      )}

      <GCard tone="paper" index={model.groups.length + 1} data-testid="admin-docs-still-stuck">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sf-sky)] text-[#24507a]" aria-hidden>
            <LifeBuoy className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">Still stuck?</h2>
            <p className="m-0 mt-1 text-[13.5px] leading-relaxed text-[var(--sf-ink)]/70">
              Use <strong className="font-extrabold text-[var(--sf-ink)]">Need help?</strong> at the bottom of the sidebar to
              message us. Add a screenshot and we&rsquo;ll walk you through it.
            </p>
          </div>
        </div>
      </GCard>
    </AdminGardenPage>
  );
}

function TopicCard({
  topic,
  guides,
  index,
  onOpen,
}: {
  topic: string;
  guides: AdminDocGuide[];
  index: number;
  onOpen: (guide: AdminDocGuide) => void;
}) {
  const visual = getAdminDocumentationCategoryVisual(topic);
  const Icon = visual.Icon;
  return (
    <GCard
      index={index}
      kicker={
        <span className="inline-flex items-center gap-2">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-full"
            style={{ backgroundColor: visual.iconBg, color: visual.iconColor }}
            aria-hidden
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
          {topic}
        </span>
      }
      action={<GChip tone="neutral">{plural(guides.length, "guide")}</GChip>}
      bodyClassName="!pt-1"
      data-testid="admin-docs-topic"
    >
      <ul className="m-0 -mx-3 flex list-none flex-col p-0" aria-label={`${topic} guides`}>
        {guides.map((guide) => (
          <li key={guide.id}>
            <button
              type="button"
              onClick={() => onOpen(guide)}
              className={`${ROW_INTERACTIVE} items-start`}
              data-testid="admin-docs-guide-row"
              data-guide-id={guide.id}
            >
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-clay-deep)]" aria-hidden />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[14.5px] font-extrabold leading-snug text-[var(--sf-ink)]">{guide.title}</span>
                <span className="text-[12.5px] leading-snug text-[var(--sf-ink)]/62">{guide.summary}</span>
              </span>
              {guide.hasShots ? (
                <span
                  className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--sf-ink)]/[0.05] px-2 py-0.5 text-[11px] font-extrabold text-[var(--sf-ink)]/60"
                  title="Has screenshots"
                >
                  <Camera className="h-3 w-3" aria-hidden />
                  <span className="sr-only">Has screenshots</span>
                </span>
              ) : null}
              <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-ink)]/35" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </GCard>
  );
}

function GetTheAppCard() {
  return (
    <GCard index={0} kicker="Get the app" title="Run your school from your phone" data-testid="admin-docs-get-app">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 max-w-2xl text-[13.5px] leading-relaxed text-[var(--sf-ink)]/72">
          The MudKitchen app has your Dashboard, Admissions, Students, Messages and more. Sign in with the same email you use
          here. On Android, ask for the download link on our download page while the Google Play listing is on its way.
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <a href={APPLE_APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={gBtnPopSm}>
            Get it on the App Store
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <Link href="/download" target="_blank" className={gLinkSm}>
            Android link <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only"> (opens in a new tab)</span>
          </Link>
        </div>
      </div>
    </GCard>
  );
}

function NoGuides({ model }: { model: AdminDocumentationModel }) {
  if (model.searching) {
    return (
      <GardenEmptyState
        icon={Search}
        title={`No ${model.platform === "web" ? "web portal" : "mobile app"} guides match “${model.query.trim()}”.`}
        description="Try a shorter word, like the name of the page you're on."
        action={
          <button type="button" className={gLinkSm} onClick={model.clearSearch}>
            Clear search
          </button>
        }
        data-testid="admin-docs-empty"
      />
    );
  }
  if (model.topic !== ALL_TOPICS) {
    return (
      <GardenEmptyState
        icon={BookOpen}
        title="No guides in this topic."
        action={
          <button type="button" className={gLinkSm} onClick={() => model.setTopic(ALL_TOPICS)}>
            Show all topics
          </button>
        }
        data-testid="admin-docs-empty"
      />
    );
  }
  return (
    <GardenEmptyState
      icon={BookOpen}
      title="No guides for the features your school has turned on yet."
      description="Use Need help? in the sidebar and we'll answer your question directly."
      data-testid="admin-docs-empty"
    />
  );
}
