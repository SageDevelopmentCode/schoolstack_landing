import { throwMobileApiFormDataError } from '@/lib/api-form-data-error';
import {
  assertApiAuthenticated,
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
  resolveTeacherPreviewPath,
} from '@/lib/platform-admin/mobile-preview-api';
import type { OrganizationBranding } from '@/lib/organization-settings/types';
import type { ParentNewslettersListBundle } from '@/lib/parent/parent-newsletters-types';
import type { AdminEnrolledStudentSummary } from '@/lib/school-admin/enrolled-students';
import type { BulletinPost } from '@/lib/school-bulletin/types';
import type { OrganizationEvent } from '@/lib/school-events/types';
import type {
  HealthAllergyItem,
  HealthItemType,
  HealthMedicationItem,
  HealthUpdateItem,
  StudentHealthProfile,
} from '@/lib/student-health/types';
import { emptyStudentHealthProfile } from '@/lib/student-health/types';
import type {
  Committee,
  CommitteeWorkspaceLoad,
  ParentCommitteeBrowseItem,
  ParentCommitteeListItem,
} from '@/lib/parent/parent-committees-types';

const siteUrl = process.env.EXPO_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? 'https://trymudkitchen.com';

type FetchTeacherApiOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
};

type TeacherApiErrorPayload = {
  error?: string;
  code?: string;
};

export class TeacherPortalApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'TeacherPortalApiError';
    this.status = status;
    this.code = code;
  }
}

function throwTeacherApiError(
  payload: TeacherApiErrorPayload,
  status: number,
): never {
  throw new TeacherPortalApiError(
    typeof payload.error === 'string' ? payload.error : 'Request failed.',
    status,
    typeof payload.code === 'string' ? payload.code : undefined,
  );
}

