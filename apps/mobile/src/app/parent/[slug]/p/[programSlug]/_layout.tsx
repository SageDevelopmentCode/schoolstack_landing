import { Redirect, Slot, useLocalSearchParams } from 'expo-router';

import { ParentHomeSkeleton } from '@/components/parent/parent-home-skeleton';
import { useParentPortalContext } from '@/contexts/parent-portal-context';

export default function ProgramParentPortalLayout() {
  const { programSlug } = useLocalSearchParams<{ programSlug: string }>();
  const { slug, programsByPortalSlug, isLoading } = useParentPortalContext();

  if (isLoading) {
    return <ParentHomeSkeleton />;
  }

  if (!programSlug || !programsByPortalSlug[programSlug]) {
    return <Redirect href={`/parent/${slug}/home`} />;
  }

  return <Slot />;
}
