// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentForm } from './payment-form';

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
          qrisLabel="QRIS Halmit"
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
    const mixed = container.querySelector<HTMLInputElement>(
      '.checkRow input[type="checkbox"]',
    )!;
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

    const checks = container.querySelectorAll<HTMLInputElement>(
      '.checkRow input[type="checkbox"]',
    );
    await act(async () => checks[1]!.click());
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
          qrisLabel="QRIS Halmit"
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
    expect(destination.selectedOptions[0]!.text).toBe('QRIS Halmit');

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
});