export async function fetchTeacherApi<T>(
  path: string,
  options: FetchTeacherApiOptions = {},
): Promise<T> {
  assertPreviewWriteAllowed(options.method);
  const previewPath = resolveTeacherPreviewPath(path);
  if (previewPath) {
    return fetchMobilePreviewApi<T>(previewPath, options);
  }
  if (isPreviewSessionActive()) {
    throw new Error('Preview mode could not load this screen.');
  }

  const response = await fetch(`${siteUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: await getApiAuthHeaders(options.body !== undefined),
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await response.json().catch(() => ({}))) as T & TeacherApiErrorPayload;
  await assertApiAuthenticated(response);
  if (!response.ok) {
    throwTeacherApiError(payload, response.status);
  }

  return payload;
}

export async function fetchTeacherApiFormData<T>(
  path: string,
  formData: FormData,
  method: 'POST' | 'PATCH' = 'POST',
): Promise<T> {
  assertPreviewWriteAllowed(method);
  if (resolveTeacherPreviewPath(path)) {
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
  let payload = {} as T & TeacherApiErrorPayload;
  if (rawText.trim()) {
    try {
      payload = JSON.parse(rawText) as T & TeacherApiErrorPayload;
    } catch {
      payload = {} as T & TeacherApiErrorPayload;
    }
  }

  await assertApiAuthenticated(response);
  if (!response.ok) {
    throwMobileApiFormDataError(response.status, payload, rawText);
  }

  return payload;
}

export async function submitTeacherSupportRequest(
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

  await fetchTeacherApiFormData('/api/teacher-portal/support-requests', formData);
}

export type StaffUserProfile = {
  email: string;
  displayName: string;
  profilePhotoUrl: string | null;
};

export type StaffPortalRole = 'teacher' | 'staff';

export type TeacherDashboardFocusIcon = 'message' | 'calendar' | 'attendance' | 'students' | 'signups';

export type TeacherDashboardFocusItem = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: TeacherDashboardFocusIcon;
};

export type StaffClassroomOption = {
  id: string;
  name: string;
  studentCount: number;
  role?: string;
};

export type TeacherDocGuideStep = {
  title: string;
  description: string;
  action?: {
    label: string;
    href: string;
  };
};

export type TeacherDocGuide = {
  id: string;
  title: string;
  category: string;
  summary: string;
  keywords: string[];
  steps: TeacherDocGuideStep[];
};

export type TeacherDashboardSummary = {
  focusItems: TeacherDashboardFocusItem[];
  assignedStudents: AdminEnrolledStudentSummary[];
  upcomingEvents: OrganizationEvent[];
  messagesUnreadCount: number;
  bulletinEnabled: boolean;
  bulletinPosts: BulletinPost[];
  /** Whether this staff member can send community posts for review. */
  bulletinSubmissions?: { enabled: boolean };
  staffClassrooms: StaffClassroomOption[];
  staffMemberId: string | null;
};

export type OrganizationFeatures = {
  teacher?: Record<string, boolean>;
  admin?: Record<string, boolean>;
  feature_nav?: {
    teacher?: Record<string, boolean>;
  };
};

export type TeacherHomeData = {
  branding: OrganizationBranding;
  schoolSlug: string;
  schoolName: string;
  organizationId: string;
  features: OrganizationFeatures;
  userProfile: StaffUserProfile;
  roleTitle: string | null;
  portalRole: StaffPortalRole | null;
  summary: TeacherDashboardSummary;
  documentationGuides?: TeacherDocGuide[];
};

export function normalizeTeacherHomeData(data: TeacherHomeData): TeacherHomeData {
  return {
    ...data,
    documentationGuides: data.documentationGuides ?? [],
  };
}

export async function fetchTeacherHomeData(
  organizationId: string,
  slug: string,
): Promise<TeacherHomeData> {
  const query = new URLSearchParams({ organizationId, slug }).toString();
  const payload = await fetchTeacherApi<TeacherHomeData>(`/api/teacher-portal/home?${query}`);
  return normalizeTeacherHomeData(payload);
}

export type TeacherCalendarData = {
  events: OrganizationEvent[];
  timezone: string;
  canManageEvents: boolean;
};

export async function fetchTeacherCalendarData(
  organizationId: string,
  slug: string,
): Promise<TeacherCalendarData> {
  const query = new URLSearchParams({ organizationId, slug }).toString();
  return fetchTeacherApi<TeacherCalendarData>(`/api/teacher-portal/calendar?${query}`);
}

export async function fetchTeacherStudentHealthProfile(
  organizationId: string,
  studentId: string,
): Promise<StudentHealthProfile> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchTeacherApi<{ profile?: StudentHealthProfile }>(
    `/api/teacher-portal/students/${encodeURIComponent(studentId)}/health?${query}`,
  );
  return payload.profile ?? emptyStudentHealthProfile();
}

type TeacherHealthItem = HealthAllergyItem | HealthMedicationItem | HealthUpdateItem;

export async function createTeacherStudentHealthItem(
  organizationId: string,
  studentId: string,
  itemType: HealthItemType,
  values: Record<string, unknown>,
): Promise<TeacherHealthItem> {
  const payload = await fetchTeacherApi<{ item: TeacherHealthItem }>(
    `/api/teacher-portal/students/${encodeURIComponent(studentId)}/health`,
    {
      method: 'POST',
      body: { organizationId, itemType, values },
    },
  );
  if (!payload.item) {
    throw new Error('Failed to save health item.');
  }
  return payload.item;
}

export async function updateTeacherStudentHealthItem(
  organizationId: string,
  studentId: string,
  itemId: string,
  itemType: HealthItemType,
  values: Record<string, unknown>,
): Promise<TeacherHealthItem> {
  const payload = await fetchTeacherApi<{ item: TeacherHealthItem }>(
    `/api/teacher-portal/students/${encodeURIComponent(studentId)}/health/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      body: { organizationId, itemType, values },
    },
  );
  if (!payload.item) {
    throw new Error('Failed to update health item.');
  }
  return payload.item;
}

export async function deleteTeacherStudentHealthItem(
  organizationId: string,
  studentId: string,
  itemId: string,
): Promise<void> {
  const query = new URLSearchParams({ organizationId }).toString();
  await fetchTeacherApi(
    `/api/teacher-portal/students/${encodeURIComponent(studentId)}/health/${encodeURIComponent(itemId)}?${query}`,
    { method: 'DELETE' },
  );
}

export async function fetchTeacherCommitteesBrowse(
  organizationId: string,
): Promise<ParentCommitteeBrowseItem[]> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchTeacherApi<{ committees: ParentCommitteeBrowseItem[] }>(
    `/api/teacher-portal/committees/browse?${query}`,
  );
  return payload.committees ?? [];
}

export async function fetchTeacherCommitteesMine(
  organizationId: string,
): Promise<ParentCommitteeListItem[]> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchTeacherApi<{ committees: ParentCommitteeListItem[] }>(
    `/api/teacher-portal/committees/mine?${query}`,
  );
  return payload.committees ?? [];
}

export async function fetchTeacherCommitteeWorkspace(
  organizationId: string,
  committeeId: string,
): Promise<CommitteeWorkspaceLoad> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchTeacherApi<{
    committee: Committee;
    viewerMemberId?: string | null;
  }>(`/api/teacher-portal/committees/${committeeId}?${query}`);
  if (!payload.committee) {
    throw new Error('Committee not found.');
  }
  return {
    committee: payload.committee,
    viewerMemberId: payload.viewerMemberId ?? null,
  };
}

