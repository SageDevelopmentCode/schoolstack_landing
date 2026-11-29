import { useMemo } from 'react';

import { ParentNewslettersGardenScreen } from '@/components/parent/newsletters/garden/parent-newsletters-garden-screen';
import { useParentNewslettersScreenController } from '@/components/parent/newsletters/garden/use-parent-newsletters-screen-controller';
import { useParentHome } from '@/contexts/parent-home-context';
import { useUnreadNewForYou } from '@/lib/parent/parent-content-reads';

type ParentNewslettersScreenProps = {
  slug: string;
  organizationId: string;
  programSlug?: string;
};

/** Thin entry: controller (data + callbacks) → Garden screen. */
export function ParentNewslettersScreen({
  slug,
  organizationId,
  programSlug,
}: ParentNewslettersScreenProps) {
  const controller = useParentNewslettersScreenController({ slug, organizationId, programSlug });
  const { data: homeData } = useParentHome();
  const unread = useUnreadNewForYou(homeData?.newForYou);
  const unreadEditionIds = useMemo(
    () => new Set(unread.filter((item) => item.kind === 'newsletter').map((item) => item.id)),
    [unread],
  );
  return <ParentNewslettersGardenScreen controller={controller} unreadEditionIds={unreadEditionIds} />;
}
