"use client";

import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import DemoAdminGardenShell, { DEMO_ADMIN_USER } from "@/components/demo/shared/DemoAdminGardenShell";
import { useSchoolAdminStoryTheme } from "@/components/school-admin/SchoolAdminStoryShell";
import CommitteeWorkspaceShell from "@/components/school-admin/committees/CommitteeWorkspaceShell";
import {
  CommitteePreviewDataProvider,
  type CommitteePreviewData,
} from "@/components/school-admin/committees/committee-preview-data";
import { CommitteeSurfaceProvider } from "@/components/school-admin/committees/committee-surface";
import CommitteesGardenOverview from "@/components/school-admin/committees/garden/CommitteesGardenOverview";
import type { CommitteesModel } from "@/components/school-admin/committees/useCommitteesModel";
import { AdminGardenPage } from "@/components/school-admin/garden/kit";
import { schoolAdminDemoConfigs, schoolTeacherDemoConfigs } from "@/data/school-demos/dashboard-registry";
import type { SchoolAdminDemoConfig } from "@/data/school-demos/demo-dashboard-types";
import { DEMO_PORTAL_ORG_ID, DEMO_PORTAL_SLUG } from "@/data/school-demos/demo-portal-shared";
import {
  buildGenericCommitteeFixtures,
  type DemoCommitteeFixtures,
} from "@/data/school-demos/generic-committees-fixtures";
import {
  buildHoneycombCommitteeActivity,
  buildHoneycombCommitteeDetail,
  buildHoneycombCommitteeJoinRequests,
  buildHoneycombCommitteeList,
  HONEYCOMB_FESTIVAL_COMMITTEE_ID,
} from "@/data/school-demos/honeycomb-committees-fixtures";
import {
  buildMicahsCommitteeActivity,
  buildMicahsCommitteeDetail,
  buildMicahsCommitteeJoinRequests,
  buildMicahsCommitteeList,
  MICAHS_FUNDRAISING_COMMITTEE_ID,
} from "@/data/school-demos/micahs-mission-committees-fixtures";
import type { CommitteeActivityItem } from "@/lib/committees/activity-feed";
import type {
  Committee,
  CommitteeJoinRequest,
  CommitteeRole,
  CommitteeWorkspaceSection,
} from "@/lib/committees/types";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import {
  deriveCommitteeRosterMetrics,
  filterCommitteesByRosterFilter,
  type CommitteeRosterFilter,
} from "@/lib/school-admin/admin-committee-roster-metrics";
import { createClient } from "@/utils/supabase/client";

type CommitteeFixtures = DemoCommitteeFixtures;

/** Schools with their own committees; every other school gets the generic three. */
const COMMITTEE_FIXTURES: Record<string, () => CommitteeFixtures> = {
  "honeycomb-cottage-school": () => {
    const activity = buildHoneycombCommitteeActivity();
    const committees = buildHoneycombCommitteeList();
    const details: Record<string, Committee> = {};
    const activityByCommitteeId: Record<string, CommitteeActivityItem[]> = {};
    for (const item of committees) {
      const detail = buildHoneycombCommitteeDetail(item);
      if (detail) details[item.id] = detail;
      activityByCommitteeId[item.id] = activity.filter((entry) => entry.committeeId === item.id);
    }
    return {
      committees,
      details,
      featuredId: HONEYCOMB_FESTIVAL_COMMITTEE_ID,
      joinRequests: buildHoneycombCommitteeJoinRequests(),
      activityByCommitteeId,
      orgActivity: activity,
    };
  },
  "micahs-mission-school": () => {
    const activity = buildMicahsCommitteeActivity();
    const committees = buildMicahsCommitteeList();
    const details: Record<string, Committee> = {};
    const activityByCommitteeId: Record<string, CommitteeActivityItem[]> = {};
    for (const item of committees) {
      const detail = buildMicahsCommitteeDetail(item);
      if (detail) details[item.id] = detail;
      activityByCommitteeId[item.id] = activity.filter((entry) => entry.committeeId === item.id);
    }
    return {
      committees,
      details,
      featuredId: MICAHS_FUNDRAISING_COMMITTEE_ID,
      joinRequests: buildMicahsCommitteeJoinRequests(),
      activityByCommitteeId,
      orgActivity: activity,
    };
  },
};

