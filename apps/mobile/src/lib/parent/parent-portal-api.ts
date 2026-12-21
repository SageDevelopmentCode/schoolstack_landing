import { throwMobileApiFormDataError } from '@/lib/api-form-data-error';
import {
  assertApiAuthenticated,
  fetchWithAuth,
  getApiAuthHeaders,
  refreshApiAuthHeaders,
  throwUnauthorized,
} from '@/lib/auth/auth-session';
import {
  assertPreviewWriteAllowed,
  isPreviewSessionActive,
} from '@/lib/platform-admin/preview-session-store';
import { appendLocalFileToFormData } from '@/lib/upload/append-local-file-to-form-data';
import {
  fetchMobilePreviewApi,
  resolveParentPreviewPath,
} from '@/lib/platform-admin/mobile-preview-api';
import { resolveChecklistProgress } from '@/lib/admissions/enrollment-checklist';
import type { ChildProfileData } from '@/lib/parent/parent-children-utils';
import type {
  Committee,
  CommitteeWorkspaceLoad,
  CommitteeWorkspaceSection,
  ParentCommitteeBrowseItem,
  ParentCommitteeListItem,
} from '@/lib/parent/parent-committees-types';
import type {
  ClassroomSignupResponse,
  ParentClassroomSignupDetail,
  ParentClassroomSignupsPageBundle,
  ParentSignupAttentionItem,
} from '@/lib/parent/parent-classroom-signups-types';
import type {
  ParentFormDetail,
  ParentFormDownloadPayload,
  ParentFormListItem,
  ParentFormsDocumentsPageBundle,
  SubmitParentFormInput,
} from '@/lib/parent/parent-forms-documents-types';
import type {
  ParentNewsletterDetailBundle,
  ParentNewslettersListBundle,
} from '@/lib/parent/parent-newsletters-types';
import type { ParentNewForYou } from '@/lib/parent/parent-content-reads';
import type { AttendanceHistoryResponse } from '@/lib/attendance/attendance-types';
import type { ParentPortalFeatures } from '@/lib/parent/parent-features';
import type {
  ParentFridayBranchClassDetailBundle,
  ParentFridayBranchPageBundle,
} from '@/lib/parent/parent-friday-branch-types';
import type { OrganizationBranding } from '@/lib/organization-settings/types';
import type { OrganizationEvent, ParentCalendarInitialData } from '@/lib/school-events/types';
import type { BulletinPost } from '@/lib/school-bulletin/types';
import { adaptParentDocumentationGuidesForMobile } from '@/lib/parent/parent-documentation-mobile';
import { buildParentCoopCurriculumPdfUrlApiPath } from '@/lib/pdf/build-parent-portal-pdf-request';

const siteUrl = process.env.EXPO_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? 'https://trymudkitchen.com';

type FetchParentApiOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
};

type ParentApiErrorPayload = {
  error?: string;
  code?: string;
};

export class ParentPortalApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ParentPortalApiError';
    this.status = status;
    this.code = code;
  }
}

export function isFridayBranchParentPortalPausedError(err: unknown): boolean {
  if (err instanceof ParentPortalApiError) {
    return err.code === 'friday_branch_paused';
  }
  if (err instanceof Error) {
    return err.message.toLowerCase().includes('signup is paused');
  }
  return false;
}

function throwParentApiError(payload: ParentApiErrorPayload, status: number): never {
  throw new ParentPortalApiError(
    typeof payload.error === 'string' ? payload.error : 'Request failed.',
    status,
    typeof payload.code === 'string' ? payload.code : undefined,
  );
}

export async function fetchParentApi<T>(
  path: string,
  options: FetchParentApiOptions = {},
): Promise<T> {
  assertPreviewWriteAllowed(options.method);
  const previewPath = resolveParentPreviewPath(path);
  if (previewPath) {
    return fetchMobilePreviewApi<T>(previewPath, options);
  }
  if (isPreviewSessionActive()) {
    throw new Error('Preview mode could not load this screen.');
  }

  const response = await fetchWithAuth(`${siteUrl}${path}`, {
    method: options.method ?? 'GET',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    includeJson: options.body !== undefined,
    signOutOnFailure: false,
  });

  const payload = (await response.json().catch(() => ({}))) as T & ParentApiErrorPayload;
  if (!response.ok) {
    throwParentApiError(payload, response.status);
  }

  return payload;
}

/** Non-critical parent API fetch — 401 throws without signing the user out. */
export async function fetchParentApiSoft<T>(
  path: string,
  options: FetchParentApiOptions = {},
): Promise<T> {
  assertPreviewWriteAllowed(options.method);
  const previewPath = resolveParentPreviewPath(path);
  if (previewPath) {
    return fetchMobilePreviewApi<T>(previewPath, options);
  }
  if (isPreviewSessionActive()) {
    throw new Error('Preview mode could not load this screen.');
  }

  const response = await fetchWithAuth(`${siteUrl}${path}`, {
    method: options.method ?? 'GET',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    includeJson: options.body !== undefined,
    signOutOnFailure: false,
  });

  const payload = (await response.json().catch(() => ({}))) as T & ParentApiErrorPayload;
  if (response.status === 401) {
    throwUnauthorized();
  }
  if (!response.ok) {
    throwParentApiError(payload, response.status);
  }

  return payload;
}

export async function submitParentSupportRequest(
  input: import('@/lib/support-request').SubmitPortalSupportRequestInput,
): Promise<void> {
  const formData = new FormData();
  formData.append('organizationId', input.organizationId);
  formData.append('topic', input.topic);
  formData.append('description', input.description.trim());

  if (input.sourcePagePath?.trim()) {
    formData.append('sourcePagePath', input.sourcePagePath.trim());
  }

  for (const file of input.attachments ?? []) {
    await appendLocalFileToFormData(formData, 'attachments', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType ?? 'application/octet-stream',
    });
  }

  await fetchParentApiFormData('/api/parent-portal/support-requests', formData);
}

