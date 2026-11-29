import type { MobileErrorReporter } from '@/lib/mobile-error-reporter';
import type { ParentSignupAttentionItem } from '@/lib/parent/parent-classroom-signups-types';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import { fetchParentSignupAttentionItems } from '@/lib/parent/parent-portal-api';
import { usePortalResource } from '@/lib/use-portal-resource';

const attentionCache = createParentPortalCache<ParentSignupAttentionItem[]>(
  'parent_signup_attention:',
);

const EMPTY_ITEMS: ParentSignupAttentionItem[] = [];

/**
 * Classroom signups that need the family's attention, for the Home "Start here" list.
 * Cached like the other portal data (shown at once, re-checked when stale), and shared by the
 * main and program Homes. Non-blocking: failures are reported and Home shows no items.
 */
export function useParentSignupAttentionItems(
  organizationId: string | undefined,
  reportError: MobileErrorReporter,
): ParentSignupAttentionItem[] {
  const { data } = usePortalResource({
    cache: attentionCache,
    key: organizationId ?? '',
    fetcher: () => fetchParentSignupAttentionItems(organizationId ?? ''),
    ready: Boolean(organizationId),
    onError: (error) => {
      reportError('parent.signup_attention.fetch_failed', error);
      return 'Could not load classroom signups.';
    },
  });
  return data ?? EMPTY_ITEMS;
}
