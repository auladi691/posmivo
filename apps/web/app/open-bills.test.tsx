// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OpenBills } from './open-bills';
import { openBillDuration } from './open-bill-duration';

const now = Date.parse('2026-10-30T13:00:00Z');
describe('durasi tagihan sejak pertama dibuka', () => {
  it.each([
    [0, 'Baru dibuka'],
    [1, '1 menit'],
    [59, '59 menit'],
    [60, '1 jam'],
    [127, '2 jam 7 mnt'],
    [1440, '1 hari'],
    [1560, '1 hari 2 jam'],
  ])('%i menit menjadi %s', (minutes, label) => {
    expect(
      openBillDuration(new Date(now - minutes * 60_000).toISOString(), now),
    ).toBe(label);
  });
  it('tidak menampilkan NaN atau durasi negatif ketika timestamp salah atau jam perangkat berbeda', () => {
    expect(openBillDuration('invalid', now)).toBe('Durasi belum tersedia');
    expect(openBillDuration(new Date(now + 60_000).toISOString(), now)).toBe(
      'Baru dibuka',
    );
  });
});

let container: HTMLDivElement, root: Root;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = true;
    },
  );
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.open = false;
  });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const order = {
  id: 'a',
  order_type: 'dine_in',
  table_number: '4',
  customer_name: 'Rina',
  guest_count: 2,
  item_count: 3,
  created_at: new Date(now - 60_000).toISOString(),
  paid_total: 30_000,
  grand_total: 60_000,
};

describe('tampilan tagihan aktif', () => {
  it('memperbarui lama terbuka tiap menit tanpa mengubah nominal atau memanggil tindakan pembayaran', async () => {
    const pay = vi.fn();
    await act(async () =>
      root.render(
        <OpenBills
          orders={[order]}
          loading={false}
          renderActions={() => <button onClick={pay}>Bayar</button>}
          onBrowse={() => {}}
        />,
      ),
    );
    expect(container.textContent).toContain('1 menit');
    expect(container.textContent).toContain('Sisa tagihan');
    expect(container.textContent).toContain('30.000');
    await act(async () => vi.advanceTimersByTime(60_000));
    expect(container.textContent).toContain('2 menit');
    expect(container.textContent).toContain('Sudah dibayar');
    expect(pay).not.toHaveBeenCalled();
  });
  it('tidak mereset durasi ketika data item tagihan dimuat ulang', async () => {
    const render = (items: number) =>
      root.render(
        <OpenBills
          orders={[{ ...order, item_count: items }]}
          loading={false}
          renderActions={() => null}
          onBrowse={() => {}}
        />,
      );
    await act(async () => render(3));
    await act(async () => vi.advanceTimersByTime(120_000));
    await act(async () => render(5));
    expect(container.textContent).toContain('3 menit');
    expect(container.textContent).toContain('5 item');
  });
  it('membedakan memuat, kegagalan dan daftar kosong serta menyediakan jalan kembali', async () => {
    const browse = vi.fn();
    const render = (loading: boolean, error?: string) =>
      root.render(
        <OpenBills
          orders={[]}
          loading={loading}
          error={error}
          renderActions={() => null}
          onBrowse={browse}
        />,
      );
    await act(async () => render(true));
    expect(container.querySelector('[role="status"]')).not.toBeNull();
    await act(async () => render(false, 'Data belum dapat dimuat.'));
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Data belum dapat dimuat.',
    );
    expect(container.textContent).not.toContain('Belum ada tagihan aktif');
    await act(async () => render(false));
    expect(container.textContent).toContain('Belum ada tagihan aktif');
    await act(async () =>
      (container.querySelector('button') as HTMLButtonElement).click(),
    );
    expect(browse).toHaveBeenCalledOnce();
  });
  it('meringkas sisa tagihan pada kartu dan membuka rincian menu', async () => {
    const orderWithItems = {
      ...order,
      subtotal: 50_000,
      tax_total: 5_000,
      discount_total: 5_000,
      discount_label: 'Diskon Member',
      grand_total: 50_000,
      items: [
        {
          id: 'i1',
          quantity: 2,
          product_name_snapshot: 'Kopi Susu Gula Aren',
          line_total: 36_000,
          modifiers: [{ name: 'Less Ice' }],
          note: 'Jangan manis-manis',
        },
        {
          id: 'i2',
          quantity: 1,
          product_name_snapshot: 'Croissant Cokelat',
          line_total: 14_000,
        },
        { id: 'i3', quantity: 1, product_name_snapshot: 'Air mineral', line_total: 0 },
      ],
    };
    const cancelFn = vi.fn();
    await act(async () =>
      root.render(
        <OpenBills
          orders={[orderWithItems]}
          loading={false}
          renderActions={(o, openDetail) => (
            <>
              <button onClick={openDetail}>Detail</button>
              <button>Bayar</button>
            </>
          )}
          renderDetailActions={(o, close) => (
            <button
              onClick={() => {
                cancelFn();
                close();
              }}
            >
              Batalkan
            </button>
          )}
          onBrowse={() => {}}
        />,
      ),
    );

    expect([...container.querySelectorAll('article section footer button')].map((button) => button.textContent)).toEqual(['Detail', 'Bayar']);
    expect(container.querySelector('article h3')?.textContent).toBe('Meja 4 · Rina');
    expect(container.querySelector('article strong')?.textContent).toContain('20.000');
    const preview = container.querySelector('article ul');
    expect(preview?.textContent).toContain('2× Kopi Susu Gula Aren · Less Ice');
    expect(preview?.textContent).toContain('1× Croissant Cokelat');
    expect(preview?.textContent).toContain('+1 lainnya');
    expect(preview?.textContent).not.toContain('Air mineral');

    // Dialog belum terbuka
    expect(container.querySelector('dialog')).toBeNull();

    // Klik tombol Detail untuk membuka modal popup
    const detailBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Detail',
    );
    expect(detailBtn).toBeTruthy();
    await act(async () => detailBtn!.click());

    // Dialog terbuka dengan rincian lengkap
    const dialog = container.querySelector('dialog');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain('Detail Meja 4');
    expect(dialog?.textContent).toContain('Kopi Susu Gula Aren');
    expect(dialog?.textContent).toContain('Less Ice');
    expect(dialog?.textContent).toContain('Jangan manis-manis');
    expect(dialog?.textContent).toContain('Diskon (Diskon Member)');
    expect(dialog?.textContent).toContain('Total tagihan');

    // Klik tombol batalkan di dalam modal detail
    const modalCancelBtn = Array.from(
      dialog!.querySelectorAll('button'),
    ).find((b) => b.textContent === 'Batalkan');
    expect(modalCancelBtn).toBeTruthy();
    await act(async () => modalCancelBtn!.click());
    expect(cancelFn).toHaveBeenCalledOnce();
  });
});

