export const preparationAreas = [
  { value: 'unassigned', label: 'Belum diatur' },
  { value: 'bar', label: 'Bar' },
  { value: 'kitchen', label: 'Dapur' },
];
export function matchesPreparationArea(
  value: string | undefined,
  filter: string,
) {
  const area = ['bar', 'kitchen'].includes(value ?? '') ? value : 'unassigned';
  return !filter || area === filter;
}
export function stockDate(value: string | null | undefined) {
  return value
    ? new Date(`${String(value).slice(0, 10)}T00:00:00Z`).toLocaleDateString(
        'id-ID',
        { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' },
      )
    : 'Belum ada penerimaan';
}

export function usableStock(ingredient: Record<string, any>) {
  return (
    Number(
      ingredient.requires_expiry
        ? ingredient.usable_balance
        : ingredient.balance,
    ) || 0
  );
}
export function stockCondition(ingredient: Record<string, any>) {
  if (!ingredient.active) return { value: 'archived', label: 'Diarsipkan' };
  if (usableStock(ingredient) <= 0) return { value: 'empty', label: 'Habis' };
  if (usableStock(ingredient) <= Number(ingredient.reorder_point))
    return { value: 'low', label: 'Menipis' };
  return { value: 'available', label: 'Cukup' };
}
export const unitCost = (value: unknown) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(Number(value ?? 0));
export function daysAgo(days: number, end: string) {
  const date = new Date(`${end}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days + 1);
  return date.toISOString().slice(0, 10);
}