export async function fetchParentApiFormData<T>(
  path: string,
  formData: FormData,
  method: 'POST' | 'PATCH' = 'POST',
): Promise<T> {
  assertPreviewWriteAllowed(method);
  const previewPath = resolveParentPreviewPath(path);
  if (previewPath) {
    throw new Error('Preview mode is read-only.');
  }
  if (isPreviewSessionActive()) {
    throw new Error('Preview mode could not load this screen.');
  }

  const response = await fetch(`${siteUrl}${path}`, {
    method,
    headers: await getApiAuthHeaders(false),
    body: formData,
  });

  const rawText = await response.text();
  let payload = {} as T & { error?: string; code?: string };
  if (rawText.trim()) {
    try {
      payload = JSON.parse(rawText) as T & { error?: string; code?: string };
    } catch {
      payload = {} as T & { error?: string; code?: string };
    }
  }

  await assertApiAuthenticated(response);
  if (!response.ok) {
    throwMobileApiFormDataError(response.status, payload, rawText);
  }

  return payload;
}

export type FamilyUserProfile = {
  email: string;
  displayName: string;
  profilePhotoUrl: string | null;
};

export type FamilyChildOverview = {
  applicationId: string;
  studentId: string | null;
  studentName: string;
  profilePhotoUrl: string | null;
  grade: string | null;
  status: string;
  statusLabel: string;
  isEnrolled: boolean;
  checklistProgress: { completed: number; total: number } | null;
};

export type ParentQuickAction = {
  key: string;
  label: string;
  href: string;
  iconSlug: string;
  enabled: boolean;
};

export type ResolvedParentOnboardingItem = {
  id: string;
  label: string;
  icon?: string;
  target: string;
  href: string;
  completed: boolean;
  autoTracked: boolean;
};

export type EnrollmentAgreementAmendmentBannerItem = {
  applicationId: string;
  studentName: string;
  checklistItemLabel: string;
  amendmentNotice: string;
  enrollmentHref: string;
};

export type EnrollmentAgreementIncompleteBannerItem = {
  applicationId: string;
  studentName: string;
  checklistItemLabel: string;
  enrollmentHref: string;
};

export type ParentFormAttentionItem = {
  formId: string;
  formTitle: string;
  studentNames: string[];
  dueDate: string | null;
  formsHref: string;
};

/** An unpaid custom invoice, as a Home to-do (web builds the copy). */
export type ParentInvoiceAttentionItem = {
  chargeId: string;
  title: string;
  subtitle: string;
  overdue: boolean;
  href: string;
};

export type ParentFormHomeSnapshotItem = {
  formId: string;
  formTitle: string;
  studentNames: string[];
  listStatus: 'needs_action' | 'signed';
  responseStatus: 'pending' | 'overdue' | 'signed';
  dueDate: string | null;
  signedAt: string | null;
  formsHref: string;
};

export type ParentFormHomeSnapshot = {
  counts: { all: number; needsAction: number; signed: number };
  items: ParentFormHomeSnapshotItem[];
  formsPageHref: string;
};

export type ParentHomeData = {
  branding: OrganizationBranding;
  schoolSlug: string;
  schoolName: string;
  organizationId: string;
  features?: ParentPortalFeatures;
  userProfile: FamilyUserProfile;
  familyChildren: FamilyChildOverview[];
  quickActions: ParentQuickAction[];
  onboardingItems: ResolvedParentOnboardingItem[];
  upcomingEvents: OrganizationEvent[];
  enrollmentAmendmentBannerItems: EnrollmentAgreementAmendmentBannerItem[];
  enrollmentIncompleteBannerItems?: EnrollmentAgreementIncompleteBannerItem[];
  formAttentionItems?: ParentFormAttentionItem[];
  /** Older servers omit it. */
  invoiceAttentionItems?: ParentInvoiceAttentionItem[];
  formSnapshot?: ParentFormHomeSnapshot | null;
  bulletinEnabled: boolean;
  schoolGalleryEnabled?: boolean;
  parentNewslettersEnabled?: boolean;
  bulletinPosts: BulletinPost[];
  /** Whether this family can send community posts for review. */
  bulletinSubmissions?: { enabled: boolean };
  fridayBranchHome?: ParentFridayBranchPageBundle | null;
  fridayBranchParentPortalPaused?: boolean;
  featureAnnouncements?: ResolvedParentFeatureAnnouncement[];
  documentationGuides?: ParentDocGuide[];
  /** Unread bulletin posts and newsletters for the Home "New for you" strip. */
  newForYou?: ParentNewForYou;
};

export type ProgramCoopLearner = {
  studentId: string;
  firstName: string;
  grade: string | null;
  profilePhotoUrl: string | null;
};

export type ProgramCoopFamily = {
  familyId: string;
  familyName: string;
  isCurrentFamily: boolean;
  contactGuardianId: string | null;
  learners: ProgramCoopLearner[];
  enrolledAt: string | null;
};

export type ParentDocGuideStep = {
  title: string;
  description: string;
  action?: {
    label: string;
    href: string;
  };
};

export type ParentDocGuide = {
  id: string;
  title: string;
  category: string;
  summary: string;
  keywords: string[];
  steps: ParentDocGuideStep[];
};

export type ResolvedParentFeatureAnnouncement = {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  feature: string;
  href: string;
  publishedAt: string;
};

export type ParentProgramHomeData = ParentHomeData & {
  programId: string;
  programSlug: string;
  programPortalLabel: string;
  coopModeEnabled: boolean;
  parentNavBasePath?: string;
  coopFamilies?: ProgramCoopFamily[];
  featureAnnouncements?: ResolvedParentFeatureAnnouncement[];
  documentationGuides?: ParentDocGuide[];
};

