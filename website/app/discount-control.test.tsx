// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calculateDiscount,
  DiscountControl,
  evaluateCartDiscountPreset,
  selectAutomaticCartDiscount,
  validateDiscount,
} from './discount-control';

describe('discount calculations and validations', () => {
  it('menghitung diskon fix (nominal rupiah)', () => {
    expect(calculateDiscount('fixed', 15000, '', 50000)).toBe(15000);
    expect(calculateDiscount('fixed', 0, '', 50000)).toBe(0);
    expect(calculateDiscount('fixed', -5000, '', 50000)).toBe(0);
    // jika subtotal 0, diskon selalu 0
    expect(calculateDiscount('fixed', 15000, '', 0)).toBe(0);
  });

  it('menghitung diskon persen dari subtotal', () => {
    // 10% dari 50.000 = 5.000
    expect(calculateDiscount('percent', 0, '10', 50000)).toBe(5000);
    // 15% dari 30.000 = 4.500
    expect(calculateDiscount('percent', 0, '15', 30000)).toBe(4500);
    // 100% dari 25.000 = 25.000
    expect(calculateDiscount('percent', 0, '100', 25000)).toBe(25000);
    // 0% atau kosong = 0
    expect(calculateDiscount('percent', 0, '', 50000)).toBe(0);
    expect(calculateDiscount('percent', 0, '0', 50000)).toBe(0);
    // melebihi 100% diabaikan (0)
    expect(calculateDiscount('percent', 0, '150', 50000)).toBe(0);
    // pembulatan integer
    expect(calculateDiscount('percent', 0, '10', 33333)).toBe(3333);
  });

  it('validasi diskon fix', () => {
    expect(validateDiscount('fixed', 10000, '', 50000)).toBe('');
    expect(validateDiscount('fixed', 60000, '', 50000)).toBe(
      'Diskon melebihi subtotal.',
    );
    expect(validateDiscount('fixed', -1000, '', 50000)).toBe(
      'Diskon tidak boleh negatif.',
    );
    expect(
      validateDiscount('fixed', 10000, '', 50000, 'Format tidak valid'),
    ).toBe('Format tidak valid');
  });

  it('validasi diskon persen', () => {
    expect(validateDiscount('percent', 0, '10', 50000)).toBe('');
    expect(validateDiscount('percent', 0, '0', 50000)).toBe('');
    expect(validateDiscount('percent', 0, '', 50000)).toBe('');
    expect(validateDiscount('percent', 0, '100', 50000)).toBe('');
    expect(validateDiscount('percent', 0, '101', 50000)).toBe(
      'Persentase diskon harus antara 0% dan 100%.',
    );
    expect(validateDiscount('percent', 0, '-5', 50000)).toBe(
      'Persentase diskon harus antara 0% dan 100%.',
    );
    expect(validateDiscount('percent', 0, 'abc', 50000)).toBe(
      'Persentase diskon harus berupa angka.',
    );
  });
});

