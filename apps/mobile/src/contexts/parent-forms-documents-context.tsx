import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import type {
  ParentFormDetail,
  ParentFormListItem,
  ParentFormsDocumentsPageBundle,
} from '@/lib/parent/parent-forms-documents-types';
import { classifyParentFormListStatus } from '@/lib/parent/parent-forms-documents-utils';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import { fetchParentFormsDocuments } from '@/lib/parent/parent-portal-api';
import { usePortalResource } from '@/lib/use-portal-resource';

type ParentFormsDocumentsContextValue = {
  items: ParentFormListItem[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  ensureLoaded: () => void;
  refresh: () => Promise<void>;
  applySubmittedForm: (detail: ParentFormDetail) => void;
};

const ParentFormsDocumentsContext = createContext<ParentFormsDocumentsContextValue | null>(null);

const formsCache = createParentPortalCache<ParentFormsDocumentsPageBundle>(
  'parent_forms_documents:v1:',
);

const EMPTY_ITEMS: ParentFormListItem[] = [];

function cacheKey(organizationId: string, slug: string): string {
  return `${organizationId}:${slug}`;
}

type ParentFormsDocumentsProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  authReady?: boolean;
};

/** Forms load the first time a forms screen calls `ensureLoaded()`. */
export function ParentFormsDocumentsProvider({
  children,
  organizationId,
  slug,
  authReady = true,
}: ParentFormsDocumentsProviderProps) {
  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );

  const resource = usePortalResource({
    cache: formsCache,
    key: cacheKey(organizationId, slug),
    fetcher: () => fetchParentFormsDocuments(organizationId),
    ready: authReady,
    eager: false,
    onError: (loadError) => {
      reportError('parent_forms_documents_load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load forms.';
    },
  });

  const { refresh: refreshResource, mutate } = resource;
  const refresh = useCallback(async () => {
    await refreshResource();
  }, [refreshResource]);

  const applySubmittedForm = useCallback(
    (detail: ParentFormDetail) => {
      const listStatus = classifyParentFormListStatus(detail.response.status);
      const nextItem = { form: detail.form, response: detail.response, listStatus };
      mutate((current) => {
        const items = current.items ?? [];
        const exists = items.some((item) => item.form.id === detail.form.id);
        return {
          ...current,
          items: exists
            ? items.map((item) => (item.form.id === detail.form.id ? nextItem : item))
            : [...items, nextItem],
        };
      });
    },
    [mutate],
  );

  const value = useMemo(
    (): ParentFormsDocumentsContextValue => ({
      items: resource.data?.items ?? EMPTY_ITEMS,
      isLoading: resource.isLoading,
      isRefreshing: resource.isRefreshing,
      error: resource.error,
      hasLoaded: resource.hasLoaded,
      ensureLoaded: resource.ensureLoaded,
      refresh,
      applySubmittedForm,
    }),
    [
      applySubmittedForm,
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
    <ParentFormsDocumentsContext.Provider value={value}>
      {children}
    </ParentFormsDocumentsContext.Provider>
  );
}

export function useParentFormsDocuments(): ParentFormsDocumentsContextValue {
  const context = useContext(ParentFormsDocumentsContext);
  if (!context) {
    throw new Error('useParentFormsDocuments must be used within ParentFormsDocumentsProvider');
  }
  return context;
}