export function normalizeParentHomeData(data: ParentHomeData): ParentHomeData {
  const rawGuides = data.documentationGuides ?? [];
  const slug = data.schoolSlug;
  return {
    ...data,
    bulletinEnabled: data.bulletinEnabled ?? false,
    schoolGalleryEnabled: data.schoolGalleryEnabled ?? false,
    parentNewslettersEnabled: data.parentNewslettersEnabled ?? false,
    bulletinPosts: data.bulletinPosts ?? [],
    newForYou: data.newForYou ?? { items: [] },
    fridayBranchHome: data.fridayBranchHome ?? null,
    featureAnnouncements: data.featureAnnouncements ?? [],
    documentationGuides: slug
      ? adaptParentDocumentationGuidesForMobile(rawGuides, slug)
      : rawGuides,
  };
}

export function normalizeParentProgramHomeData(
  data: ParentProgramHomeData,
): ParentProgramHomeData {
  return {
    ...normalizeParentHomeData(data),
    programId: data.programId,
    programSlug: data.programSlug,
    programPortalLabel: data.programPortalLabel,
    coopModeEnabled: data.coopModeEnabled,
    parentNavBasePath: data.parentNavBasePath,
    coopFamilies: data.coopFamilies ?? [],
    featureAnnouncements: data.featureAnnouncements ?? [],
    documentationGuides: data.documentationGuides ?? [],
  };
}

export async function fetchParentHomeData(
  organizationId: string,
  slug: string,
): Promise<ParentHomeData> {
  const query = new URLSearchParams({ organizationId, slug }).toString();
  const payload = await fetchParentApi<ParentHomeData>(`/api/parent-portal/home?${query}`);
  return normalizeParentHomeData(payload);
}

export async function fetchParentProgramHomeData(
  organizationId: string,
  slug: string,
  programSlug: string,
): Promise<ParentProgramHomeData> {
  const query = new URLSearchParams({ organizationId, slug, programSlug }).toString();
  const payload = await fetchParentApi<ParentProgramHomeData>(`/api/parent-portal/home?${query}`);
  return normalizeParentProgramHomeData(payload);
}

export type ParentPortalContextOptionMobile = {
  id: 'main' | `program:${string}`;
  label: string;
  portalSlug?: string;
  programId?: string;
  entryHref?: string;
  mobileEntryPath: string;
};

export type ParentPortalProgramContextMobile = {
  programId: string;
  portalSlug: string;
  displayLabel: string;
  coopMode: boolean;
  features: ParentPortalFeatures & {
    featureNav?: Record<string, unknown>;
  };
  mobileEntryPath: string;
};

export type ParentPortalContextsData = {
  contexts: ParentPortalContextOptionMobile[];
  programsByPortalSlug: Record<string, ParentPortalProgramContextMobile>;
  redirectAwayFromMainPortal: boolean;
  defaultMobileEntryPath: string;
};

export async function fetchParentPortalContexts(
  organizationId: string,
  slug: string,
): Promise<ParentPortalContextsData> {
  const query = new URLSearchParams({ organizationId, slug }).toString();
  return fetchParentApi<ParentPortalContextsData>(`/api/parent-portal/portal-contexts?${query}`);
}

export type ParentAssignedTeacher = {
  id: string;
  name: string;
  roleTitle: string | null;
  profilePhotoUrl: string | null;
};

export async function fetchAssignedTeachersForStudent(
  organizationId: string,
  studentId: string,
): Promise<ParentAssignedTeacher[]> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApiSoft<{ teachers: ParentAssignedTeacher[] }>(
    `/api/parent-portal/students/${encodeURIComponent(studentId)}/teachers?${query}`,
  );
  return payload.teachers ?? [];
}

export async function fetchParentChildProfile(
  applicationId: string,
  organizationId: string,
): Promise<ChildProfileData> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApi<{ profile: ChildProfileData }>(
    `/api/parent-portal/children/${encodeURIComponent(applicationId)}/profile?${query}`,
  );
  if (!payload.profile?.application) {
    throw new Error('Could not load this student profile.');
  }
  const profile = payload.profile;
  return {
    ...profile,
    application: {
      ...profile.application,
      feeStatus: profile.application.feeStatus ?? 'not_required',
    },
    checklist: profile.checklist
      ? {
          ...profile.checklist,
          progress: resolveChecklistProgress(profile.checklist),
        }
      : null,
  };
}

export type ParentCalendarData = ParentCalendarInitialData & {
  timezone: string;
};

export async function fetchParentCalendarData(
  organizationId: string,
  slug: string,
  programId?: string,
): Promise<ParentCalendarData> {
  const params = new URLSearchParams({ organizationId, slug });
  if (programId) {
    params.set('programId', programId);
  }
  return fetchParentApi<ParentCalendarData>(`/api/parent-portal/calendar?${params.toString()}`);
}

export async function fetchParentMessagesUnreadCount(
  organizationId: string,
  schoolName: string,
): Promise<number> {
  const query = new URLSearchParams({ organizationId, schoolName }).toString();
  const payload = await fetchParentApi<{ unreadCount?: number }>(
    `/api/parent-portal/messages/unread-count?${query}`,
  );
  return payload.unreadCount ?? 0;
}

export type ChargeStatus =
  | 'scheduled'
  | 'sent'
  | 'paid'
  | 'overdue'
  | 'waived'
  | 'void';

export type ChargeType = 'tuition' | 'fee' | 'adjustment_credit' | 'late_fee' | 'invoice';

/** Set on custom invoices a school admin writes by hand. */
export type TuitionChargeMetadata = {
  invoiceKind?: 'incidental' | 'tuition_prepayment';
  description?: string;
};

