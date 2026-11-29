import { useEffect } from 'react';

import { ParentNewsletterDetailGardenScreen } from '@/components/parent/newsletters/garden/parent-newsletter-detail-garden-screen';
import { useParentNewsletterDetailController } from '@/components/parent/newsletters/garden/use-parent-newsletter-detail-controller';
import { markParentContentRead } from '@/lib/parent/parent-content-reads';
import { usePortalPreview } from '@/lib/portal-preview-gating';

type ParentNewsletterDetailScreenProps = {
  organizationId: string;
  editionId: string;
};

/** Thin entry: controller (data + callbacks) → Garden screen. */
export function ParentNewsletterDetailScreen({
  organizationId,
  editionId,
}: ParentNewsletterDetailScreenProps) {
  const controller = useParentNewsletterDetailController({ organizationId, editionId });
  const { reportError } = controller;
  const { isPreview } = usePortalPreview();

  // Opening the edition clears it from the Home "New for you" strip and the More dot
  // (never in staff preview).
  useEffect(() => {
    if (isPreview) return;
    markParentContentRead(organizationId, 'newsletter_edition', editionId, reportError);
  }, [editionId, isPreview, organizationId, reportError]);

  return <ParentNewsletterDetailGardenScreen controller={controller} />;
}
