import { cookies } from "next/headers";
import * as Sentry from "@sentry/nextjs";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createEnrollmentChecklistSnapshotLoader,
  listEnrollmentAgreementAmendmentsForApplications,
  listIncompleteEnrollmentAgreementsForApplications,
} from "@/lib/admissions/enrollment-checklist-materialization";
import { buildEnrollmentAgreementAmendmentBannerItems } from "@/lib/admissions/enrollment-agreement-amendment-banner";
import { buildEnrollmentAgreementIncompleteBannerItems } from "@/lib/admissions/enrollment-agreement-incomplete-banner";
import { listFamilyChildrenForHomeByFamilyId, resolveFamilyPreviewGuardian } from "@/lib/admissions/family-preview-access";
import { listFamilyChildrenForHome } from "@/lib/admissions/parent-portal-access";
import { loadResolvedParentOnboardingItems } from "@/lib/admissions/parent-onboarding-status";
import { filterFamilyChildrenForProgramPortal } from "@/components/school-parent/children/parent-children-utils";
import {
  familyHasEnrolledAccessInProgram,
  userHasEnrolledAccessInProgram,
} from "@/lib/admissions/program-parent-portal-access";
import {
  listProgramCoopFamilies,
  type ProgramCoopFamily,
} from "@/lib/admissions/program-coop-directory";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { isParentHomeFridayBranchEnabled } from "@/lib/organization-settings/parent-home-features";
import { isParentFeatureEnabled } from "@/lib/organization-settings/parent-routes";
import { loadParentFridayBranchHomePageBundle } from "@/lib/parent-portal/friday-branch/load-parent-friday-branch";
import type { ParentFridayBranchPageBundle } from "@/lib/parent-portal/friday-branch/types";
import { buildParentFormAttentionItemsFromBundle } from "@/lib/school-parent/forms-documents/load-parent-form-attention-items";
import type { ParentFormAttentionItem } from "@/lib/school-parent/forms-documents/load-parent-form-attention-items";
import { buildParentFormHomeSnapshotFromBundle } from "@/lib/school-parent/forms-documents/load-parent-form-home-snapshot";
import type { ParentFormHomeSnapshot } from "@/lib/school-parent/forms-documents/load-parent-form-home-snapshot";
import { loadParentFormsDocumentsPageBundle } from "@/lib/school-parent/forms-documents/load-parent-forms";
import { messageFromCause } from "@/lib/api/error-serialization";
import { getRequestUserFromClaims } from "@/lib/auth/session";
import { reportOperationalError } from "@/lib/operational-errors";
import {
  loadParentInvoiceAttentionItems,
  loadPreviewParentInvoiceAttentionItems,
  type ParentInvoiceAttentionItem,
} from "@/lib/tuition/parent-invoice-attention";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

export type ParentHomeContentData = {
  familyChildren: Awaited<ReturnType<typeof listFamilyChildrenForHome>>;
  onboardingItems: Awaited<ReturnType<typeof loadResolvedParentOnboardingItems>>;
  enrollmentAmendmentBannerItems: ReturnType<typeof buildEnrollmentAgreementAmendmentBannerItems>;
  enrollmentIncompleteBannerItems: ReturnType<typeof buildEnrollmentAgreementIncompleteBannerItems>;
  formAttentionItems: ParentFormAttentionItem[];
  /** Unpaid custom invoices; empty when billing is off or the read fails. */
  invoiceAttentionItems: ParentInvoiceAttentionItem[];
  formSnapshot: ParentFormHomeSnapshot | null;
  coopFamilies?: ProgramCoopFamily[];
  fridayBranchHome?: ParentFridayBranchPageBundle | null;
};

function buildFridayBranchStudentOptions(
  familyChildren: Awaited<ReturnType<typeof listFamilyChildrenForHome>>,
) {
  return familyChildren
    .filter((child) => child.studentId)
    .map((child) => ({
      id: child.studentId!,
      name: child.studentName,
    }));
}

async function loadFridayBranchHomeBundle(input: {
  organizationId: string;
  familyId: string;
  features: OrganizationFeatures;
  familyChildren: Awaited<ReturnType<typeof listFamilyChildrenForHome>>;
  fridayBranchSettings?: import("@/lib/school-admin/friday-branch/friday-branch-org-settings").OrganizationFridayBranchSettings | null;
}): Promise<ParentFridayBranchPageBundle | null> {
  if (!isParentHomeFridayBranchEnabled(input.features, input.fridayBranchSettings)) {
    return null;
  }

  const admin = createAdminClient();
  const studentOptions = buildFridayBranchStudentOptions(input.familyChildren);
  return loadParentFridayBranchHomePageBundle(
    admin,
    input.organizationId,
    input.familyId,
    studentOptions,
  );
}