/** The generic committees, in the school's name and its teacher demo's classrooms. */
function genericFixtures(demoSlug: string, config: SchoolAdminDemoConfig): CommitteeFixtures {
  const teacher = schoolTeacherDemoConfigs[demoSlug];
  const classrooms = teacher
    ? teacher.programOrder.map((key) => teacher.programLabels[key]).filter((label): label is string => Boolean(label))
    : [];
  return buildGenericCommitteeFixtures({
    schoolName: config.copy.schoolName,
    shortName: config.copy.schoolShortName,
    classrooms,
  });
}

/**
 * Walkthrough Committees step: the REAL Garden admin frame and Committees views, fed by
 * fixtures. It opens on the featured committee's Tasks board and is interactive: tasks and
 * messages change on screen, join requests can be approved or declined, and "All committees"
 * leads to the overview. Nothing navigates or saves: the committee views read
 * `CommitteePreviewData` instead of the network and keep every change local.
 */
export default function DemoAdminGardenCommittees({ demoSlug }: { demoSlug: string }) {
  const config = schoolAdminDemoConfigs[demoSlug];
  const fixtures = useMemo(
    () => (config ? (COMMITTEE_FIXTURES[demoSlug]?.() ?? genericFixtures(demoSlug, config)) : null),
    [config, demoSlug],
  );
  const previewPathname = useMemo(() => schoolAdminPath(DEMO_PORTAL_SLUG, "committees"), []);

  if (!config || !fixtures) return null;

  return (
    <DemoAdminGardenShell
      config={config}
      previewPathname={previewPathname}
      data-testid="demo-admin-garden-committees"
    >
      {() => <DemoCommitteesPage fixtures={fixtures} />}
    </DemoAdminGardenShell>
  );
}

