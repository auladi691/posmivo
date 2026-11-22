export type DashboardPeriod = {
  days: 1 | 7 | 30;
  customRange: { from: string; to: string } | null;
};
const fallback: DashboardPeriod = { days: 7, customRange: null };
type PeriodStorage = Pick<Storage, 'getItem' | 'setItem'>;
export function dashboardPeriodStorage() {
  try {
    return typeof window === 'undefined' ? undefined : window.sessionStorage;
  } catch {
    return undefined;
  }
}
export const dashboardPeriodKey = (user: string, outlet: string) =>
  `posmivo:summary-period:${user}:${outlet}`;
const validDate = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;
export function readDashboardPeriod(
  storage: PeriodStorage | undefined,
  key: string,
): DashboardPeriod {
  try {
    const value = JSON.parse(storage?.getItem(key) ?? 'null');
    if (!value || ![1, 7, 30].includes(value.days)) return fallback;
    if (value.customRange) {
      const { from, to } = value.customRange;
      if (
        !validDate(from) ||
        !validDate(to) ||
        from > to ||
        (Date.parse(to) - Date.parse(from)) / 86_400_000 >= 90
      )
        return fallback;
      return { days: value.days, customRange: { from, to } };
    }
    return { days: value.days, customRange: null };
  } catch {
    return fallback;
  }
}
export function saveDashboardPeriod(
  storage: PeriodStorage | undefined,
  key: string,
  period: DashboardPeriod,
) {
  try {
    storage?.setItem(key, JSON.stringify(period));
  } catch {
    /* Private/restricted storage must not block navigation. */
  }
}
