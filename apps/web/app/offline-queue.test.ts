// @vitest-environment happy-dom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  offlineQueueKey,
  offlineQueueSummary,
  queueOpenOrder,
  readOfflineOrders,
  removeOfflineOrder,
  retryOfflineOrder,
  retryOfflineOrders,
  syncOfflineOrders,
} from './offline-queue';

const key = offlineQueueKey('user-1', 'outlet-1');

describe('offline open-order queue', () => {
  beforeEach(() => {
    localStorage.clear();
    let sequence = 0;
    vi.stubGlobal('crypto', {
      randomUUID: () => `queue-id-${++sequence}`,
    });
  });

  it('persists only pending, unpaid order payloads with an idempotency key', () => {
    const summary = queueOpenOrder(key, {
      items: [{ productId: 'coffee', quantity: 1 }],
      orderType: 'dine_in',
      deviceId: 'tablet-1',
    });

    expect(summary).toEqual({ pending: 1, failed: 0, conflict: 0, total: 1 });
    expect(readOfflineOrders(key)).toMatchObject([
      {
        idempotencyKey: 'queue-id-2',
        syncStatus: 'pending',
        body: { orderType: 'dine_in', deviceId: 'tablet-1' },
      },
    ]);
  });

  it('removes an order only after it has been accepted by the server', async () => {
    queueOpenOrder(key, { orderType: 'takeaway', deviceId: 'tablet-1' });
    const send = vi.fn().mockResolvedValue(undefined);

    const result = await syncOfflineOrders(key, send);

    expect(send).toHaveBeenCalledOnce();
    expect(result).toEqual({
      synced: 1,
      summary: { pending: 0, failed: 0, conflict: 0, total: 0 },
    });
    expect(readOfflineOrders(key)).toEqual([]);
  });

  it('keeps a transient connection failure pending and stops the replay', async () => {
    queueOpenOrder(key, { orderType: 'takeaway', deviceId: 'tablet-1' });
    queueOpenOrder(key, { orderType: 'takeaway', deviceId: 'tablet-1' });
    const send = vi.fn().mockRejectedValue(new Error('Tidak dapat terhubung.'));

    const result = await syncOfflineOrders(key, send);

    expect(send).toHaveBeenCalledOnce();
    expect(result.summary).toEqual({
      pending: 2,
      failed: 0,
      conflict: 0,
      total: 2,
    });
  });

  it('marks server conflicts for review and allows an explicit retry', async () => {
    queueOpenOrder(key, { orderType: 'dine_in', tableNumber: '3' });
    const conflict = Object.assign(new Error('Meja sudah berubah.'), {
      status: 409,
    });

    const result = await syncOfflineOrders(key, async () => {
      throw conflict;
    });

    expect(result.summary).toEqual({
      pending: 0,
      failed: 0,
      conflict: 1,
      total: 1,
    });
    expect(retryOfflineOrders(key)).toEqual({
      pending: 1,
      failed: 0,
      conflict: 0,
      total: 1,
    });
  });

  it('retries or removes only the selected local order', () => {
    queueOpenOrder(key, { orderType: 'dine_in', tableNumber: '3' });
    queueOpenOrder(key, { orderType: 'takeaway' });
    const [first, second] = readOfflineOrders(key);
    if (!first || !second) throw new Error('Antrean lokal tidak terbentuk.');
    localStorage.setItem(
      key,
      JSON.stringify([
        { ...first, syncStatus: 'conflict', lastError: 'Meja berubah.' },
        { ...second, syncStatus: 'failed', lastError: 'Data tidak lengkap.' },
      ]),
    );

    expect(retryOfflineOrder(key, first.id)).toEqual({
      pending: 1,
      failed: 1,
      conflict: 0,
      total: 2,
    });
    expect(removeOfflineOrder(key, second.id)).toEqual({
      pending: 1,
      failed: 0,
      conflict: 0,
      total: 1,
    });
  });

  it('marks permanent validation failures instead of retrying them automatically', async () => {
    queueOpenOrder(key, { orderType: 'dine_in', tableNumber: '' });
    const invalid = Object.assign(new Error('Nomor meja wajib diisi.'), {
      status: 422,
    });

    const result = await syncOfflineOrders(key, async () => {
      throw invalid;
    });

    expect(result.summary).toEqual({
      pending: 0,
      failed: 1,
      conflict: 0,
      total: 1,
    });
    expect(offlineQueueSummary(readOfflineOrders(key))).toEqual(result.summary);
  });
});
