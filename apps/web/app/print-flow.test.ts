import { describe, expect, it, vi } from 'vitest';
import {
  buildPrintUrl,
  closePrintWindows,
  deliverPrintWindows,
  reservePrintWindows,
} from './print-flow';

describe('alur cetak dua tujuan', () => {
  it('membuat tautan struk pelanggan', () => {
    expect(buildPrintUrl('order-1', 'customer', { auto: true })).toBe(
      '/receipt/order-1?view=customer&autoprint=1',
    );
  });

  it('membatasi tiket staf ke item yang baru dikirim', () => {
    expect(
      buildPrintUrl('order-1', 'staff', {
        auto: true,
        itemIds: ['item-1', 'item-2'],
      }),
    ).toBe('/receipt/order-1?view=staff&autoprint=1&items=item-1%2Citem-2');
  });

  it('mengirim setiap tujuan ke jendela yang sudah dipesan', () => {
    const first = {
      location: { href: '' },
      close: vi.fn(),
    } as unknown as Window;
    const second = {
      location: { href: '' },
      close: vi.fn(),
    } as unknown as Window;
    const openWindow = vi
      .fn()
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);
    const reserved = reservePrintWindows(['customer', 'staff'], openWindow);

    expect(deliverPrintWindows(reserved, 'order-1', ['item-1'])).toEqual([]);
    expect(first.location.href).toBe(
      '/receipt/order-1?view=customer&autoprint=1',
    );
    expect(second.location.href).toBe(
      '/receipt/order-1?view=staff&autoprint=1&items=item-1',
    );
  });

  it('melaporkan tujuan yang diblokir browser dan menutup sisanya saat gagal', () => {
    const popup = {
      location: { href: '' },
      close: vi.fn(),
    } as unknown as Window;
    const reserved = [
      { target: 'customer' as const, popup: null },
      { target: 'staff' as const, popup },
    ];

    expect(deliverPrintWindows(reserved, 'order-1')).toEqual(['customer']);
    closePrintWindows(reserved);
    expect(popup.close).toHaveBeenCalledOnce();
  });
});