async function loadCoopFamiliesForHome(input: {
  organizationId: string;
  familyId: string;
  programId?: string;
  coopModeEnabled?: boolean;
  hasProgramAccess: boolean;
}): Promise<ProgramCoopFamily[] | undefined> {
  if (!input.coopModeEnabled || !input.programId || !input.hasProgramAccess) {
    return undefined;
  }

  const admin = createAdminClient();
  return listProgramCoopFamilies(admin, {
    organizationId: input.organizationId,
    programId: input.programId,
    currentFamilyId: input.familyId,
  });
}

/** A missing invoice to-do must never break Home: report it and show the rest. */
function loadInvoiceAttentionForHome(
  supabase: SupabaseClient,
  input: {
    organizationId: string;
    familyId: string;
    slug: string;
    userId?: string | null;
    features: OrganizationFeatures;
    previewBasePath?: string;
  },
  /** Set for admin preview, which can read the other payer's invoices. */
  previewGuardianId?: string | null,
): Promise<ParentInvoiceAttentionItem[]> {
  if (!isParentFeatureEnabled(input.features, "billing")) return Promise.resolve([]);
  return Sentry.startSpan(
    { name: "parent_home.content.invoices", op: "parent_home.content.invoices" },
    () =>
      previewGuardianId === undefined
        ? loadParentInvoiceAttentionItems(supabase, {
            familyId: input.familyId,
            slug: input.slug,
            previewBasePath: input.previewBasePath,
          })
        : loadPreviewParentInvoiceAttentionItems(supabase, {
            familyId: input.familyId,
            slug: input.slug,
            previewBasePath: input.previewBasePath,
            guardianId: previewGuardianId,
          }),
  ).catch(async (error: unknown) => {
    await reportOperationalError({
      supabase,
      surface: "parent_portal",
      organizationId: input.organizationId,
      organizationSlug: input.slug,
      operation: "parent_home.content.invoices",
      error: messageFromCause(error) ?? "Failed to load open invoices for Home.",
      entityType: "family",
      entityId: input.familyId,
      actor: { type: "parent", userId: input.userId ?? null },
      cause: error,
    }).catch(() => undefined);
    return [];
  });
}

export async function loadParentHomeContentData(input: {
  organizationId: string;
  familyId: string;
  slug: string;
  features: OrganizationFeatures;
  previewBasePath?: string;
  programId?: string;
  coopModeEnabled?: boolean;
  supabase?: SupabaseClient;
  fridayBranchSettings?: import("@/lib/school-admin/friday-branch/friday-branch-org-settings").OrganizationFridayBranchSettings | null;
}): Promise<ParentHomeContentData> {
  const user = await getRequestUserFromClaims();
  if (!user) {
    return emptyParentHomeContentData();
  }

  const cookieStore = await cookies();
  const supabase = input.supabase ?? createClient(cookieStore);

  return loadParentHomeContentDataForAuthUser({
    ...input,
    supabase,
    userId: user.id,
  });
}

function emptyParentHomeContentData(): ParentHomeContentData {
  return {
    familyChildren: [],
    onboardingItems: [],
    enrollmentAmendmentBannerItems: [],
    enrollmentIncompleteBannerItems: [],
    formAttentionItems: [],
    invoiceAttentionItems: [],
    formSnapshot: null,
    fridayBranchHome: null,
  };
}

