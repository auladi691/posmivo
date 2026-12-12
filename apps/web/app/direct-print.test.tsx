// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DirectPrintControl, PaymentReceiptActions } from './direct-print';
import type { PrintTarget } from '@pos/contracts';

const { api, notify, confirm } = vi.hoisted(() => ({
  api: vi.fn(),
  notify: vi.fn(),
  confirm: vi.fn(),
}));
vi.mock('./lib', () => ({ api }));
vi.mock('./feedback', () => ({ useFeedback: () => ({ notify, confirm }) }));

describe('direct receipt printing', () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    api.mockReset();
    notify.mockReset();
    confirm.mockReset();
    vi.stubGlobal('print', vi.fn());
    vi.stubGlobal('open', vi.fn());
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  async function render(
    targets: PrintTarget[] = ['customer', 'bar', 'kitchen'],
  ) {
    await act(async () =>
      root.render(
        <DirectPrintControl
          orderId="order-1"
          targets={targets}
          label="Cetak pesanan"
        />,
      ),
    );
  }
  async function choose(target: string) {
    await act(async () => {
      const select = container.querySelector('select')!;
      select.value = target;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  it('requests the receipt of one payment without including other payments', async () => {
    api.mockResolvedValue({ status: 'queued' });
    await act(async () =>
      root.render(
        <PaymentReceiptActions orderId="order-1" paymentId="payment-1" />,
      ),
    );
    await act(async () => container.querySelector('button')!.click());
    expect(api).toHaveBeenCalledWith(
      '/sales/order-1/print',
      'POST',
      { target: 'customer', itemIds: [], paymentId: 'payment-1' },
      expect.any(String),
    );
    expect(container.querySelector('a')!.getAttribute('href')).toContain(
      'paymentId=payment-1',
    );
  });
  it('queues the chosen station without opening a page or browser print dialog', async () => {
    api.mockResolvedValue({ status: 'queued', reused: false });
    await render();
    await choose('bar');
    expect(api).toHaveBeenCalledWith(
      '/sales/order-1/print',
      'POST',
      { target: 'bar', itemIds: [] },
      expect.any(String),
    );
    expect(notify).toHaveBeenCalledWith(
      'Tiket bar masuk antrean cetak.',
      'info',
      undefined,
      { title: 'Status permintaan cetak', illustration: 'print-receipt' },
    );
    expect(window.print).not.toHaveBeenCalled();
    expect(window.open).not.toHaveBeenCalled();
    expect(container.querySelector('select')!.value).toBe('');
  });
  it('keeps an uncertain request key for retry and shows connection feedback', async () => {
    api
      .mockRejectedValueOnce(new Error('Printer belum terhubung.'))
      .mockResolvedValue({ status: 'queued', reused: true });
    await render();
    await choose('kitchen');
    expect(notify).toHaveBeenCalledWith(
      'Printer belum terhubung.',
      'error',
      undefined,
      { title: 'Permintaan cetak gagal', illustration: 'printer-error' },
    );
    await choose('kitchen');
    expect(api.mock.calls[0]![3]).toBe(api.mock.calls[1]![3]);
    expect(notify).toHaveBeenLastCalledWith(
      'Tiket dapur sudah ada di antrean cetak.',
      'info',
      undefined,
      { title: 'Status permintaan cetak', illustration: 'print-receipt' },
    );
    expect(window.print).not.toHaveBeenCalled();
  });
  it('requires paper review before retrying a possibly delivered ticket', async () => {
    api
      .mockRejectedValueOnce(
        Object.assign(new Error('Hasil belum pasti'), {
          code: 'PRINT_RESULT_UNCERTAIN',
        }),
      )
      .mockResolvedValue({ status: 'queued' });
    await render();
    await choose('bar');
    expect(api).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Periksa hasil cetak sebelumnya' }),
    );
    await act(async () => confirm.mock.calls[0]![0].action());
    expect(api.mock.calls[1]![2]).toEqual({
      target: 'bar',
      itemIds: [],
      confirmDuplicate: true,
    });
    expect(api.mock.calls[1]![3]).not.toBe(api.mock.calls[0]![3]);
  });
  it('prevents a double tap while the request is pending', async () => {
    let finish!: (value: unknown) => void;
    api.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await render();
    await choose('customer');
    expect(container.querySelector('select')!.disabled).toBe(true);
    await choose('customer');
    expect(api).toHaveBeenCalledTimes(1);
    await act(async () => finish({ status: 'processing', reused: true }));
    expect(notify).toHaveBeenCalledWith(
      'Permintaan cetak sedang diproses: Struk pelanggan.',
      'info',
      undefined,
      { title: 'Status permintaan cetak', illustration: 'print-receipt' },
    );
  });
  it('offers only the production mode configured by the outlet', async () => {
    await render(['customer', 'staff']);
    expect(
      Array.from(container.querySelector('select')!.options).map(
        (o) => o.value,
      ),
    ).toEqual(['', 'customer', 'staff']);
    await render(['customer', 'bar', 'kitchen']);
    expect(
      Array.from(container.querySelector('select')!.options).map(
        (o) => o.value,
      ),
    ).toEqual(['', 'customer', 'bar', 'kitchen']);
  });
  it.each([
    ['drinks', ['customer', 'bar']],
    ['food', ['customer', 'kitchen']],
    ['unmapped', ['customer']],
  ] as const)(
    'hides empty production destinations for %s orders',
    async (_, targets) => {
      await render([...targets]);
      expect(
        Array.from(container.querySelector('select')!.options).map(
          (o) => o.value,
        ),
      ).toEqual(['', ...targets]);
    },
  );
});
