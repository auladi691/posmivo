// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeSplitItemAmount, PaymentForm } from './payment-form';

describe('PaymentForm', () => {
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

  it('menampilkan metode yang tersedia dan mengirim alokasi tunai + EDC', async () => {
    const pay = vi.fn().mockResolvedValue(undefined);
    await act(async () =>
      root.render(
        <PaymentForm
          total={100000}
          qrisLabel="QRIS Posmivo"
          qrisUrl="/images/qris.png"
          accounts={[
            {
              id: '11111111-1111-4111-8111-111111111111',
              label: 'BCA',
              method: 'edc',
              imageUrl: '',
            },
          ]}
          hasCash
          hasQris
          pay={pay}
          busy={false}
        />,
      ),
    );

    const method = container.querySelector<HTMLSelectElement>(
      'select[name="method"]',
    )!;
    expect(Array.from(method.options).map((option) => option.text)).toEqual([
      'Tunai',
      'QRIS',
      'EDC',
    ]);

    await act(async () => {
      method.value = 'edc';
      method.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const mixedLabel = [...container.querySelectorAll('label')].find(
      (label) => label.textContent?.includes('Bayar sebagian dengan tunai'),
    )!;
    const mixed = mixedLabel.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    await act(async () => mixed.click());

    const moneyInputs = container.querySelectorAll<HTMLInputElement>(
      '.paymentFields input[type="text"]',
    );
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!.call(moneyInputs[0], '40000');
      moneyInputs[0]!.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(moneyInputs[1]!.value).toBe('40.000');
    expect(container.textContent).toContain('Rp\u00a060.000');

    const confirmation = container.querySelector<HTMLInputElement>('input[type="checkbox"][required]')!;
    await act(async () => confirmation.click());
    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        );
    });

    expect(pay).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'mixed',
        tendered: 40000,
        payments: [
          { method: 'cash', amount: 40000, tendered: 40000 },
          expect.objectContaining({
            method: 'edc',
            amount: 60000,
            accountId: '11111111-1111-4111-8111-111111111111',
            confirmed: true,
          }),
        ],
      }),
    );
  });

  it('menerima QRIS utama tanpa menganggap pilihan tujuan kosong', async () => {
    const pay = vi.fn().mockResolvedValue(undefined);
    await act(async () =>
      root.render(
        <PaymentForm
          total={50000}
          qrisLabel="QRIS Posmivo"
          qrisUrl="/images/qris.png"
          hasCash
          hasQris
          pay={pay}
          busy={false}
        />,
      ),
    );

    const method = container.querySelector<HTMLSelectElement>(
      'select[name="method"]',
    )!;
    await act(async () => {
      method.value = 'qris_static';
      method.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const destination = container.querySelector<HTMLSelectElement>(
      'select[name="paymentAccount"]',
    )!;
    expect(destination.required).toBe(false);
    expect(destination.value).toBe('');
    expect(destination.selectedOptions[0]!.text).toBe('QRIS Posmivo');

    const confirmations = container.querySelectorAll<HTMLInputElement>(
      '.checkRow input[type="checkbox"]',
    );
    const confirmation = confirmations[confirmations.length - 1]!;
    await act(async () => confirmation.click());
    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        );
    });

    expect(pay).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'qris_static',
        payments: [
          expect.objectContaining({
            method: 'qris_static',
            amount: 50000,
            confirmed: true,
          }),
        ],
      }),
    );
    expect(pay.mock.calls[0]![0].payments[0]).not.toHaveProperty('accountId');
  });

  it('mendukung bagi tagihan per item dan bagi rata hingga lunas ke rupiah terakhir', async () => {
    const items = [
      {
        id: 'item-1',
        name: 'Espresso',
        quantity: 2,
        paidQuantity: 0,
        unitPrice: 20000,
      },
      {
        id: 'item-2',
        name: 'Croissant',
        quantity: 1,
        paidQuantity: 0,
        unitPrice: 15000,
      },
    ];
    // Total with tax/service = 60.500 (subtotal 55.000 + 10% 5.500)
    const part1 = computeSplitItemAmount(items, { 'item-1': 1 }, 60500);
    expect(part1.amountToPay).toBe(22000);
    expect(part1.isFinalItemSplit).toBe(false);

    // Remaining items after 1 Espresso is paid
    const itemsAfter = [
      {
        id: 'item-1',
        name: 'Espresso',
        quantity: 2,
        paidQuantity: 1,
        unitPrice: 20000,
      },
      {
        id: 'item-2',
        name: 'Croissant',
        quantity: 1,
        paidQuantity: 0,
        unitPrice: 15000,
      },
    ];
    const part2 = computeSplitItemAmount(
      itemsAfter,
      { 'item-1': 1, 'item-2': 1 },
      60500 - part1.amountToPay,
    );
    expect(part2.isFinalItemSplit).toBe(true);
    expect(part1.amountToPay + part2.amountToPay).toBe(60500);

    const pay = vi.fn().mockResolvedValue(undefined);
    await act(async () =>
      root.render(
        <PaymentForm
          total={100000}
          paidTotal={0}
          allowSplit
          splitItems={items}
          qrisLabel="QRIS Posmivo"
          qrisUrl="/images/qris.png"
          hasCash
          hasQris
          pay={pay}
          busy={false}
        />,
      ),
    );

    const modeButtons = container.querySelectorAll<HTMLButtonElement>(
      '.splitModeSelector button',
    );
    const equalBtn = Array.from(modeButtons).find(
      (b) => b.textContent?.trim() === 'Bagi rata',
    );
    await act(async () => {
      equalBtn?.click();
    });

    const threePeopleBtn = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.splitCountPills button'),
    ).find((b) => b.textContent?.includes('3 orang'));
    await act(async () => {
      threePeopleBtn?.click();
    });

    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        );
    });

    expect(pay).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'cash',
        splitMode: 'equal',
        splitCount: 3,
        splitAmount: 33333,
      }),
    );
  });

  it('mempertahankan nominal tunai diterima ketika metode Tunai dipilih ulang dan memberi info QRIS kosong', async () => {
    const pay = vi.fn().mockResolvedValue(undefined);
    await act(async () =>
      root.render(
        <PaymentForm
          total={67000}
          qrisLabel="QRIS utama"
          qrisUrl=""
          hasCash
          hasQris
          pay={pay}
          busy={false}
        />,
      ),
    );

    expect(container.textContent).toContain(
      'QRIS statis belum muncul karena gambar QRIS outlet belum diunggah di Pengaturan.',
    );

    const cashInput = container.querySelector<HTMLInputElement>(
      '.paymentFields input[type="text"]',
    )!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!.call(cashInput, '100000');
      cashInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(container.textContent).toContain('Rp\u00a033.000');

    const methodTrigger = container.querySelector<HTMLButtonElement>(
      '[data-slot="select-trigger"]',
    );
    if (methodTrigger) {
      await act(async () => methodTrigger.click());
      const cashOption = [...document.querySelectorAll('[role="option"]')].find(
        (opt) => opt.textContent?.trim() === 'Tunai',
      ) as HTMLElement | undefined;
      if (cashOption) await act(async () => cashOption.click());
    }

    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        );
    });

    expect(pay).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'cash',
        tendered: 100000,
      }),
    );
  });
});
