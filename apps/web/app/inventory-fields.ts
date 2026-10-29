export const preparationAreas = [
  { value: 'unassigned', label: 'Belum diatur' },
  { value: 'bar', label: 'Bar' },
  { value: 'kitchen', label: 'Dapur' },
  { value: 'both', label: 'Bar & Dapur' },
];
export function matchesPreparationArea(
  value: string | undefined,
  filter: string,
) {
  return (
    !filter ||
    (value ?? 'unassigned') === filter ||
    (value === 'both' && ['bar', 'kitchen'].includes(filter))
  );
}
export function stockDate(value: string | null | undefined) {
  return value
    ? new Date(`${String(value).slice(0, 10)}T00:00:00Z`).toLocaleDateString(
        'id-ID',
        { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' },
      )
    : 'Belum ada penerimaan';
}
