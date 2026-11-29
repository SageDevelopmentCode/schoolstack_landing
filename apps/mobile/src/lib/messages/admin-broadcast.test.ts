import { newBroadcastBatchId } from '@/lib/messages/admin-broadcast';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newBroadcastBatchId', () => {
  const originalCrypto = globalThis.crypto;

  function setCrypto(value: unknown) {
    Object.defineProperty(globalThis, 'crypto', { value, configurable: true, writable: true });
  }

  afterEach(() => {
    setCrypto(originalCrypto);
  });

  it('uses crypto.randomUUID when available', () => {
    setCrypto({ randomUUID: () => '11111111-2222-4333-8444-555555555555' });
    expect(newBroadcastBatchId()).toBe('11111111-2222-4333-8444-555555555555');
  });

  it('builds a v4 UUID from getRandomValues when randomUUID is missing (Hermes)', () => {
    setCrypto({
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(0xff);
        return bytes;
      },
    });
    const id = newBroadcastBatchId();
    expect(id).toMatch(UUID_V4);
    expect(id).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });

  it('falls back to a valid UUID with no crypto at all', () => {
    setCrypto(undefined);
    const a = newBroadcastBatchId();
    const b = newBroadcastBatchId();
    expect(a).toMatch(UUID_V4);
    expect(b).toMatch(UUID_V4);
    expect(a).not.toBe(b);
  });
});
