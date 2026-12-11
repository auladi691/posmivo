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

  it('retains a paid sale for review and retries with the same key', async () => {
    const body = { method: 'edc', expectedTotal: 20000, reference: 'EDC-001' };
    queueOpenOrder(key, body, 'payment-id', 'paid_sale');
    queueOpenOrder(key, body, 'payment-id', 'paid_sale');
    const [queued] = readOfflineOrders(key);
    expect(readOfflineOrders(key)).toHaveLength(1);
    await syncOfflineOrders(key, async () => {
      throw Object.assign(new Error('Shift sudah berubah.'), { status: 409 });
    });
    removeOfflineOrder(key, queued!.id);
    expect(readOfflineOrders(key)[0]).toMatchObject({
      kind: 'paid_sale', syncStatus: 'conflict', lastError: 'Shift sudah berubah.',
    });
    retryOfflineOrder(key, queued!.id);
    const send = vi.fn().mockResolvedValue(undefined);
    await syncOfflineOrders(key, send);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      idempotencyKey: 'payment-id', body,
    }));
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

  it('retains a paid sale until subscription renewal and retries with the same key', async () => {
    queueOpenOrder(key, { transactionId: 'sale-1' }, 'sale-key', 'paid_sale');
    const paused = await syncOfflineOrders(key, async () => {
      throw Object.assign(new Error('Masa akses berakhir.'), { status: 403, code: 'SALES_ACCESS_ENDED' });
    });
    expect(paused.summary).toMatchObject({ pending: 1, failed: 0 });
    const renewed = await syncOfflineOrders(key, async (item) => {
      expect(item.idempotencyKey).toBe('sale-key');
    });
    expect(renewed).toMatchObject({ synced: 1, summary: { total: 0 } });
  });

  it('deduplicates concurrent sync calls and preserves items queued mid-flight', async () => {
    queueOpenOrder(key, { tableNumber: 'A1' }, 'idem-fixed-1');

    let resolveSend!: () => void;
    let sendCount = 0;
    const gate = new Promise<void>((resolve) => {
      resolveSend = resolve;
    });

    const p1 = syncOfflineOrders(key, async (item) => {
      sendCount += 1;
      expect(item.idempotencyKey).toBe('idem-fixed-1');
      await gate;
    });
    const p2 = syncOfflineOrders(key, async () => {
      sendCount += 1;
    });

    // Queue another open bill while p1 is still sending over the network
    queueOpenOrder(key, { tableNumber: 'A2' }, 'idem-fixed-2');
    resolveSend();

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(sendCount).toBe(1);
    expect(r1).toEqual(r2);
    expect(r1.synced).toBe(1);
    expect(readOfflineOrders(key).map((item) => item.idempotencyKey)).toEqual([
      'idem-fixed-2',
    ]);
  });
});
