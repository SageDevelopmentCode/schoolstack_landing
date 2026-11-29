import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import type {
  ClassroomSignupResponse,
  ParentClassroomSignupListItem,
  ParentClassroomSignupsPageBundle,
  ParentClassroomSignupStudentOption,
} from '@/lib/parent/parent-classroom-signups-types';
import { classifyParentClassroomSignupListItem } from '@/lib/parent/parent-classroom-signups-utils';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import { fetchParentClassroomSignups } from '@/lib/parent/parent-portal-api';
import { usePortalResource } from '@/lib/use-portal-resource';

type ParentClassroomSignupsContextValue = {
  items: ParentClassroomSignupListItem[];
  studentOptions: ParentClassroomSignupStudentOption[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  ensureLoaded: () => void;
  refresh: () => Promise<void>;
  applySubmittedResponse: (signupId: string, response: ClassroomSignupResponse) => void;
  applyWithdrawnResponse: (signupId: string) => void;
};

const ParentClassroomSignupsContext = createContext<ParentClassroomSignupsContextValue | null>(
  null,
);

const signupsCache = createParentPortalCache<ParentClassroomSignupsPageBundle>(
  'parent_classroom_signups:v2:',
);

const EMPTY_ITEMS: ParentClassroomSignupListItem[] = [];
const EMPTY_STUDENT_OPTIONS: ParentClassroomSignupStudentOption[] = [];

function cacheKey(organizationId: string, slug: string): string {
  return `${organizationId}:${slug}`;
}

async function fetchParentClassroomSignupsBundle(
  organizationId: string,
): Promise<ParentClassroomSignupsPageBundle> {
  const data = await fetchParentClassroomSignups(organizationId);
  return {
    items: data.items,
    studentOptions: data.studentOptions,
  };
}

/** Re-classifies one signup after the parent responds or withdraws (drops it if now hidden). */
function patchSignupItem(
  bundle: ParentClassroomSignupsPageBundle,
  signupId: string,
  response: ClassroomSignupResponse | null,
): ParentClassroomSignupsPageBundle {
  const existing = bundle.items.find((item) => item.signup.id === signupId);
  if (!existing) return bundle;
  const nextItem = classifyParentClassroomSignupListItem(existing.signup, response);
  return {
    ...bundle,
    items: nextItem
      ? bundle.items.map((item) => (item.signup.id === signupId ? nextItem : item))
      : bundle.items.filter((item) => item.signup.id !== signupId),
  };
}

type ParentClassroomSignupsProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  authReady?: boolean;
};

/**
 * Classroom signups load the first time a signups screen calls `ensureLoaded()` (not when the
 * portal opens), so schools without signups never request them.
 */
export function ParentClassroomSignupsProvider({
  children,
  organizationId,
  slug,
  authReady = true,
}: ParentClassroomSignupsProviderProps) {
  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );

  const resource = usePortalResource({
    cache: signupsCache,
    key: cacheKey(organizationId, slug),
    fetcher: () => fetchParentClassroomSignupsBundle(organizationId),
    ready: authReady,
    eager: false,
    onError: (loadError) => {
      reportError('classroom_signups.load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load classroom signups.';
    },
  });

  const { refresh: refreshResource, mutate } = resource;
  const refresh = useCallback(async () => {
    await refreshResource();
  }, [refreshResource]);

  const applySubmittedResponse = useCallback(
    (signupId: string, response: ClassroomSignupResponse) => {
      mutate((current) => patchSignupItem(current, signupId, response));
    },
    [mutate],
  );

  const applyWithdrawnResponse = useCallback(
    (signupId: string) => {
      mutate((current) => patchSignupItem(current, signupId, null));
    },
    [mutate],
  );

  const value = useMemo(
    () => ({
      items: resource.data?.items ?? EMPTY_ITEMS,
      studentOptions: resource.data?.studentOptions ?? EMPTY_STUDENT_OPTIONS,
      isLoading: resource.isLoading,
      isRefreshing: resource.isRefreshing,
      error: resource.error,
      hasLoaded: resource.hasLoaded,
      ensureLoaded: resource.ensureLoaded,
      refresh,
      applySubmittedResponse,
      applyWithdrawnResponse,
    }),
    [
      applySubmittedResponse,
      applyWithdrawnResponse,
      refresh,
      resource.data,
      resource.ensureLoaded,
      resource.error,
      resource.hasLoaded,
      resource.isLoading,
      resource.isRefreshing,
    ],
  );

  return (
    <ParentClassroomSignupsContext.Provider value={value}>
      {children}
    </ParentClassroomSignupsContext.Provider>
  );
}

export function useParentClassroomSignups(): ParentClassroomSignupsContextValue {
  const context = useContext(ParentClassroomSignupsContext);
  if (!context) {
    throw new Error('useParentClassroomSignups must be used within ParentClassroomSignupsProvider');
  }
  return context;
}