export type TuitionCharge = {
  id: string;
  organizationId: string;
  assignmentId: string;
  familyId: string;
  guardianId: string | null;
  label: string;
  baseAmountCents: number;
  amountCents: number;
  paidCents: number;
  currency: string;
  dueDate: string;
  status: ChargeStatus;
  chargeType: ChargeType;
  installmentNumber: number | null;
  metadata?: TuitionChargeMetadata;
  sentAt: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type ParentTuitionPaymentRecord = {
  id: string;
  organizationId: string;
  familyId: string;
  tuitionChargeId: string | null;
  label: string | null;
  amountCents: number;
  chargedAmountCents: number | null;
  processingFeeCents: number | null;
  paymentMethodType: 'card' | 'us_bank_account' | null;
  stripeCheckoutSessionId: string | null;
  status: string;
  paidAt: string | null;
  createdAt: string;
  stripeProviderStatus: string | null;
  studentFirstName: string | null;
  enrollmentId: string | null;
  /** Set when the payment paid a custom invoice; older servers omit it. */
  invoiceKind?: 'incidental' | 'tuition_prepayment' | null;
};

export type SavedPaymentMethodSummary = {
  brand: string | null;
  last4: string | null;
  expMonth: number | null;
  expYear: number | null;
};

export type FamilyBillingReadinessState =
  | 'ready'
  | 'needs_assignment'
  | 'needs_payment_plan'
  | 'no_charges';

export type FamilyBillingReadiness = {
  state: FamilyBillingReadinessState;
  enrollmentChecklistHref: string | null;
  childrenNames: string[];
};

export type ParentBillingNextCharge = {
  label: string;
  dueDate: string;
  amountCents: number;
};

export type TuitionPaymentPlanSummary = {
  id: string;
  organizationId: string;
  ratePlanId: string;
  name: string;
  installmentCount: number;
  installmentAmountCents: number;
  billingDayOfMonth: number | null;
  isDefault: boolean;
};

export type TuitionRateTierSummary = {
  id: string;
  label: string;
  amountCents: number;
  isDefault: boolean;
};

export type TuitionFeeComponentSummary = {
  id: string;
  label: string;
  amountCents: number;
  timing: 'enrollment' | 'first_installment' | 'annual';
};

export type TuitionEnrollmentAssignmentSummary = {
  id: string;
  organizationId: string;
  enrollmentId: string;
  familyId: string;
  ratePlanId: string;
  rateTierId: string | null;
  paymentPlanId: string;
  effectiveStart: string | null;
  effectiveEnd: string | null;
  status: string;
};

export type RatePlanWithDetailsSummary = {
  id: string;
  name: string;
  amountCents: number;
  effectiveStart: string | null;
  effectiveEnd: string | null;
  paymentPlans: TuitionPaymentPlanSummary[];
  feeComponents: TuitionFeeComponentSummary[];
  tiers: TuitionRateTierSummary[];
};

export type EnrollmentTuitionSelectionContext = {
  assignment: TuitionEnrollmentAssignmentSummary;
  ratePlan: RatePlanWithDetailsSummary;
};

export type FamilyTuitionSelectionItem = {
  studentName: string;
  context: EnrollmentTuitionSelectionContext;
};

export type TuitionAdjustment = {
  id: string;
  organizationId: string;
  assignmentId: string;
  scope: string;
  adjustmentType: string;
  valuePercent: number | null;
  valueCents: number | null;
  reason: string;
  status: string;
};

export type ParentBillingChildView = {
  childKey: string;
  studentName: string;
  assignmentId: string | null;
  annualTuitionCents: number;
  balanceDueCents: number;
  totalRemainingCents: number;
  nextCharge: ParentBillingNextCharge | null;
  nextChargeId: string | null;
  status: 'needs_schedule' | 'ready' | 'no_assignment';
  selectionItem: FamilyTuitionSelectionItem | null;
  paymentPlanLabel: string | null;
};

export type ParentBillingFamilySummary = {
  balanceDueCents: number;
  totalRemainingCents: number;
  familyTotalRemainingCents: number | null;
  annualTuitionCents: number;
  nextCharge: ParentBillingNextCharge | null;
  hasPendingSchedule: boolean;
  children: ParentBillingChildView[];
};

export type ParentBillingData = {
  branding: OrganizationBranding;
  schoolSlug: string;
  schoolName: string;
  organizationId: string;
  familyId: string;
  charges: TuitionCharge[];
  allFamilyCharges: TuitionCharge[];
  payments: ParentTuitionPaymentRecord[];
  adjustments: TuitionAdjustment[];
  readiness: FamilyBillingReadiness;
  familySummary: ParentBillingFamilySummary;
  autopayEnabled: boolean;
  savedPaymentMethod: SavedPaymentMethodSummary | null;
  recentAutopayFailure: { createdAt: string; summary: string } | null;
  guardianId: string | null;
  hasBillingSplit: boolean;
  initialChildKey: string | null;
  showTaxCreditPaymentBanner: boolean;
  tuitionAgreements?: ParentFormListItem[];
};

export type CheckoutPaymentMethod = 'card' | 'us_bank_account';

/** Parent receipt PDF route for one payment (needs the bearer headers from getApiAuthHeaders). */
export function parentPaymentReceiptPdfUrl(
  organizationId: string,
  familyId: string,
  paymentId: string,
): string {
  const query = new URLSearchParams({ organizationId, familyId }).toString();
  return `${siteUrl}/api/parent-portal/billing/payments/${encodeURIComponent(paymentId)}/receipt-pdf?${query}`;
}

export async function fetchParentBillingData(
  organizationId: string,
  slug: string,
): Promise<ParentBillingData> {
  const query = new URLSearchParams({ organizationId, slug }).toString();
  return fetchParentApi<ParentBillingData>(`/api/parent-portal/billing?${query}`);
}

export async function createTuitionCheckout(
  chargeId: string,
  input: {
    paymentMethod: CheckoutPaymentMethod;
    orgSlug: string;
    amountCents?: number;
  },
): Promise<{ checkoutUrl: string }> {
  return fetchParentApi<{ checkoutUrl: string }>(
    `/api/tuition/charges/${chargeId}/checkout`,
    {
      method: 'POST',
      body: { ...input, returnTo: 'mobile' },
    },
  );
}

export async function createCombinedTuitionCheckout(input: {
  chargeIds: string[];
  paymentMethod: CheckoutPaymentMethod;
  orgSlug: string;
}): Promise<{ checkoutUrl: string }> {
  return fetchParentApi<{ checkoutUrl: string }>(
    '/api/tuition/charges/combined-checkout',
    {
      method: 'POST',
      body: { ...input, returnTo: 'mobile' },
    },
  );
}

export async function createPaymentMethodSetup(input: {
  organizationId: string;
  familyId: string;
  orgSlug: string;
}): Promise<{ checkoutUrl: string }> {
  return fetchParentApi<{ checkoutUrl: string }>('/api/tuition/payment-method/setup', {
    method: 'POST',
    body: { ...input, returnTo: 'mobile' },
  });
}

export async function setAutopayEnabled(input: {
  organizationId: string;
  familyId: string;
  enabled: boolean;
}): Promise<void> {
  await fetchParentApi('/api/tuition/autopay', {
    method: 'POST',
    body: input,
  });
}

export async function saveEnrollmentPaymentPlan(
  enrollmentId: string,
  paymentPlanId: string,
): Promise<void> {
  await fetchParentApi(`/api/tuition/enrollments/${enrollmentId}/payment-plan`, {
    method: 'POST',
    body: { paymentPlanId },
  });
}

export type ParentNotificationSettings = {
  familyId: string;
  loginEmail: string | null;
  configuredEmails: string[];
  effectiveEmails: string[];
  sources: string[];
};

export async function fetchParentNotificationSettings(
  organizationId: string,
): Promise<ParentNotificationSettings> {
  return fetchParentApi<ParentNotificationSettings>(
    `/api/parent-portal/notification-settings?organizationId=${encodeURIComponent(organizationId)}`,
  );
}

export async function updateParentNotificationSettings(
  organizationId: string,
  emails: string[],
): Promise<ParentNotificationSettings> {
  return fetchParentApi<ParentNotificationSettings>('/api/parent-portal/notification-settings', {
    method: 'PATCH',
    body: { organizationId, emails },
  });
}

export type {
  Committee,
  ParentCommitteeBrowseItem,
  ParentCommitteeListItem,
  ParentCommitteesData,
} from '@/lib/parent/parent-committees-types';

export async function fetchParentCommitteesBrowse(
  organizationId: string,
): Promise<ParentCommitteeBrowseItem[]> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApi<{ committees: ParentCommitteeBrowseItem[] }>(
    `/api/parent-portal/committees/browse?${query}`,
  );
  return payload.committees ?? [];
}

