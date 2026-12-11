import type { SyncStatus } from '@pos/contracts';

export type QueuedOpenOrder = {
  id: string;
  kind: 'open_order' | 'paid_sale';
  createdAt: string;
  idempotencyKey: string;
  body: Record<string, unknown>;
  syncStatus: Exclude<SyncStatus, 'synced'>;
  lastError: string;
};

export type OfflineQueueSummary = {
  pending: number;
  failed: number;
  conflict: number;
  total: number;
};

const emptySummary: OfflineQueueSummary = {
  pending: 0,
  failed: 0,
  conflict: 0,
  total: 0,
};

export const offlineQueueKey = (userId: string, outletId: string) =>
  `pos-offline-open-orders-${userId}-${outletId}`;

export function readOfflineOrders(key: string): QueuedOpenOrder[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value)
      ? value.filter(
          (item): item is QueuedOpenOrder =>
            item &&
            (item.kind === 'open_order' || item.kind === 'paid_sale') &&
            typeof item.id === 'string' &&
            typeof item.idempotencyKey === 'string' &&
            item.body &&
            ['pending', 'failed', 'conflict'].includes(item.syncStatus),
        )
      : [];
  } catch {
    return [];
  }
}

function writeOfflineOrders(key: string, items: QueuedOpenOrder[]) {
  localStorage.setItem(key, JSON.stringify(items));
}

export function offlineQueueSummary(
  items: QueuedOpenOrder[],
): OfflineQueueSummary {
  return items.reduce(
    (summary, item) => {
      summary.total += 1;
      summary[item.syncStatus] += 1;
      return summary;
    },
    { ...emptySummary },
  );
}

export function queueOpenOrder(
  key: string,
  body: Record<string, unknown>,
  idempotencyKey?: string,
  kind: QueuedOpenOrder['kind'] = 'open_order',
): OfflineQueueSummary {
  const items = readOfflineOrders(key);
  if (idempotencyKey && items.some((item) => item.idempotencyKey === idempotencyKey))
    return offlineQueueSummary(items);
  items.push({
    id: crypto.randomUUID(),
    kind,
    createdAt: new Date().toISOString(),
    idempotencyKey: idempotencyKey ?? crypto.randomUUID(),
    body,
    syncStatus: 'pending',
    lastError: '',
  });
  writeOfflineOrders(key, items);
  return offlineQueueSummary(items);
}

export function retryOfflineOrders(key: string): OfflineQueueSummary {
  const items = readOfflineOrders(key).map((item) => ({
    ...item,
      syncStatus: 'pending' as const,
    lastError: '',
  }));
  writeOfflineOrders(key, items);
  return offlineQueueSummary(items);
}

export function retryOfflineOrder(
  key: string,
  id: string,
): OfflineQueueSummary {
  const items = readOfflineOrders(key).map((item) =>
    item.id === id
      ? { ...item, syncStatus: 'pending' as const, lastError: '' }
      : item,
  );
  writeOfflineOrders(key, items);
  return offlineQueueSummary(items);
}

export function removeOfflineOrder(
  key: string,
  id: string,
): OfflineQueueSummary {
  const items = readOfflineOrders(key).filter(
    (item) => item.id !== id || item.kind === 'paid_sale',
  );
  writeOfflineOrders(key, items);
  return offlineQueueSummary(items);
}

type SyncResult = {
  summary: OfflineQueueSummary;
  synced: number;
};

const activeQueueSyncs = new Map<string, Promise<SyncResult>>();

export async function syncOfflineOrders(
  key: string,
  send: (item: QueuedOpenOrder) => Promise<void>,
): Promise<SyncResult> {
  const inflight = activeQueueSyncs.get(key);
  if (inflight) return inflight;

  const run = (async (): Promise<SyncResult> => {
    const items = readOfflineOrders(key);
    let synced = 0;
    for (const item of items) {
      if (item.syncStatus !== 'pending') continue;
      try {
        await send(item);
        writeOfflineOrders(key, readOfflineOrders(key).filter((entry) => entry.id !== item.id));
        synced += 1;
      } catch (error) {
        const { status, code } = error as { status?: number; code?: string };
        const message =
          error instanceof Error ? error.message : 'Sinkronisasi belum berhasil.';
        const syncStatus: QueuedOpenOrder['syncStatus'] =
          code === 'SALES_ACCESS_ENDED'
            ? 'pending'
            : status === 409
            ? 'conflict'
            : [400, 403, 404, 422].includes(Number(status))
              ? 'failed'
              : 'pending';
        writeOfflineOrders(key, readOfflineOrders(key).map((entry) =>
          entry.id === item.id ? { ...entry, syncStatus, lastError: message } : entry,
        ));
        if (syncStatus === 'pending') break;
      }
    }
    return { summary: offlineQueueSummary(readOfflineOrders(key)), synced };
  })();

  activeQueueSyncs.set(key, run);
  try {
    return await run;
  } finally {
    if (activeQueueSyncs.get(key) === run) activeQueueSyncs.delete(key);
  }
}
