type RootStackRoute = { name: string; params?: object };

/**
 * How the `stripe-checkout` deep link route should hand off to billing.
 *
 * On Android the Stripe redirect opens `stripe-checkout` on top of the parent portal the
 * payment started from. Replacing it with `/parent/<slug>/billing` stacked a second
 * `parent/[slug]` layout (every portal provider mounted twice, Back led to a stale billing
 * screen). When that portal is right below, pop back to it instead (`router.dismissTo`).
 * On a cold start there is nothing below, so replace.
 */
export function stripeCheckoutReturnAction(
  rootRoutes: readonly RootStackRoute[],
  currentIndex: number,
  slug: string,
): 'dismissTo' | 'replace' {
  for (let i = currentIndex - 1; i >= 0; i -= 1) {
    const route = rootRoutes[i];
    if (route?.name !== 'parent/[slug]') continue;
    // dismissTo pops to the nearest `parent/[slug]` by name, so it must be this school's.
    const routeSlug = (route.params as { slug?: unknown } | undefined)?.slug;
    return routeSlug === slug ? 'dismissTo' : 'replace';
  }
  return 'replace';
}