export async function loadParentHomeContentDataForAuthUser(input: {
  supabase: SupabaseClient;
  userId: string;
  organizationId: string;
  familyId: string;
  slug: string;
  features: OrganizationFeatures;
  previewBasePath?: string;
  programId?: string;
  coopModeEnabled?: boolean;
  fridayBranchSettings?: import("@/lib/school-admin/friday-branch/friday-branch-org-settings").OrganizationFridayBranchSettings | null;
  /** When true, skips re-querying program enrollment (caller already verified). */
  programAccessVerified?: boolean;
  /** The user's family ids when the caller already has them (skips the family lookup). */
  familyIds?: string[];
}): Promise<ParentHomeContentData> {
  const programAccessPromise = input.programId
    ? input.programAccessVerified === true
      ? Promise.resolve(true)
      : userHasEnrolledAccessInProgram(
          input.supabase,
          input.userId,
          input.organizationId,
          input.programId,
        )
    : Promise.resolve(false);

  // The children's checklist progress and both enrollment banners read the same
  // checklists, items and templates; load them once per request.
  const checklistSnapshotLoader = createEnrollmentChecklistSnapshotLoader(
    input.supabase,
    input.organizationId,
  );

  const familyChildrenPromise = Sentry.startSpan(
    { name: "parent_home.content.children", op: "parent_home.content.children" },
    async () => {
      const children = await listFamilyChildrenForHome(
        input.supabase,
        input.organizationId,
        input.userId,
        input.familyIds,
        { checklistSnapshotLoader },
      );
      return input.programId
        ? filterFamilyChildrenForProgramPortal(children, input.programId)
        : children;
    },
  );

  const onboardingItemsPromise = Sentry.startSpan(
    { name: "parent_home.content.onboarding", op: "parent_home.content.onboarding" },
    () =>
      loadResolvedParentOnboardingItems({
        supabase: input.supabase,
        organizationId: input.organizationId,
        familyId: input.familyId,
        userId: input.userId,
        slug: input.slug,
        features: input.features,
        previewBasePath: input.previewBasePath,
        familyChildrenPromise,
      }),
  );

  const admin = createAdminClient();
  const formsFeatureEnabled = isParentFeatureEnabled(input.features, "forms_documents");

  // Forms only need the family, and the banners only need the children list, so neither waits
  // for the onboarding checks.
  const formsBundlePromise = formsFeatureEnabled
    ? Sentry.startSpan(
        { name: "parent_home.content.forms", op: "parent_home.content.forms" },
        () => loadParentFormsDocumentsPageBundle(admin, input.organizationId, input.familyId),
      )
    : Promise.resolve(null);

  const enrollmentBannersPromise = familyChildrenPromise.then((familyChildren) => {
    const applicationIds = familyChildren.map((child) => child.applicationId);
    return Sentry.startSpan(
      {
        name: "parent_home.content.enrollment_banners",
        op: "parent_home.content.enrollment_banners",
      },
      async () => {
        const [amendments, incomplete] = await Promise.all([
          listEnrollmentAgreementAmendmentsForApplications(
            input.supabase,
            input.organizationId,
            applicationIds,
            { snapshotLoader: checklistSnapshotLoader },
          ),
          listIncompleteEnrollmentAgreementsForApplications(
            input.supabase,
            input.organizationId,
            applicationIds,
            { snapshotLoader: checklistSnapshotLoader },
          ),
        ]);
        return { amendments, incomplete };
      },
    );
  });

  const fridayBranchPromise = familyChildrenPromise.then((familyChildren) =>
    Sentry.startSpan(
      { name: "parent_home.content.friday_branch", op: "parent_home.content.friday_branch" },
      () =>
        loadFridayBranchHomeBundle({
          organizationId: input.organizationId,
          familyId: input.familyId,
          features: input.features,
          familyChildren,
          fridayBranchSettings: input.fridayBranchSettings,
        }),
    ),
  );

  const invoiceAttentionPromise = loadInvoiceAttentionForHome(input.supabase, input);

  const coopFamiliesPromise = programAccessPromise.then((hasProgramAccess) =>
    loadCoopFamiliesForHome({
      organizationId: input.organizationId,
      familyId: input.familyId,
      programId: input.programId,
      coopModeEnabled: input.coopModeEnabled,
      hasProgramAccess,
    }),
  );

  const [
    familyChildren,
    onboardingItems,
    { amendments: amendmentsByApplicationId, incomplete: incompleteByApplicationId },
    coopFamilies,
    formsBundle,
    fridayBranchHome,
    invoiceAttentionItems,
  ] = await Promise.all([
    familyChildrenPromise,
    onboardingItemsPromise,
    enrollmentBannersPromise,
    coopFamiliesPromise,
    formsBundlePromise,
    fridayBranchPromise,
    invoiceAttentionPromise,
  ]);

  const formAttentionItems =
    formsBundle && formsFeatureEnabled
      ? buildParentFormAttentionItemsFromBundle(
          formsBundle,
          input.slug,
          input.previewBasePath,
        )
      : [];
  const formSnapshot =
    formsBundle && formsFeatureEnabled
      ? buildParentFormHomeSnapshotFromBundle(
          formsBundle,
          input.slug,
          input.previewBasePath,
        )
      : null;

  return {
    familyChildren,
    onboardingItems,
    enrollmentAmendmentBannerItems: buildEnrollmentAgreementAmendmentBannerItems({
      schoolSlug: input.slug,
      familyChildren,
      amendmentsByApplicationId: Object.fromEntries(amendmentsByApplicationId.entries()),
      previewBasePath: input.previewBasePath,
    }),
    enrollmentIncompleteBannerItems: buildEnrollmentAgreementIncompleteBannerItems({
      schoolSlug: input.slug,
      familyChildren,
      incompleteByApplicationId: Object.fromEntries(incompleteByApplicationId.entries()),
      previewBasePath: input.previewBasePath,
    }),
    formAttentionItems,
    invoiceAttentionItems,
    formSnapshot,
    coopFamilies,
    fridayBranchHome,
  };
}

