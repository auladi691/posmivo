import { describe, expect, it } from 'vitest';
import {
  dashboardPeriodKey,
  readDashboardPeriod,
  saveDashboardPeriod,
} from './dashboard-period';
describe('periode Ringkasan selama sesi', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  it('mempertahankan periode tanpa terbawa ke pengguna atau outlet lain', () => {
    const key = dashboardPeriodKey('owner', 'outlet-a');
    saveDashboardPeriod(storage, key, { days: 30, customRange: null });
    expect(readDashboardPeriod(storage, key).days).toBe(30);
    expect(
      readDashboardPeriod(storage, dashboardPeriodKey('cashier', 'outlet-a'))
        .days,
    ).toBe(7);
    expect(
      readDashboardPeriod(storage, dashboardPeriodKey('owner', 'outlet-b'))
        .days,
    ).toBe(7);
    saveDashboardPeriod(storage, key, {
      days: 7,
      customRange: { from: '2026-10-01', to: '2026-10-14' },
    });
    expect(readDashboardPeriod(storage, key).customRange?.to).toBe(
      '2026-10-14',
    );
  });
  it('mengabaikan data rusak, tanggal tidak nyata, rentang terbalik dan rentang lebih dari 90 hari', () => {
    for (const value of [
      'invalid',
      '{}',
      JSON.stringify({ days: 365 }),
      JSON.stringify({
        days: 7,
        customRange: { from: '2026-02-30', to: '2026-03-03' },
      }),
      JSON.stringify({
        days: 7,
        customRange: { from: '2026-10-08', to: '2026-10-01' },
      }),
      JSON.stringify({
        days: 7,
        customRange: { from: '2026-01-01', to: '2026-10-01' },
      }),
    ]) {
      storage.setItem('broken', value);
      expect(readDashboardPeriod(storage, 'broken')).toEqual({
        days: 7,
        customRange: null,
      });
    }
    const denied = {
      getItem() {
        throw Error('storage denied');
      },
      setItem() {
        throw Error('storage denied');
      },
    };
    expect(readDashboardPeriod(denied, 'key').days).toBe(7);
    expect(() =>
      saveDashboardPeriod(denied, 'key', { days: 1, customRange: null }),
    ).not.toThrow();
  });
});