export async function fetchParentCommitteesMine(
  organizationId: string,
): Promise<ParentCommitteeListItem[]> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApi<{ committees: ParentCommitteeListItem[] }>(
    `/api/parent-portal/committees/mine?${query}`,
  );
  return payload.committees ?? [];
}

export async function fetchParentCommitteeActivity(
  organizationId: string,
  committeeId: string,
  options?: { limit?: number },
): Promise<import('@/lib/parent/parent-committees-types').CommitteeActivityItem[]> {
  const query = new URLSearchParams({
    organizationId,
    limit: String(options?.limit ?? 30),
  });
  const payload = await fetchParentApi<{ items?: import('@/lib/parent/parent-committees-types').CommitteeActivityItem[] }>(
    `/api/parent-portal/committees/${committeeId}/activity?${query}`,
  );
  return payload.items ?? [];
}

export async function fetchParentCommitteeWorkspace(
  organizationId: string,
  committeeId: string,
): Promise<CommitteeWorkspaceLoad> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApi<{
    committee: Committee;
    viewerMemberId?: string | null;
  }>(`/api/parent-portal/committees/${committeeId}?${query}`);
  if (!payload.committee) {
    throw new Error('Committee not found.');
  }
  return {
    committee: payload.committee,
    viewerMemberId: payload.viewerMemberId ?? null,
  };
}

export async function markParentCommitteeSectionRead(
  organizationId: string,
  committeeId: string,
  section: CommitteeWorkspaceSection,
): Promise<void> {
  await fetchParentApi(`/api/parent-portal/committees/${committeeId}/mark-read`, {
    method: 'POST',
    body: { organizationId, section },
  });
}

export async function fetchParentCommitteeUnreadSummary(
  organizationId: string,
): Promise<import('@/lib/committees/committee-unread-types').CommitteeUnreadSummary> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApi<
    import('@/lib/committees/committee-unread-types').CommitteeUnreadSummary
  >(`/api/parent-portal/committees/unread-summary?${query}`);
  return payload ?? { totalUnread: 0, byCommittee: [] };
}

export type SubmitCommitteeJoinRequestInput = {
  organizationId: string;
  committeeId: string;
  schoolSlug: string;
  schoolName: string;
  committeeName: string;
  preferredDutyRoleId?: string | null;
  grade?: string | null;
  note?: string | null;
};

export async function submitCommitteeJoinRequest(
  input: SubmitCommitteeJoinRequestInput,
): Promise<void> {
  await fetchParentApi('/api/parent-portal/committees/join-requests', {
    method: 'POST',
    body: input,
  });
}

export async function withdrawCommitteeJoinRequest(
  requestId: string,
  organizationId: string,
  committeeName: string,
  guardianName: string,
): Promise<void> {
  const query = new URLSearchParams({
    organizationId,
    committeeName,
    guardianName,
  }).toString();
  await fetchParentApi(`/api/parent-portal/committees/join-requests/${requestId}?${query}`, {
    method: 'DELETE',
  });
}

