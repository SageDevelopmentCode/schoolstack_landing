import { useParentHome } from '@/contexts/parent-home-context';
import { useOptionalParentProgramHome } from '@/contexts/parent-program-home-context';
import { useOptionalParentPortalContext } from '@/contexts/parent-portal-context';
import { selectActivePortalNewForYou } from '@/lib/parent/active-portal-new-for-you';
import type { ParentNewForYou } from '@/lib/parent/parent-content-reads';

/** `newForYou` from program Home inside a program portal, otherwise from main Home. */
export function useActivePortalNewForYou(): ParentNewForYou | null | undefined {
  const portal = useOptionalParentPortalContext();
  const { data: mainHome } = useParentHome();
  const programHome = useOptionalParentProgramHome();
  return selectActivePortalNewForYou({
    activeProgramSlug: portal?.activeProgramSlug ?? null,
    mainNewForYou: mainHome?.newForYou,
    programNewForYou: programHome?.data?.newForYou,
  });
}