export async function fetchTeacherCommitteeActivity(
  organizationId: string,
  committeeId: string,
  options?: { limit?: number },
): Promise<import('@/lib/parent/parent-committees-types').CommitteeActivityItem[]> {
  const query = new URLSearchParams({
    organizationId,
    limit: String(options?.limit ?? 30),
  });
  const payload = await fetchTeacherApi<{
    items?: import('@/lib/parent/parent-committees-types').CommitteeActivityItem[];
  }>(`/api/teacher-portal/committees/${committeeId}/activity?${query}`);
  return payload.items ?? [];
}

export async function fetchTeacherCommitteeUnreadSummary(
  organizationId: string,
): Promise<import('@/lib/committees/committee-unread-types').CommitteeUnreadSummary> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchTeacherApi<
    import('@/lib/committees/committee-unread-types').CommitteeUnreadSummary
  >(`/api/teacher-portal/committees/unread-summary?${query}`);
  return payload ?? { totalUnread: 0, byCommittee: [] };
}

export async function markTeacherCommitteeSectionRead(
  organizationId: string,
  committeeId: string,
  section: import('@/lib/parent/parent-committees-types').CommitteeWorkspaceSection,
): Promise<void> {
  await fetchTeacherApi(`/api/teacher-portal/committees/${committeeId}/mark-read`, {
    method: 'POST',
    body: { organizationId, section },
  });
}

export type SubmitTeacherCommitteeJoinRequestInput = {
  organizationId: string;
  committeeId: string;
  preferredDutyRoleId?: string | null;
  note?: string | null;
};

export async function submitTeacherCommitteeJoinRequest(
  input: SubmitTeacherCommitteeJoinRequestInput,
): Promise<void> {
  await fetchTeacherApi('/api/teacher-portal/committees/join-requests', {
    method: 'POST',
    body: {
      organizationId: input.organizationId,
      committeeId: input.committeeId,
      preferredDutyRoleId: input.preferredDutyRoleId ?? null,
      note: input.note ?? null,
    },
  });
}

export async function withdrawTeacherCommitteeJoinRequest(
  requestId: string,
  organizationId: string,
  committeeName: string,
  requesterName: string,
): Promise<void> {
  const query = new URLSearchParams({
    organizationId,
    committeeName,
    requesterName,
  }).toString();
  await fetchTeacherApi(`/api/teacher-portal/committees/join-requests/${requestId}?${query}`, {
    method: 'DELETE',
  });
}

export async function fetchTeacherMessagesUnreadCount(
  organizationId: string,
  schoolName: string,
): Promise<number> {
  const query = new URLSearchParams({ organizationId, schoolName }).toString();
  try {
    const payload = await fetchTeacherApi<{ unreadCount?: number }>(
      `/api/teacher-portal/messages/unread-count?${query}`,
    );
    return typeof payload.unreadCount === 'number' ? payload.unreadCount : 0;
  } catch (error) {
    if (error instanceof Error && error.message === 'You must be signed in to continue.') {
      throwUnauthorized();
    }
    throw error;
  }
}

/* ------------------------------------------------------------------ */
/* Newsletters (same published editions families read)                 */
/* ------------------------------------------------------------------ */

export async function fetchTeacherNewslettersList(
  organizationId: string,
): Promise<ParentNewslettersListBundle> {
  const query = new URLSearchParams({ organizationId }).toString();
  const payload = await fetchTeacherApi<ParentNewslettersListBundle>(
    `/api/teacher-portal/newsletters?${query}`,
  );
  return { editions: payload.editions ?? [] };
}

export function buildTeacherNewsletterDocumentApiPath(
  organizationId: string,
  editionId: string,
): string {
  const query = new URLSearchParams({ organizationId }).toString();
  return `/api/teacher-portal/newsletters/${encodeURIComponent(editionId)}/document?${query}`;
}

/** WebView source for the standalone Garden newsletter document (staff). */
export async function getTeacherNewsletterDocumentWebViewSource(
  organizationId: string,
  editionId: string,
  options: { forceRefresh?: boolean } = {},
): Promise<{ uri: string; headers: Record<string, string> }> {
  const apiPath = buildTeacherNewsletterDocumentApiPath(organizationId, editionId);
  const previewPath = resolveTeacherPreviewPath(apiPath);
  const requestPath = previewPath ?? apiPath;
  // The WebView sends these headers once and can't retry on 401, so callers
  // force a refresh after a 401 or on Try again.
  const headers = options.forceRefresh ? await refreshApiAuthHeaders() : await getApiAuthHeaders();
  if (previewPath) {
    const { MOBILE_PREVIEW_HEADER } = await import('@/lib/platform-admin/preview-session-store');
    headers[MOBILE_PREVIEW_HEADER] = '1';
  }
  return { uri: `${siteUrl}${requestPath}`, headers };
}

