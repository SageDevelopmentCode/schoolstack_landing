const mockOpenBrowserAsync = jest.fn(async () => ({ type: 'opened' }));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: (...args: unknown[]) => mockOpenBrowserAsync(...(args as [])),
  WebBrowserPresentationStyle: { AUTOMATIC: 'automatic' },
}));

import { Alert, Linking } from 'react-native';

import { isAllowedExternalUrl, openExternalUrlSafely } from '@/lib/open-external-url';

describe('isAllowedExternalUrl', () => {
  it.each([
    'https://example.com/page',
    'HTTP://example.com',
    'mailto:office@school.org',
    'tel:+15555550100',
    'sms:+15555550100',
    'maps://?q=Main%20St',
    'geo:0,0?q=Main%20St',
  ])('allows %s', (url) => {
    expect(isAllowedExternalUrl(url)).toBe(true);
  });

  it.each([
    'schoolstack://parent/rooted-meadows/billing',
    'intent://scan/#Intent;scheme=zxing;end',
    'javascript:alert(1)',
    'file:///etc/hosts',
    'data:text/html,hi',
    '/school/rooted-meadows/parent',
    '',
  ])('refuses %s', (url) => {
    expect(isAllowedExternalUrl(url)).toBe(false);
  });
});

describe('openExternalUrlSafely', () => {
  beforeEach(() => {
    mockOpenBrowserAsync.mockClear();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('opens https in the in-app browser and OS schemes through Linking', async () => {
    await expect(openExternalUrlSafely('https://example.com', null)).resolves.toBe(true);
    await expect(openExternalUrlSafely('tel:+15555550100', null)).resolves.toBe(true);
    expect(mockOpenBrowserAsync).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).toHaveBeenCalledWith('tel:+15555550100');
  });

  it('refuses our own deep links from content, reports and alerts', async () => {
    const reportError = jest.fn();
    await expect(
      openExternalUrlSafely('schoolstack://parent/x/billing', reportError, {
        operation: 'newsletter_open_link',
      }),
    ).resolves.toBe(false);
    expect(Linking.openURL).not.toHaveBeenCalled();
    expect(mockOpenBrowserAsync).not.toHaveBeenCalled();
    expect(reportError).toHaveBeenCalledWith(
      'newsletter_open_link',
      expect.objectContaining({ message: 'Blocked link scheme: schoolstack' }),
      expect.anything(),
    );
    expect(Alert.alert).toHaveBeenCalledTimes(1);
  });
});
