import { describe, expect, it } from 'vitest';
import { receiptWhatsappText, shiftWhatsappText, whatsappUrl } from './whatsapp-share';

describe('whatsapp-share (wa.me, tanpa API)', () => {
  it('membuat tautan wa.me dengan nomor dinormalisasi dan teks ter-encode', () => {
    expect(whatsappUrl('Halo & terima kasih')).toBe('https://wa.me/?text=Halo%20%26%20terima%20kasih');
    expect(whatsappUrl('Hai')).toBe('https://wa.me/?text=Hai');
  });

  it('menyusun struk dengan item, total, dan metode bayar', () => {
    const text = receiptWhatsappText(
      { order_number: 'K-1', grand_total: 44000, discount_total: 0, service_total: 0, tax_total: 4000 },
      [{ quantity: 2, product_name_snapshot: 'Kopi Susu', line_total: 40000 }],
      [{ method: 'cash', amount: 44000 }],
      'Kedai Contoh',
    );
    expect(text).toContain('Struk Kedai Contoh');
    expect(text).toContain('2 × Kopi Susu');
    expect(text).toMatch(/Pajak\s+Rp/);
    expect(text).toMatch(/Total\s+Rp\s?44\.000/);
  });

  it('menghitung selisih kas shift yang sudah ditutup', () => {
    const text = shiftWhatsappText({
      shift: { outlet_name: 'Outlet Utama', display_name: 'Rina', opened_at: '2026-12-11T01:00:00Z', closed_at: '2026-12-11T10:00:00Z', opening_cash: 100000 },
      summary: { paidTotal: 250000, paidOrders: 12, expectedCash: 300000, actualCash: 295000 },
      payments: [{ method: 'cash', total: 200000 }],
    });
    expect(text).toContain('Ringkasan shift Outlet Utama');
    expect(text).toContain('12 transaksi');
    expect(text).toMatch(/Selisih: -Rp\s?5\.000/);
  });
});
