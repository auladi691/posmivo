import { beforeEach, describe, expect, it, vi } from 'vitest';
const storage = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    getItem: vi.fn(async (key: string) => values.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
    removeItem: vi.fn(async (key: string) => {
      values.delete(key);
    }),
  };
});
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: storage,
}));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'stable-ack-key' }));
import { recoverDelivery, runDelivery } from './print-delivery';
describe('durable printer delivery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storage.values.clear();
  });
  it('retries only the acknowledgement after paper data was sent and the server response was lost', async () => {
    const print = vi.fn(async () => true);
    const api = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ ok: true });
    await expect(
      runDelivery('outlet', 'tablet', 'job', print, api),
    ).rejects.toThrow('offline');
    expect(print).toHaveBeenCalledTimes(1);
    await expect(recoverDelivery('outlet', 'tablet', api)).resolves.toBe(
      'sent',
    );
    expect(print).toHaveBeenCalledTimes(1);
    expect(api.mock.calls[0]).toEqual(api.mock.calls[1]);
    expect(api.mock.calls[1]?.[0]).toBe('/print-jobs/job/complete');
    expect(storage.values.size).toBe(0);
  });
  it('marks interrupted writes uncertain after an app restart and does not reprint', async () => {
    storage.values.set(
      'print-delivery-outlet-tablet',
      JSON.stringify({ jobId: 'job', state: 'sending', key: 'ack', error: '' }),
    );
    const api = vi.fn().mockResolvedValue({ ok: true });
    expect(await recoverDelivery('outlet', 'tablet', api)).toBe('unknown');
    expect(api).toHaveBeenCalledWith(
      '/print-jobs/job/fail',
      'POST',
      expect.objectContaining({ deliveryState: 'unknown' }),
      'ack',
    );
  });
  it.each(['not_sent', 'unknown'] as const)(
    'reports %s without a second write',
    async (deliveryState) => {
      const api = vi.fn().mockResolvedValue({ ok: true });
      const print = vi
        .fn()
        .mockRejectedValue(
          Object.assign(new Error('disconnected'), { deliveryState }),
        );
      expect(await runDelivery('outlet', 'tablet', 'job', print, api)).toBe(
        deliveryState,
      );
      expect(print).toHaveBeenCalledTimes(1);
      expect(api).toHaveBeenCalledWith(
        '/print-jobs/job/fail',
        'POST',
        { deviceId: 'tablet', deliveryState, error: 'disconnected' },
        'stable-ack-key',
      );
    },
  );
  it('does not write if the local delivery intent cannot be saved', async () => {
    storage.setItem.mockRejectedValueOnce(new Error('disk full'));
    const print = vi.fn();
    await expect(
      runDelivery('outlet', 'tablet', 'job', print, vi.fn()),
    ).rejects.toThrow('disk full');
    expect(print).not.toHaveBeenCalled();
  });
  it('retains the intent when authentication fails and isolates outlets', async () => {
    const api = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('login'), { status: 401 }));
    await expect(
      runDelivery('a', 'tablet', 'job', async () => true, api),
    ).rejects.toThrow('login');
    expect(await recoverDelivery('b', 'tablet', api)).toBeNull();
    expect(storage.values.size).toBe(1);
  });
  it('clears a lost acknowledgement once the server confirms the job is already finished', async () => {
    const api = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('done'), { status: 409 }))
      .mockResolvedValue({ status: 'printed' });
    expect(
      await runDelivery('outlet', 'tablet', 'job', async () => true, api),
    ).toBe('sent');
    expect(api).toHaveBeenLastCalledWith('/print-jobs/job');
    expect(storage.values.size).toBe(0);
  });
});