export async function loadParentHomePreviewContentData(input: {
  organizationId: string;
  familyId: string;
  slug: string;
  features: OrganizationFeatures;
  previewBasePath?: string;
  programId?: string;
  coopModeEnabled?: boolean;
  supabase: SupabaseClient;
  fridayBranchSettings?: import("@/lib/school-admin/friday-branch/friday-branch-org-settings").OrganizationFridayBranchSettings | null;
  previewGuardianId?: string | null;
}): Promise<ParentHomeContentData> {
  const hasProgramAccess = input.programId
    ? await familyHasEnrolledAccessInProgram(
        input.supabase,
        input.organizationId,
        input.familyId,
        input.programId,
      )
    : false;

  const checklistSnapshotLoader = createEnrollmentChecklistSnapshotLoader(
    input.supabase,
    input.organizationId,
  );
  const familyChildren = input.programId
    ? filterFamilyChildrenForProgramPortal(
        await listFamilyChildrenForHomeByFamilyId(
          input.supabase,
          input.organizationId,
          input.familyId,
          { checklistSnapshotLoader },
        ),
        input.programId,
      )
    : await listFamilyChildrenForHomeByFamilyId(
        input.supabase,
        input.organizationId,
        input.familyId,
        { checklistSnapshotLoader },
      );

  const previewGuardian = await resolveFamilyPreviewGuardian(
    input.supabase,
    input.organizationId,
    input.familyId,
    input.previewGuardianId ?? null,
  );
  const previewGuardianUserId = previewGuardian?.user_id
    ? String(previewGuardian.user_id).trim() || null
    : null;
  const previewPayerGuardianId = previewGuardian?.id ? String(previewGuardian.id) : null;
  const onboardingItems = await loadResolvedParentOnboardingItems({
    supabase: input.supabase,
    organizationId: input.organizationId,
    familyId: input.familyId,
    userId: previewGuardianUserId ?? "00000000-0000-0000-0000-000000000000",
    slug: input.slug,
    features: input.features,
    previewBasePath: input.previewBasePath,
    familyChildren,
  });

  const applicationIds = familyChildren.map((child) => child.applicationId);
  const admin = createAdminClient();
  const formsFeatureEnabled = isParentFeatureEnabled(input.features, "forms_documents");

  const formsBundlePromise = formsFeatureEnabled
    ? loadParentFormsDocumentsPageBundle(admin, input.organizationId, input.familyId)
    : Promise.resolve(null);

  const [
    amendmentsByApplicationId,
    incompleteByApplicationId,
    coopFamilies,
    formsBundle,
    fridayBranchHome,
    invoiceAttentionItems,
  ] = await Promise.all([
    listEnrollmentAgreementAmendmentsForApplications(
      input.supabase,
      input.organizationId,
      applicationIds,
      { snapshotLoader: checklistSnapshotLoader },
    ),
    listIncompleteEnrollmentAgreementsForApplications(
      input.supabase,
      input.organizationId,
      applicationIds,
      { snapshotLoader: checklistSnapshotLoader },
    ),
    loadCoopFamiliesForHome({
      organizationId: input.organizationId,
      familyId: input.familyId,
      programId: input.programId,
      coopModeEnabled: input.coopModeEnabled,
      hasProgramAccess,
    }),
    formsBundlePromise,
    loadFridayBranchHomeBundle({
      organizationId: input.organizationId,
      familyId: input.familyId,
      features: input.features,
      familyChildren,
      fridayBranchSettings: input.fridayBranchSettings,
    }),
    loadInvoiceAttentionForHome(input.supabase, input, previewPayerGuardianId),
  ]);

  const formAttentionItems =
    formsBundle && formsFeatureEnabled
      ? buildParentFormAttentionItemsFromBundle(
          formsBundle,
          input.slug,
          input.previewBasePath,
        )
      : [];
  const formSnapshot =
    formsBundle && formsFeatureEnabled
      ? buildParentFormHomeSnapshotFromBundle(
          formsBundle,
          input.slug,
          input.previewBasePath,
        )
      : null;

  return {
    familyChildren,
    onboardingItems,
    enrollmentAmendmentBannerItems: buildEnrollmentAgreementAmendmentBannerItems({
      schoolSlug: input.slug,
      familyChildren,
      amendmentsByApplicationId: Object.fromEntries(amendmentsByApplicationId.entries()),
      previewBasePath: input.previewBasePath,
    }),
    enrollmentIncompleteBannerItems: buildEnrollmentAgreementIncompleteBannerItems({
      schoolSlug: input.slug,
      familyChildren,
      incompleteByApplicationId: Object.fromEntries(incompleteByApplicationId.entries()),
      previewBasePath: input.previewBasePath,
    }),
    formAttentionItems,
    invoiceAttentionItems,
    formSnapshot,
    coopFamilies,
    fridayBranchHome,
  };
}
