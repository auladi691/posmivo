import { describe, expect, it } from 'vitest';
import { settingsSchema } from './core.js';

describe('pengaturan jumlah meja', () => {
  it('memakai sepuluh meja untuk pengaturan lama yang belum memiliki jumlah meja', () => {
    expect(settingsSchema.parse({ name: 'Kedai uji' }).tableCount).toBe(10);
  });

  it.each([1, 10, 25, 100])('menerima jumlah meja %s', (tableCount) => {
    expect(
      settingsSchema.parse({ name: 'Kedai uji', tableCount }).tableCount,
    ).toBe(tableCount);
  });

  it.each([0, -1, 1.5, 101, '10', null])(
    'menolak jumlah meja tidak valid %s',
    (tableCount) => {
      expect(
        settingsSchema.safeParse({ name: 'Kedai uji', tableCount }).success,
      ).toBe(false);
    },
  );
});
