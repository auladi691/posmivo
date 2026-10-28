// `staff` is retained for jobs and APKs created before station routing.
export const printTargets = ['customer', 'bar', 'kitchen', 'staff'] as const;
export type PrintTarget = (typeof printTargets)[number];
export const printerStations = ['customer', 'bar', 'kitchen'] as const;
export const printTargetLabels: Record<PrintTarget, string> = {
  customer: 'Struk pelanggan',
  bar: 'Tiket bar',
  kitchen: 'Tiket dapur',
  staff: 'Tiket staf lama',
};

export type PrintRoutingSettings = {
  productionPrintMode?: string;
  barCategoryIds?: readonly string[];
  kitchenCategoryIds?: readonly string[];
};

export function availablePrintTargets(
  categoryIds: readonly (string | null | undefined)[],
  settings: PrintRoutingSettings,
): PrintTarget[] {
  const targets: PrintTarget[] = ['customer'];
  if (settings.productionPrintMode !== 'stations') {
    if (categoryIds.length) targets.push('staff');
    return targets;
  }
  const present = new Set(
    categoryIds.filter((id): id is string => Boolean(id)),
  );
  for (const target of ['bar', 'kitchen'] as const) {
    if (settings[`${target}CategoryIds`]?.some((id) => present.has(id)))
      targets.push(target);
  }
  return targets;
}
