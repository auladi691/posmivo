export type PrintTarget = 'customer' | 'staff';

export type ReservedPrintWindow = {
  target: PrintTarget;
  popup: Window | null;
};

export function buildPrintUrl(
  orderId: string,
  target: PrintTarget,
  options: { auto?: boolean; itemIds?: string[] } = {},
) {
  const query = new URLSearchParams({ view: target });
  if (options.auto) query.set('autoprint', '1');
  if (options.itemIds?.length) query.set('items', options.itemIds.join(','));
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
      itemIds: reserved.target === 'staff' ? itemIds : [],
    });
  }
  return blocked;
}

export function closePrintWindows(windows: ReservedPrintWindow[]) {
  for (const reserved of windows) reserved.popup?.close();
}
