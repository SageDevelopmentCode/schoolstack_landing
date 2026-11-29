import { selectActivePortalNewForYou } from '@/lib/parent/active-portal-new-for-you';
import type { ParentNewForYou } from '@/lib/parent/parent-content-reads';

const mainNewForYou: ParentNewForYou = {
  items: [
    {
      kind: 'newsletter',
      id: 'main-edition',
      title: 'School week',
      excerpt: null,
      publishedAt: '2026-11-20T10:00:00Z',
    },
  ],
};

const programNewForYou: ParentNewForYou = {
  items: [
    {
      kind: 'newsletter',
      id: 'program-edition',
      title: 'Co-op week',
      excerpt: null,
      publishedAt: '2026-11-27T10:00:00Z',
    },
  ],
};

describe('selectActivePortalNewForYou', () => {
  it('uses program Home inside a program portal', () => {
    expect(
      selectActivePortalNewForYou({
        activeProgramSlug: 'kindergarten-coop',
        mainNewForYou,
        programNewForYou,
      }),
    ).toBe(programNewForYou);
  });

  it('uses main Home when no program is open', () => {
    expect(
      selectActivePortalNewForYou({
        activeProgramSlug: null,
        mainNewForYou,
        programNewForYou,
      }),
    ).toBe(mainNewForYou);
  });

  it('does not fall back to main Home when program Home has not loaded', () => {
    expect(
      selectActivePortalNewForYou({
        activeProgramSlug: 'kindergarten-coop',
        mainNewForYou,
        programNewForYou: null,
      }),
    ).toBeNull();
    expect(
      selectActivePortalNewForYou({
        activeProgramSlug: 'kindergarten-coop',
        mainNewForYou,
        programNewForYou: undefined,
      }),
    ).toBeNull();
  });
});