describe('filter jenis tagihan aktif', () => {
  it('memisahkan makan di sini dan bawa pulang dengan penanda yang benar', async () => {
    const takeaway = { ...order, id: 'b', order_type: 'takeaway', table_number: '', customer_name: 'Budi' };
    const takeaway2 = { ...takeaway, id: 'c', customer_name: '', order_number: 'TA-03' };
    await act(async () =>
      root.render(
        <OpenBills orders={[order, takeaway, takeaway2]} loading={false} renderActions={() => null} onBrowse={() => {}} />,
      ),
    );
    expect([...container.querySelectorAll('article h3')].map((h) => h.textContent)).toEqual(['Meja 4 · Rina', 'Budi', 'TA-03']);
    expect(container.textContent).not.toContain('Tanpa nama');
    const buttons = [...container.querySelectorAll<HTMLButtonElement>('[aria-label="Filter jenis tagihan"] button')];
    expect(buttons.map((b) => b.textContent)).toEqual(['Semua', 'Makan di sini', 'Take away']);
    const cards = () => [...container.querySelectorAll('article')].map((a) => a.getAttribute('data-type'));
    expect(cards()).toEqual(['dine_in', 'takeaway', 'takeaway']);
    await act(async () => buttons[2]!.click());
    expect(cards()).toEqual(['takeaway', 'takeaway']);
    expect(buttons[2]!.getAttribute('aria-pressed')).toBe('true');
    await act(async () => buttons[1]!.click());
    expect(cards()).toEqual(['dine_in']);
    expect(container.textContent).toContain('Makan di sini');
  });
});
