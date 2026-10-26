import { describe, expect, it } from 'vitest';
import { buildEscPosDocument } from './escpos';

describe('dokumen ESC/POS', () => {
  it('membuat tiket staf hanya untuk item yang ditugaskan', () => {
    const bytes = buildEscPosDocument({
      target: 'staff',
      paperWidth: 80,
      job: {
        kind: 'ticket',
        payload: { itemIds: ['item-2'], title: 'TIKET BARISTA' },
      },
      receipt: {
        order: {
          order_number: 'K-001',
          created_at: '2026-10-25T00:00:00.000Z',
          order_type: 'takeaway',
          note: '',
          receipt_settings: {},
        },
        items: [
          { id: 'item-1', quantity: 1, product_name_snapshot: 'Americano' },
          {
            id: 'item-2',
            quantity: 2,
            product_name_snapshot: 'Blue Lemonade',
            note: 'Es sedikit',
            modifiers: [],
          },
        ],
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('Blue Lemonade');
    expect(text).toContain('CATATAN: Es sedikit');
    expect(text).not.toContain('Americano');
  });

  it('mencetak seluruh tender pembayaran campuran pada struk pelanggan', () => {
    const bytes = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: { kind: 'receipt', payload: {} },
      receipt: {
        order: {
          order_number: 'K-002',
          created_at: '2026-10-25T00:00:00.000Z',
          order_type: 'takeaway',
          subtotal: 100_000,
          discount_total: 0,
          service_total: 0,
          tax_total: 0,
          grand_total: 100_000,
          receipt_settings: { name: 'HALMIT', receiptFooter: 'Terima kasih.' },
          outlet_name: 'Halmit Coffee & Resto',
        },
        items: [
          {
            id: 'item-1',
            quantity: 1,
            product_name_snapshot: 'Paket kopi',
            line_total: 100_000,
            modifiers: [],
          },
        ],
        payments: [
          { method: 'cash', amount: 40_000, tendered: 50_000 },
          {
            method: 'qris_static',
            provider_name: 'QRIS GoPay',
            amount: 60_000,
            tendered: 60_000,
          },
        ],
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('Tunai diterima');
    expect(text).toContain('QRIS GoPay diterima');
    expect(text).toContain('Kembalian');
    expect(text).toContain('Rp 10.000');
  });

  it('membuat dokumen tes printer lengkap dengan header dan status siap', () => {
    const bytes = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: {
        kind: 'test',
        payload: {
          message: 'Tes koneksi printer struk',
          createdAt: '2026-10-26T14:00:00.000Z',
        },
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('HALMIT POS');
    expect(text).toContain('PRINTER PELANGGAN');
    expect(text).toContain('Tes koneksi printer struk');
    expect(text).toContain('Printer siap digunakan.');
  });

  it('menambahkan pemotong kertas (paper cut) pada kertas 80 mm', () => {
    const bytes80 = buildEscPosDocument({
      target: 'staff',
      paperWidth: 80,
      job: { kind: 'test', payload: {} },
    });
    // GS V 66 0 (29, 86, 66, 0) is the partial cut command
    expect(bytes80.slice(-4)).toEqual([29, 86, 66, 0]);

    const bytes58 = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: { kind: 'test', payload: {} },
    });
    // 58 mm does not have auto-cutter command
    expect(bytes58.slice(-4)).not.toEqual([29, 86, 66, 0]);
  });

  it('mencetak informasi meja dan tamu untuk pesanan dine-in', () => {
    const bytes = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: { kind: 'receipt', payload: {} },
      receipt: {
        order: {
          order_number: 'D-014',
          created_at: '2026-10-26T14:30:00.000Z',
          order_type: 'dine_in',
          table_number: '07',
          guest_count: 4,
          subtotal: 50_000,
          grand_total: 50_000,
          receipt_settings: { name: 'HALMIT' },
        },
        items: [
          {
            id: 'item-1',
            quantity: 2,
            product_name_snapshot: 'Kopi Susu Halmit',
            line_total: 50_000,
            modifiers: [],
          },
        ],
        payments: [{ method: 'cash', amount: 50_000, tendered: 50_000 }],
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('MEJA 07 / 4 TAMU');
  });
});