export type {
  ClassroomSignup,
  ClassroomSignupResponse,
  ParentClassroomSignupDetail,
  ParentClassroomSignupsPageBundle,
  ParentSignupAttentionItem,
} from '@/lib/parent/parent-classroom-signups-types';

export async function fetchParentClassroomSignups(
  organizationId: string,
): Promise<ParentClassroomSignupsPageBundle> {
  const query = new URLSearchParams({ organizationId }).toString();
  return fetchParentApi<ParentClassroomSignupsPageBundle>(
    `/api/parent-portal/classroom-signups?${query}`,
  );
}

export async function fetchParentClassroomSignupDetail(
  organizationId: string,
  signupId: string,
): Promise<ParentClassroomSignupDetail> {
  const query = new URLSearchParams({ organizationId }).toString();
  return fetchParentApi<ParentClassroomSignupDetail>(
    `/api/parent-portal/classroom-signups/${encodeURIComponent(signupId)}?${query}`,
  );
}

export type SubmitParentClassroomSignupInput = {
  organizationId: string;
  studentId: string;
  selectedSlotIds?: string[];
  selectedRoleIds?: string[];
  note?: string | null;
};

export async function submitParentClassroomSignupResponse(
  signupId: string,
  input: SubmitParentClassroomSignupInput,
): Promise<ClassroomSignupResponse> {
  const payload = await fetchParentApi<{ response: ClassroomSignupResponse }>(
    `/api/parent-portal/classroom-signups/${encodeURIComponent(signupId)}`,
    {
      method: 'POST',
      body: input,
    },
  );
  if (!payload.response) {
    throw new Error('Failed to submit response.');
  }
  return payload.response;
}

export async function withdrawParentClassroomSignupResponse(
  organizationId: string,
  signupId: string,
  studentId: string,
): Promise<ClassroomSignupResponse> {
  const query = new URLSearchParams({ organizationId, studentId }).toString();
  const payload = await fetchParentApi<{ response: ClassroomSignupResponse }>(
    `/api/parent-portal/classroom-signups/${encodeURIComponent(signupId)}?${query}`,
    { method: 'DELETE' },
  );
  if (!payload.response) {
    throw new Error('Failed to withdraw response.');
  }
  return payload.response;
}

export type {
  ParentFormDetail,
  ParentFormDownloadPayload,
  ParentFormFilterStatus,
  ParentFormListItem,
  ParentFormsDocumentsPageBundle,
  SubmitParentFormInput,
} from '@/lib/parent/parent-forms-documents-types';

export async function fetchParentFormsDocuments(
  organizationId: string,
): Promise<ParentFormsDocumentsPageBundle> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApi<ParentFormsDocumentsPageBundle>(
    `/api/parent-portal/forms-documents?${query}`,
  );
  return { items: payload.items ?? [] };
}

export async function fetchParentFormDetail(
  organizationId: string,
  formId: string,
): Promise<ParentFormDetail> {
  const query = new URLSearchParams({ organizationId }).toString();
  return fetchParentApi<ParentFormDetail>(
    `/api/parent-portal/forms-documents/${encodeURIComponent(formId)}?${query}`,
  );
}

export async function submitParentFormResponse(
  organizationId: string,
  formId: string,
  input: SubmitParentFormInput,
): Promise<ParentFormDetail> {
  return fetchParentApi<ParentFormDetail>(
    `/api/parent-portal/forms-documents/${encodeURIComponent(formId)}`,
    {
      method: 'PATCH',
      body: { organizationId, ...input },
    },
  );
}

export async function fetchParentFormDownloadUrl(
  organizationId: string,
  formId: string,
): Promise<ParentFormDownloadPayload> {
  const query = new URLSearchParams({ organizationId }).toString();
  return fetchParentApi<ParentFormDownloadPayload>(
    `/api/parent-portal/forms-documents/${encodeURIComponent(formId)}/download?${query}`,
  );
}

export async function fetchParentNewslettersList(
  organizationId: string,
): Promise<ParentNewslettersListBundle> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApi<ParentNewslettersListBundle>(
    `/api/parent-portal/newsletters?${query}`,
  );
  return { editions: payload.editions ?? [] };
}

export async function fetchParentNewsletterDetail(
  organizationId: string,
  editionId: string,
): Promise<ParentNewsletterDetailBundle> {
  const query = new URLSearchParams({ organizationId }).toString();
  return fetchParentApi<ParentNewsletterDetailBundle>(
    `/api/parent-portal/newsletters/${encodeURIComponent(editionId)}?${query}`,
  );
}

export function buildParentNewsletterDocumentApiPath(
  organizationId: string,
  editionId: string,
): string {
  const query = new URLSearchParams({ organizationId }).toString();
  return `/api/parent-portal/newsletters/${encodeURIComponent(editionId)}/document?${query}`;
}

export function buildParentNewsletterDocumentUrl(
  organizationId: string,
  editionId: string,
): string {
  return `${siteUrl}${buildParentNewsletterDocumentApiPath(organizationId, editionId)}`;
}

export async function getParentNewsletterDocumentWebViewSource(
  organizationId: string,
  editionId: string,
  options: { forceRefresh?: boolean } = {},
): Promise<{ uri: string; headers: Record<string, string> }> {
  const apiPath = buildParentNewsletterDocumentApiPath(organizationId, editionId);
  const previewPath = resolveParentPreviewPath(apiPath);
  const requestPath = previewPath ?? apiPath;
  // The WebView sends these headers once and can't retry on 401, so callers
  // force a refresh after a 401 or on Try again.
  const headers = options.forceRefresh
    ? await refreshApiAuthHeaders()
    : await getApiAuthHeaders();
  if (previewPath) {
    const { MOBILE_PREVIEW_HEADER } = await import('@/lib/platform-admin/preview-session-store');
    headers[MOBILE_PREVIEW_HEADER] = '1';
  }
  return {
    uri: `${siteUrl}${requestPath}`,
    headers,
  };
}

