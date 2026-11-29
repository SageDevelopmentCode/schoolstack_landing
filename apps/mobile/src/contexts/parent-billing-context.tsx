import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import { useIsParentTabFeature } from '@/contexts/parent-portal-context';
import {
  fetchParentBillingData,
  type ParentBillingData,
} from '@/lib/parent/parent-portal-api';
import type { ParentFormDetail } from '@/lib/parent/parent-forms-documents-types';
import { classifyParentFormListStatus } from '@/lib/parent/parent-forms-documents-utils';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import {
  parentBillingCacheKey,
  type ParentBillingCacheScope,
} from '@/lib/parent/parent-billing-cache-key';
import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import { usePortalResource } from '@/lib/use-portal-resource';

type ParentBillingContextValue = {
  data: ParentBillingData | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  ensureLoaded: () => void;
  refresh: () => Promise<ParentBillingData | null>;
  applySignedAgreement: (detail: ParentFormDetail) => void;
};

function patchParentBillingAfterAgreementSigned(
  data: ParentBillingData,
  detail: ParentFormDetail,
): ParentBillingData {
  const listStatus = classifyParentFormListStatus(detail.response.status);
  const tuitionAgreements = (data.tuitionAgreements ?? []).map((item) =>
    item.form.id === detail.form.id
      ? { form: detail.form, response: detail.response, listStatus }
      : item,
  );

  return {
    ...data,
    tuitionAgreements,
  };
}

const ParentBillingContext = createContext<ParentBillingContextValue | null>(null);

const billingCache = createParentPortalCache<ParentBillingData>('parent_billing:');

export function prefetchParentBilling(
  organizationId: string,
  slug: string,
  cacheScope?: ParentBillingCacheScope,
): Promise<void> {
  const key = parentBillingCacheKey(organizationId, slug, cacheScope);
  return billingCache.prefetch(key, () => fetchParentBillingData(organizationId, slug));
}

type ParentBillingProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  authReady?: boolean;
  billingCacheScope?: ParentBillingCacheScope;
};

export function ParentBillingProvider({
  children,
  organizationId,
  slug,
  authReady = true,
  billingCacheScope,
}: ParentBillingProviderProps) {
  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );
  const isTab = useIsParentTabFeature('billing');

  const resource = usePortalResource({
    cache: billingCache,
    key: parentBillingCacheKey(organizationId, slug, billingCacheScope),
    fetcher: () => fetchParentBillingData(organizationId, slug),
    ready: authReady,
    // Schools without Billing never request it; it still loads if its screen opens.
    eager: isTab,
    onError: (loadError) => {
      reportError('parent_billing_load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load billing.';
    },
  });

  const { mutate, refresh: refreshResource } = resource;
  const refresh = useCallback(() => refreshResource(), [refreshResource]);
  const applySignedAgreement = useCallback(
    (detail: ParentFormDetail) => {
      mutate((current) => patchParentBillingAfterAgreementSigned(current, detail));
    },
    [mutate],
  );

  const value = useMemo(
    () => ({
      data: resource.data,
      isLoading: resource.isLoading,
      isRefreshing: resource.isRefreshing,
      error: resource.error,
      hasLoaded: resource.hasLoaded,
      ensureLoaded: resource.ensureLoaded,
      refresh,
      applySignedAgreement,
    }),
    [
      applySignedAgreement,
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
    <ParentBillingContext.Provider value={value}>{children}</ParentBillingContext.Provider>
  );
}

export function useParentBilling(): ParentBillingContextValue {
  const context = useContext(ParentBillingContext);
  if (!context) {
    throw new Error('useParentBilling must be used within ParentBillingProvider');
  }
  return context;
}
