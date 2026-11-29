import type { ParentNewForYou } from '@/lib/parent/parent-content-reads';

/**
 * Unread bulletin and newsletter items for the portal that is open.
 * A program URL never falls back to main Home: that request is forbidden for a
 * family enrolled only in an isolated program, and it would show the wrong items
 * for a family in both portals.
 */
export function selectActivePortalNewForYou(input: {
  activeProgramSlug: string | null;
  mainNewForYou: ParentNewForYou | null | undefined;
  programNewForYou: ParentNewForYou | null | undefined;
}): ParentNewForYou | null | undefined {
  if (input.activeProgramSlug) {
    return input.programNewForYou ?? null;
  }
  return input.mainNewForYou;
}