function DemoCommitteesPage({ fixtures }: { fixtures: CommitteeFixtures }) {
  const { theme, C } = useSchoolAdminStoryTheme();
  const supabase = useMemo(() => createClient(), []);
  const [details, setDetails] = useState(fixtures.details);
  const [joinRequests, setJoinRequests] = useState(fixtures.joinRequests);
  const [committeeId, setCommitteeId] = useState<string | null>(fixtures.featuredId);
  const [activeSection, setActiveSection] = useState<CommitteeWorkspaceSection>("tasks");
  const [rosterFilter, setRosterFilter] = useState<CommitteeRosterFilter>("all");

  const activeCommittee = committeeId ? (details[committeeId] ?? null) : null;

  /** Sections hand back an edited committee; keep it as that committee's fixture. */
  const setActiveCommittee = useCallback<Dispatch<SetStateAction<Committee | null>>>(
    (action) => {
      setDetails((current) => {
        const previous = committeeId ? (current[committeeId] ?? null) : null;
        const next = typeof action === "function" ? action(previous) : action;
        return next ? { ...current, [next.id]: next } : current;
      });
    },
    [committeeId],
  );

  // The list's member counts follow approvals.
  const committees = useMemo(
    () =>
      fixtures.committees.map((item) =>
        details[item.id] ? { ...item, memberCount: details[item.id].members.length } : item,
      ),
    [details, fixtures.committees],
  );

  const resolveJoinRequest = useCallback(
    (
      request: CommitteeJoinRequest,
      outcome: "approved" | "declined",
      memberRole: CommitteeRole,
      dutyRoleId: string | null,
    ) => {
      setJoinRequests((current) => current.filter((item) => item.id !== request.id));
      if (outcome !== "approved") return;
      setDetails((current) => {
        const committee = current[request.committeeId];
        if (!committee) return current;
        const memberId = `preview-member-${request.id}`;
        return {
          ...current,
          [committee.id]: {
            ...committee,
            dutyRoles: committee.dutyRoles.map((role) =>
              role.id === dutyRoleId ? { ...role, assigneeId: memberId } : role,
            ),
            members: [
              ...committee.members,
              {
                id: memberId,
                committeeId: committee.id,
                organizationId: committee.organizationId,
                userId: request.userId,
                guardianId: request.guardianId,
                staffMemberId: request.staffMemberId,
                name: request.guardianName ?? "New volunteer",
                email: request.guardianEmail ?? "",
                role: memberRole,
                status: "active",
                grade: request.grade ?? undefined,
              },
            ],
          },
        };
      });
    },
    [],
  );

  const preview = useMemo<CommitteePreviewData>(
    () => ({
      joinRequests,
      activityByCommitteeId: fixtures.activityByCommitteeId,
      adminName: DEMO_ADMIN_USER.displayName,
      resolveJoinRequest,
    }),
    [fixtures.activityByCommitteeId, joinRequests, resolveJoinRequest],
  );

  const pendingRequestCount = joinRequests.filter((request) => request.status === "pending").length;
  const openCommittee = useCallback((id: string, section = "home") => {
    setCommitteeId(id);
    setActiveSection(section as CommitteeWorkspaceSection);
  }, []);

  const model = useMemo<CommitteesModel>(
    () => ({
      supabase,
      committeeId,
      activeSection,
      initialProjectId: null,
      loading: false,
      listError: null,
      retryList: () => {},
      refreshListQuietly: () => {},
      committees,
      filteredCommittees: filterCommitteesByRosterFilter(committees, rosterFilter),
      templates: [],
      metrics: deriveCommitteeRosterMetrics(committees, pendingRequestCount),
      rosterFilter,
      setRosterFilter,
      lastChangedId: null,
      displayedCommittee: activeCommittee,
      loadingCommittee: false,
      committeeError: null,
      retryCommittee: () => {},
      setActiveCommittee,
      pendingRequestCount,
      loadPendingRequestCount: async () => {},
      orgActivityItems: fixtures.orgActivity,
      loadingOrgActivity: false,
      orgActivityError: null,
      retryOrgActivity: () => {},
      openCommittee,
      back: () => setCommitteeId(null),
      changeSection: (section: string) => setActiveSection(section as CommitteeWorkspaceSection),
      createCommittee: async () => {
        throw new Error("Not available in the demo.");
      },
      archiveActiveCommittee: async () => null,
    }),
    [
      activeCommittee,
      activeSection,
      committeeId,
      committees,
      fixtures.orgActivity,
      openCommittee,
      pendingRequestCount,
      rosterFilter,
      setActiveCommittee,
      supabase,
    ],
  );

  return (
    <CommitteePreviewDataProvider value={preview}>
      {activeCommittee ? (
        <div className="flex h-full min-h-0 flex-1 flex-col">
          <CommitteeWorkspaceShell
            committee={activeCommittee}
            theme={theme}
            composeTokens={C}
            supabase={supabase}
            organizationId={DEMO_PORTAL_ORG_ID}
            schoolSlug={DEMO_PORTAL_SLUG}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            onBack={model.back}
            onCommitteeChange={setActiveCommittee}
          />
        </div>
      ) : (
        <AdminGardenPage theme={theme} data-testid="committees-page">
          <CommitteeSurfaceProvider value="admin-garden">
            <CommitteesGardenOverview
              model={model}
              theme={theme}
              organizationId={DEMO_PORTAL_ORG_ID}
              slug={DEMO_PORTAL_SLUG}
              onCreate={() => {}}
            />
          </CommitteeSurfaceProvider>
        </AdminGardenPage>
      )}
    </CommitteePreviewDataProvider>
  );
}
