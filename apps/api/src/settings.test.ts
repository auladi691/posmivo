import { describe, expect, it } from 'vitest';
import {
  evaluateDiscountPreset,
  selectAutomaticDiscountPreset,
  settingsSchema,
} from './core.js';

describe('pengaturan QRIS utama', () => {
  it('memberi nama bawaan untuk pengaturan lama', () => {
    expect(settingsSchema.parse({ name: 'Kedai uji' }).qrisLabel).toBe(
      'QRIS utama',
    );
  });

  it('menyimpan nama QRIS yang ditentukan pemilik', () => {
    expect(
      settingsSchema.parse({ name: 'Kedai uji', qrisLabel: 'QRIS Halmit' })
        .qrisLabel,
    ).toBe('QRIS Halmit');
  });

  it.each(['', ' ', 'A'])(
    'menolak nama QRIS yang tidak informatif %j',
    (qrisLabel) => {
      expect(
        settingsSchema.safeParse({ name: 'Kedai uji', qrisLabel }).success,
      ).toBe(false);
    },
  );
});

describe('pengaturan jumlah meja', () => {
  it('memakai lima puluh meja untuk pengaturan lama yang belum memiliki jumlah meja', () => {
    expect(settingsSchema.parse({ name: 'Kedai uji' }).tableCount).toBe(50);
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

describe('pengaturan cetak dua tujuan', () => {
  it('tidak menyalakan cetak otomatis untuk pengaturan lama', () => {
    const settings = settingsSchema.parse({ name: 'Kedai uji' });
    expect(settings.customerAutoPrint).toBe(false);
    expect(settings.staffAutoPrint).toBe(false);
    expect(settings.staffTicketTitle).toBe('TIKET DAPUR / BARISTA');
  });

  it('menyimpan dua alur cetak dan judul tiket staf', () => {
    const settings = settingsSchema.parse({
      name: 'Kedai uji',
      customerAutoPrint: true,
      staffAutoPrint: true,
      staffTicketTitle: 'TIKET BAR',
    });
    expect(settings.customerAutoPrint).toBe(true);
    expect(settings.staffAutoPrint).toBe(true);
    expect(settings.staffTicketTitle).toBe('TIKET BAR');
  });

  it('menolak judul tiket staf yang kosong', () => {
    expect(
      settingsSchema.safeParse({
        name: 'Kedai uji',
        staffTicketTitle: ' ',
      }).success,
    ).toBe(false);
  });
});

describe('pengaturan preset diskon', () => {
  it('menerima preset persen dan nominal yang valid', () => {
    const settings = settingsSchema.parse({
      name: 'Kedai uji',
      discountPresets: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          label: 'Opening',
          type: 'percent',
          value: 10,
        },
        {
          id: '22222222-2222-4222-8222-222222222222',
          label: 'Kompensasi',
          type: 'fixed',
          value: 15000,
        },
      ],
    });
    expect(settings.discountPresets).toHaveLength(2);
  });

  it('menolak preset persen di atas seratus', () => {
    expect(
      settingsSchema.safeParse({
        name: 'Kedai uji',
        discountPresets: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            label: 'Tidak valid',
            type: 'percent',
            value: 101,
          },
        ],
      }).success,
    ).toBe(false);
  });

  it('menerima aturan diskon otomatis per kategori beserta batas maksimal dan periode', () => {
    const catKopi = '33333333-3333-4333-8333-333333333333';
    const catSnack = '44444444-4444-4444-8444-444444444444';
    const settings = settingsSchema.parse({
      name: 'Kedai uji',
      discountPresets: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          label: 'Promo Kopi Pagi',
          type: 'percent',
          value: 20,
          categoryIds: [catKopi],
          autoApply: true,
          active: true,
          maxDiscount: 10000,
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      ],
    });
    const preset = settings.discountPresets[0]!;
    expect(preset.categoryIds).toEqual([catKopi]);
    expect(preset.autoApply).toBe(true);

    const evalResult = evaluateDiscountPreset(
      preset,
      [
        { categoryId: catKopi, lineTotal: 60000 },
        { categoryId: catSnack, lineTotal: 40000 },
      ],
      '2026-06-15',
    );
    expect(evalResult.applicable).toBe(true);
    expect(evalResult.eligibleSubtotal).toBe(60000);
    // 20% of 60.000 = 12.000, capped by maxDiscount 10.000
    expect(evalResult.discountTotal).toBe(10000);

    const autoSelected = selectAutomaticDiscountPreset(
      settings.discountPresets,
      [{ categoryId: catSnack, lineTotal: 40000 }],
      '2026-06-15',
    );
    expect(autoSelected).toBeNull();
  });
});

describe('pengaturan unggah berkas logo kedai', () => {
  it('menerima berkas gambar logo terkompresi (WebP/PNG Data URL)', () => {
    const sampleWebp =
      'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';
    const settings = settingsSchema.parse({
      name: 'Kedai uji',
      logoUrl: sampleWebp,
    });
    expect(settings.logoUrl).toBe(sampleWebp);
  });

  it('menolak berkas logo SVG atau skrip tidak aman', () => {
    expect(
      settingsSchema.safeParse({
        name: 'Kedai uji',
        logoUrl: 'data:image/svg+xml;base64,PHN2Zz4=',
      }).success,
    ).toBe(false);
  });
});
