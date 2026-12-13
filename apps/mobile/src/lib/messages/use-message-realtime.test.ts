import { messageRealtimeTopic } from '@/lib/messages/use-message-realtime';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

describe('messageRealtimeTopic', () => {
  it('gives each subscription for the same school its own topic', () => {
    const orgId = '8adbfe08-b25b-4626-b3ac-23424a1a0a3b';
    const first = messageRealtimeTopic(orgId);
    const second = messageRealtimeTopic(orgId);

    expect(first).not.toBe(second);
    expect(first.startsWith(`portal-messages:${orgId}:`)).toBe(true);
    expect(second.startsWith(`portal-messages:${orgId}:`)).toBe(true);
  });
});