export async function fetchParentSignupAttentionItems(
  organizationId: string,
): Promise<ParentSignupAttentionItem[]> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApiSoft<{ items: ParentSignupAttentionItem[] }>(
    `/api/parent-portal/signups/attention?${query}`,
  );
  return payload.items ?? [];
}

export type ParentAttendanceEligibleChild = {
  applicationId: string;
  studentId: string;
  studentName: string;
  profilePhotoUrl: string | null;
  grade: string | null;
};

export type ParentAttendanceEligibleChildrenResponse = {
  eligibleChildren: ParentAttendanceEligibleChild[];
};

export async function fetchParentAttendanceEligibleChildren(
  organizationId: string,
): Promise<ParentAttendanceEligibleChildrenResponse> {
  const query = new URLSearchParams({ organizationId }).toString();
  return fetchParentApi<ParentAttendanceEligibleChildrenResponse>(
    `/api/parent-portal/attendance/eligible-children?${query}`,
  );
}

export async function fetchParentStudentAttendanceHistory(
  organizationId: string,
  studentId: string,
  options?: { limit?: number; offset?: number },
): Promise<AttendanceHistoryResponse> {
  const params = new URLSearchParams({ organizationId });
  if (options?.limit != null) params.set('limit', String(options.limit));
  if (options?.offset != null) params.set('offset', String(options.offset));

  return fetchParentApi<AttendanceHistoryResponse>(
    `/api/parent-portal/students/${encodeURIComponent(studentId)}/attendance/history?${params}`,
  );
}

export async function fetchParentFridayBranchSchedule(
  organizationId: string,
): Promise<ParentFridayBranchPageBundle> {
  const query = new URLSearchParams({ organizationId }).toString();
  return fetchParentApi<ParentFridayBranchPageBundle>(
    `/api/parent-portal/friday-branch/schedule?${query}`,
  );
}

export async function fetchParentFridayBranchClassDetail(
  organizationId: string,
  classId: string,
): Promise<ParentFridayBranchClassDetailBundle> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchParentApi<{ detail: ParentFridayBranchClassDetailBundle }>(
    `/api/parent-portal/friday-branch/classes/${encodeURIComponent(classId)}?${query}`,
  );
  if (!payload.detail) {
    throw new Error('Failed to load class.');
  }
  return payload.detail;
}

export async function enrollParentFridayBranchClass(
  organizationId: string,
  classId: string,
  studentId: string,
): Promise<ParentFridayBranchClassDetailBundle> {
  const payload = await fetchParentApi<{ detail?: ParentFridayBranchClassDetailBundle }>(
    `/api/parent-portal/friday-branch/classes/${encodeURIComponent(classId)}`,
    {
      method: 'POST',
      body: { organizationId, studentId },
    },
  );
  if (!payload.detail) {
    throw new Error('Failed to sign up for class.');
  }
  return payload.detail;
}

export async function withdrawParentFridayBranchClass(
  organizationId: string,
  classId: string,
  studentId: string,
): Promise<ParentFridayBranchClassDetailBundle> {
  const payload = await fetchParentApi<{ detail?: ParentFridayBranchClassDetailBundle }>(
    `/api/parent-portal/friday-branch/classes/${encodeURIComponent(classId)}`,
    {
      method: 'DELETE',
      body: { organizationId, studentId },
    },
  );
  if (!payload.detail) {
    throw new Error('Failed to withdraw from class.');
  }
  return payload.detail;
}

