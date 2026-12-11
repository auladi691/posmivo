import type {} from './native-offline';
import type { PrintTarget } from '@pos/contracts';
export type { PrintTarget } from '@pos/contracts';

export type ReservedPrintWindow = {
  target: PrintTarget;
  popup: Window | null;
};

export function buildPrintUrl(
  orderId: string,
  target: PrintTarget,
  options: { auto?: boolean; itemIds?: string[]; paymentId?: string } = {},
) {
  const query = new URLSearchParams({ view: target });
  if (options.auto) query.set('autoprint', '1');
  if (options.paymentId) query.set('paymentId', options.paymentId);
  if (options.itemIds?.length) query.set('items', options.itemIds.join(','));
  if (typeof window !== 'undefined' && window.__posmivoNative?.offline) {
    query.set('receipt', orderId);
    return `/offline?${query.toString()}`;
  }
  return `/receipt/${encodeURIComponent(orderId)}?${query.toString()}`;
}

export function reservePrintWindows(
  targets: PrintTarget[],
  openWindow: (url: string, target: string) => Window | null = (url, target) =>
    window.open(url, target),
) {
  return targets.map((target) => ({
    target,
    popup: openWindow('', '_blank'),
  }));
}

export function deliverPrintWindows(
  windows: ReservedPrintWindow[],
  orderId: string,
  itemIds: string[] = [],
) {
  const blocked: PrintTarget[] = [];
  for (const reserved of windows) {
    if (!reserved.popup) {
      blocked.push(reserved.target);
      continue;
    }
    reserved.popup.location.href = buildPrintUrl(orderId, reserved.target, {
      auto: true,
      itemIds: reserved.target !== 'customer' ? itemIds : [],
    });
  }
  return blocked;
}

export function closePrintWindows(windows: ReservedPrintWindow[]) {
  for (const reserved of windows) reserved.popup?.close();
}