describe('komponen DiscountControl', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it('merender pilihan tipe diskon dan mengganti tipe', async () => {
    const onTypeChange = vi.fn();
    await act(async () =>
      root.render(
        <DiscountControl
          subtotal={50000}
          discountType="fixed"
          fixedDiscount={0}
          percentInput=""
          onDiscountTypeChange={onTypeChange}
          onFixedDiscountChange={vi.fn()}
          onPercentInputChange={vi.fn()}
        />,
      ),
    );

    const buttons = container.querySelectorAll<HTMLButtonElement>(
      '.discountTypeSelector button',
    );
    expect(buttons.length).toBe(2);
    expect(buttons[0]?.textContent?.trim()).toBe('Nominal (Rp)');
    expect(buttons[1]?.textContent?.trim()).toBe('Persen (%)');
    expect(buttons[0]?.classList.contains('selected')).toBe(true);
    expect(buttons[1]?.classList.contains('selected')).toBe(false);

    await act(async () => {
      buttons[1]?.click();
    });
    expect(onTypeChange).toHaveBeenCalledWith('percent');
  });

  // QA-D06: a fixed discount above the subtotal must say why checkout is blocked.
  it('menampilkan alasan saat diskon nominal melebihi subtotal', async () => {
    await act(async () =>
      root.render(
        <DiscountControl
          subtotal={54000}
          discountType="fixed"
          fixedDiscount={60000}
          percentInput=""
          discountError="Diskon melebihi subtotal."
          onDiscountTypeChange={vi.fn()}
          onFixedDiscountChange={vi.fn()}
          onPercentInputChange={vi.fn()}
        />,
      ),
    );
    expect(container.textContent).toContain('Diskon melebihi subtotal.');
    expect(
      container.querySelector('input[inputmode="numeric"]')?.getAttribute('aria-invalid'),
    ).toBe('true');
  });

  it('merender input persen dan preset chip ketika tipe persen aktif', async () => {
    const onPercentChange = vi.fn();
    await act(async () =>
      root.render(
        <DiscountControl
          subtotal={50000}
          discountType="percent"
          fixedDiscount={0}
          percentInput="10"
          onDiscountTypeChange={vi.fn()}
          onFixedDiscountChange={vi.fn()}
          onPercentInputChange={onPercentChange}
        />,
      ),
    );

    const percentInput = container.querySelector<HTMLInputElement>(
      'input[name="discountPercent"]',
    );
    expect(percentInput).toBeTruthy();
    expect(percentInput?.value).toBe('10');

    // Preset buttons
    const presetButtons =
      container.querySelectorAll<HTMLButtonElement>('.percentPresetBtn');
    expect(presetButtons.length).toBe(6); // 5, 10, 15, 20, 50, 100

    // Preview
    const preview = container.querySelector('.discountCalculatedPreview');
    expect(preview).toBeTruthy();
    expect(preview?.textContent).toContain('5.000');

    // Click preset 20%
    const btn20 = Array.from(presetButtons).find(
      (b) => b.textContent?.trim() === '20%',
    );
    await act(async () => {
      btn20?.click();
    });
    expect(onPercentChange).toHaveBeenCalledWith('20');
  });

  it('menampilkan preset bernama dan mengirim pilihan ke kasir', async () => {
    const onPresetSelect = vi.fn();
    await act(async () =>
      root.render(
        <DiscountControl
          subtotal={50000}
          discountType="percent"
          fixedDiscount={0}
          percentInput="10"
          presets={[
            {
              id: 'opening',
              label: 'Diskon opening',
              type: 'percent',
              value: 10,
            },
          ]}
          selectedPresetId="opening"
          onPresetSelect={onPresetSelect}
          onDiscountTypeChange={vi.fn()}
          onFixedDiscountChange={vi.fn()}
          onPercentInputChange={vi.fn()}
        />,
      ),
    );

    const preset = container.querySelector<HTMLButtonElement>(
      '.namedDiscountPresets button',
    );
    expect(preset?.textContent).toContain('Diskon opening');
    expect(preset?.getAttribute('aria-pressed')).toBe('true');
    await act(async () => preset?.click());
    expect(onPresetSelect).toHaveBeenCalledWith('opening');
  });

  it('mengevaluasi diskon otomatis per kategori dan memilih potongan terbesar tanpa menumpuk', () => {
    const coffeeCategory = '11111111-1111-4111-8111-111111111111';
    const pastryCategory = '22222222-2222-4222-8222-222222222222';
    const lines = [
      { categoryId: coffeeCategory, lineTotal: 40000 },
      { categoryId: pastryCategory, lineTotal: 25000 },
    ];
    const presets = [
      {
        id: 'promo-coffee',
        label: 'Promo Kopi 20%',
        type: 'percent' as const,
        value: 20,
        categoryIds: [coffeeCategory],
        autoApply: true,
        maxDiscount: 6000,
      },
      {
        id: 'promo-pastry',
        label: 'Potongan Pastry Rp 5.000',
        type: 'fixed' as const,
        value: 5000,
        categoryIds: [pastryCategory],
        autoApply: true,
      },
    ];

    const coffeeEval = evaluateCartDiscountPreset(
      presets[0]!,
      lines,
      '2026-10-25',
    );
    expect(coffeeEval.eligibleSubtotal).toBe(40000);
    // 20% of 40.000 is 8.000, capped at maxDiscount 6.000
    expect(coffeeEval.discountTotal).toBe(6000);

    const bestAuto = selectAutomaticCartDiscount(presets, lines, '2026-10-25');
    expect(bestAuto?.preset.id).toBe('promo-coffee');
    expect(bestAuto?.discountTotal).toBe(6000);
  });
});
