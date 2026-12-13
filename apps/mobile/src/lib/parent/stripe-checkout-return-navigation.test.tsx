import { Slot, Stack, router } from 'expo-router';
import { ExpoRoot } from 'expo-router/build/ExpoRoot';
import { store } from 'expo-router/build/global-state/router-store';
import { getMockContext } from 'expo-router/build/testing-library/mock-config';
import 'expo-router/build/testing-library/mocks';
import { useEffect } from 'react';
import { Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import StripeCheckoutReturnRoute from '@/app/stripe-checkout';
import { stripeCheckoutReturnAction } from '@/lib/parent/stripe-checkout-return-navigation';

jest.mock('@/lib/parent/stripe-checkout-return-handoff', () => ({ stageCheckoutReturn: jest.fn() }));

describe('stripeCheckoutReturnAction', () => {
  const parent = (slug: string) => ({ name: 'parent/[slug]', params: { slug } });
  const checkout = { name: 'stripe-checkout', params: {} };

  it('pops back to the parent portal the payment started from', () => {
    expect(stripeCheckoutReturnAction([{ name: 'index' }, parent('a'), checkout], 2, 'a')).toBe(
      'dismissTo',
    );
  });

  it('replaces on a cold start or when another school is below', () => {
    expect(stripeCheckoutReturnAction([checkout], 0, 'a')).toBe('replace');
    expect(stripeCheckoutReturnAction([parent('b'), checkout], 1, 'a')).toBe('replace');
  });
});

describe('stripe-checkout route', () => {
  let mounts: string[];
  let renderer: ReactTestRenderer | null = null;

  function ParentLayout() {
    useEffect(() => {
      mounts.push('parent-layout');
    }, []);
    return <Slot />;
  }

  function renderApp(initialUrl: string) {
    process.env.EXPO_ROUTER_IMPORT_MODE = 'sync';
    const context = getMockContext({
      _layout: () => <Stack />,
      index: () => <Text>index</Text>,
      'parent/[slug]/_layout': ParentLayout,
      'parent/[slug]/home': () => <Text>home</Text>,
      'parent/[slug]/billing': () => <Text>billing</Text>,
      'stripe-checkout': StripeCheckoutReturnRoute,
    });
    act(() => {
      renderer = create(<ExpoRoot context={context} location={initialUrl} />);
    });
    act(() => jest.runAllTimers());
  }

  // The app's root Stack sits under expo-router's `__root` wrapper route.
  const rootRouteNames = () =>
    (store.state?.routes[0]?.state?.routes ?? []).map((route) => route.name);

  beforeEach(() => {
    jest.useFakeTimers();
    mounts = [];
  });

  afterEach(() => {
    act(() => renderer?.unmount());
    renderer = null;
    jest.useRealTimers();
  });

  it('returns to the open parent portal instead of stacking a second one', () => {
    renderApp('/parent/rooted-meadows/home');
    expect(mounts).toHaveLength(1);

    // Android: the Stripe redirect deep link opens on top of the portal.
    act(() => router.push('/stripe-checkout?slug=rooted-meadows&outcome=success'));
    act(() => jest.runAllTimers());

    expect(store.getRouteInfo().pathname).toBe('/parent/rooted-meadows/billing');
    expect(rootRouteNames()).toEqual(['parent/[slug]']);
    expect(mounts).toHaveLength(1);
  });

  it('opens billing on a cold start', () => {
    renderApp('/stripe-checkout?slug=rooted-meadows&outcome=success');
    act(() => jest.runAllTimers());

    expect(store.getRouteInfo().pathname).toBe('/parent/rooted-meadows/billing');
    expect(rootRouteNames()).toEqual(['parent/[slug]']);
  });
});
