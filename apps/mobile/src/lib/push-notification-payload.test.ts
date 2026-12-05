import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parsePushNotificationData } from '@/lib/push-notification-payload';

describe('parsePushNotificationData newsletter', () => {
  it('parses parent newsletter edition deep link data', () => {
    const parsed = parsePushNotificationData({
      kind: 'newsletter',
      portal: 'parent',
      organizationSlug: 'rooted-meadows',
      editionId: 'edition-123',
    });

    assert.deepEqual(parsed, {
      kind: 'newsletter',
      portal: 'parent',
      organizationSlug: 'rooted-meadows',
      editionId: 'edition-123',
    });
  });
});

describe('parsePushNotificationData bulletin', () => {
  it('keeps the admin review intent', () => {
    assert.deepEqual(
      parsePushNotificationData({
        kind: 'bulletin',
        portal: 'admin',
        organizationSlug: 'rooted-meadows',
        postId: ' post-1 ',
        intent: 'review',
      }),
      {
        kind: 'bulletin',
        portal: 'admin',
        organizationSlug: 'rooted-meadows',
        postId: 'post-1',
        intent: 'review',
      },
    );
  });

  it('keeps the author outcome only with the mine intent', () => {
    assert.deepEqual(
      parsePushNotificationData({
        kind: 'bulletin',
        portal: 'parent',
        organizationSlug: 'rooted-meadows',
        postId: 'post-1',
        intent: 'mine',
        outcome: 'declined',
      }),
      {
        kind: 'bulletin',
        portal: 'parent',
        organizationSlug: 'rooted-meadows',
        postId: 'post-1',
        intent: 'mine',
        outcome: 'declined',
      },
    );
    const noIntent = parsePushNotificationData({
      kind: 'bulletin',
      portal: 'parent',
      organizationSlug: 'rooted-meadows',
      postId: 'post-1',
      outcome: 'declined',
    });
    assert.deepEqual(noIntent, {
      kind: 'bulletin',
      portal: 'parent',
      organizationSlug: 'rooted-meadows',
      postId: 'post-1',
    });
  });

  it('ignores unknown intents so old payloads still route', () => {
    const parsed = parsePushNotificationData({
      kind: 'bulletin',
      portal: 'teacher',
      organizationSlug: 'rooted-meadows',
      postId: 'post-1',
      intent: 'something_new',
    });
    assert.equal(parsed?.kind, 'bulletin');
    assert.equal(parsed && 'intent' in parsed ? parsed.intent : undefined, undefined);
  });
});