async function arrayBufferToBase64(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export type ParentCoopCurriculumRecord = {
  id: string;
  displayName: string | null;
  fileName: string;
  sortOrder: number;
};

export type ParentCoopCurriculumDiscussionMessage = {
  id: string;
  body: string;
  senderGuardianId: string;
  senderDisplayName: string;
  curriculumId: string | null;
  createdAt: string;
};

export type ParentCoopCurriculumPageData = {
  curricula: ParentCoopCurriculumRecord[];
  discussionMessages: ParentCoopCurriculumDiscussionMessage[];
  currentGuardianId: string | null;
};

export type ParentCoopSupplyListItem = {
  id: string;
  name: string;
  quantityLabel: string;
  whereToBuy: string;
  itemType: string;
  usageTiming: string;
  months: string[];
  colorId: string | null;
  assignedFamilyIds: string[];
};

export type ParentCoopSupplyListPageData = {
  items: ParentCoopSupplyListItem[];
  colorLegend: Array<{ id: string; hex: string; label: string }>;
  currentFamilyId: string;
  currentFamilyLabel: string;
  familyNameMap: Record<string, string>;
};

export type ParentCoopTeachingScheduleWeek = {
  id: string;
  startDate: string;
  endDate: string;
  instructorFamilyIds: string[];
  assistantFamilyIds: string[];
  weekName: string;
  seasonalTheme: string;
  characterLesson: string;
  celebrationEvent: string | null;
};

export type ParentCoopTeachingSchedulePageData = {
  weeks: ParentCoopTeachingScheduleWeek[];
  currentFamilyId: string;
  currentFamilyLabel: string;
  familyNameMap: Record<string, string>;
};

export type ParentCoopCurriculumPdfUrl = {
  url: string;
  fileName: string;
  fileSizeBytes: number | null;
  expiresInSeconds: number;
};

/** Short-lived signed URL for a curriculum PDF (range-request friendly; no full download). */
export async function fetchParentCoopCurriculumPdfUrl(
  organizationId: string,
  programId: string,
  curriculumId: string,
): Promise<ParentCoopCurriculumPdfUrl> {
  const payload = await fetchParentApi<ParentCoopCurriculumPdfUrl>(
    buildParentCoopCurriculumPdfUrlApiPath(organizationId, programId, curriculumId),
  );
  if (!payload?.url) {
    throw new Error('Failed to load curriculum PDF.');
  }
  return payload;
}

export async function fetchParentCoopCurriculumPageData(
  organizationId: string,
  programId: string,
): Promise<ParentCoopCurriculumPageData> {
  const query = new URLSearchParams({ organizationId, programId }).toString();
  return fetchParentApi<ParentCoopCurriculumPageData>(
    `/api/parent-portal/coop/curriculum?${query}`,
  );
}

export async function fetchParentCoopSupplyListPageData(
  organizationId: string,
  programId: string,
): Promise<ParentCoopSupplyListPageData> {
  const query = new URLSearchParams({ organizationId, programId }).toString();
  return fetchParentApi<ParentCoopSupplyListPageData>(
    `/api/parent-portal/coop/supply-list?${query}`,
  );
}

export async function fetchParentCoopTeachingSchedulePageData(
  organizationId: string,
  programId: string,
): Promise<ParentCoopTeachingSchedulePageData> {
  const query = new URLSearchParams({ organizationId, programId }).toString();
  return fetchParentApi<ParentCoopTeachingSchedulePageData>(
    `/api/parent-portal/coop/teaching-schedule?${query}`,
  );
}

export async function claimParentCoopSupplyItem(input: {
  organizationId: string;
  programId: string;
  itemId: string;
}): Promise<{ item: ParentCoopSupplyListItem }> {
  return fetchParentApi<{ item: ParentCoopSupplyListItem }>(
    '/api/parent-portal/supply-list/claim',
    { method: 'POST', body: input },
  );
}

export async function unclaimParentCoopSupplyItem(input: {
  organizationId: string;
  programId: string;
  itemId: string;
}): Promise<{ item: ParentCoopSupplyListItem }> {
  return fetchParentApi<{ item: ParentCoopSupplyListItem }>(
    '/api/parent-portal/supply-list/unclaim',
    { method: 'POST', body: input },
  );
}

export async function signupParentCoopTeachingSchedule(input: {
  organizationId: string;
  programId: string;
  weekId: string;
  role: 'instructor' | 'assistant';
}): Promise<{ week: ParentCoopTeachingScheduleWeek }> {
  return fetchParentApi<{ week: ParentCoopTeachingScheduleWeek }>(
    '/api/parent-portal/teaching-schedule/signup',
    { method: 'POST', body: input },
  );
}

export async function withdrawParentCoopTeachingSchedule(input: {
  organizationId: string;
  programId: string;
  weekId: string;
  role: 'instructor' | 'assistant';
}): Promise<{ week: ParentCoopTeachingScheduleWeek }> {
  return fetchParentApi<{ week: ParentCoopTeachingScheduleWeek }>(
    '/api/parent-portal/teaching-schedule/withdraw',
    { method: 'POST', body: input },
  );
}

export async function fetchParentCoopCurriculumDiscussion(
  organizationId: string,
  programId: string,
  curriculumId?: string | null,
): Promise<{ messages: ParentCoopCurriculumDiscussionMessage[] }> {
  const params = new URLSearchParams({ organizationId, programId });
  if (curriculumId) {
    params.set('curriculumId', curriculumId);
  } else {
    params.set('curriculumId', 'general');
  }
  return fetchParentApi<{ messages: ParentCoopCurriculumDiscussionMessage[] }>(
    `/api/parent-portal/curriculum-discussion?${params.toString()}`,
  );
}

export async function postParentCoopCurriculumDiscussionMessage(input: {
  organizationId: string;
  programId: string;
  body: string;
  curriculumId?: string | null;
}): Promise<{ message: ParentCoopCurriculumDiscussionMessage }> {
  return fetchParentApi<{ message: ParentCoopCurriculumDiscussionMessage }>(
    '/api/parent-portal/curriculum-discussion',
    { method: 'POST', body: input },
  );
}

async function fetchParentCoopCurriculumPdfBytes(
  organizationId: string,
  programId: string,
  curriculumId: string,
): Promise<ArrayBuffer> {
  const query = new URLSearchParams({
    organizationId,
    programId,
    curriculumId,
  }).toString();
  const apiPath = `/api/parent-portal/curriculum/pdf?${query}`;
  const previewPath = resolveParentPreviewPath(apiPath);
  const headers = await getApiAuthHeaders();
  if (previewPath) {
    const { MOBILE_PREVIEW_HEADER } = await import('@/lib/platform-admin/preview-session-store');
    headers[MOBILE_PREVIEW_HEADER] = '1';
  }
  const response = await fetch(`${siteUrl}${previewPath ?? apiPath}`, {
    headers,
  });
  await assertApiAuthenticated(response);
  if (!response.ok) {
    throw new Error('Failed to load curriculum PDF.');
  }
  return response.arrayBuffer();
}

export async function fetchParentCoopCurriculumPdfDataUri(
  organizationId: string,
  programId: string,
  curriculumId: string,
): Promise<string> {
  const buffer = await fetchParentCoopCurriculumPdfBytes(
    organizationId,
    programId,
    curriculumId,
  );
  const base64 = await arrayBufferToBase64(buffer);
  return `data:application/pdf;base64,${base64}`;
}

export async function fetchParentFridayBranchFlyerDataUri(
  organizationId: string,
  classId: string,
): Promise<string> {
  const query = new URLSearchParams({ organizationId, classId }).toString();
  const response = await fetch(`${siteUrl}/api/parent-portal/friday-branch/flyer?${query}`, {
    headers: await getApiAuthHeaders(),
  });

  await assertApiAuthenticated(response);
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ParentApiErrorPayload;
    throwParentApiError(
      {
        error:
          typeof payload.error === 'string' ? payload.error : 'Failed to load flyer.',
        code: payload.code,
      },
      response.status,
    );
  }

  const buffer = await response.arrayBuffer();
  const base64 = await arrayBufferToBase64(buffer);
  return `data:application/pdf;base64,${base64}`;
}
