// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './lib';
import { UpgradePanel, invoiceLabels } from './upgrade-panel';

vi.mock('./lib', () => ({
  api: vi.fn(),
  rupiah: (n: number) => `Rp${Number(n).toLocaleString('id-ID')}`,
}));
vi.mock('./image-upload', () => ({
  compressImageFile: vi.fn(async () => ({
    dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    width: 100,
    height: 100,
    originalBytes: 100,
    compressedBytes: 90,
  })),
}));

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('UpgradePanel QRIS dan screenshot bukti bayar', () => {
  it.each(['free', 'pro', 'custom'])('memasang satu banner %s sesuai data tagihan', async (pkg) => {
    vi.mocked(api).mockResolvedValueOnce({
      subscription: { package: pkg, activeUntil: '2030-06-30T00:00:00Z', outletLimit: 3 },
      invoices: [],
    });
    await act(async () => { root.render(<UpgradePanel />); });
    const cards = container.querySelectorAll('[aria-label="Paket langganan"]');
    expect(cards).toHaveLength(1);
    expect(cards[0]?.getAttribute('data-tier')).toBe(pkg);
    expect(container.textContent).not.toMatch(/Paket saat ini|Free Rp0/);
    if (pkg !== 'free') expect(container.textContent).toContain('Kuota 3 outlet');
  });

  it.each(['custom', 'starter', 'bisnis'])('tidak menawarkan tagihan Pro untuk paket aktif %s', async (pkg) => {
    vi.mocked(api).mockResolvedValueOnce({ subscription: { package: pkg, activeUntil: '2099-01-01T00:00:00Z' }, invoices: [] });
    await act(async () => root.render(<UpgradePanel />));
    expect(container.textContent).not.toMatch(/Upgrade ke Pro|Jumlah outlet Pro|Buat tagihan Pro/);
    expect(container.textContent).toContain(pkg === 'custom' ? 'Kelola paket Custom' : 'setelah masa aktif');
    if (pkg === 'custom') expect(container.querySelector('a[href^="https://wa.me/"]')?.textContent).toContain('Konsultasi paket Custom');
  });

  it.each(['starter', 'bisnis'])('mengizinkan upgrade setelah %s kedaluwarsa', async (pkg) => {
    vi.mocked(api).mockResolvedValueOnce({ subscription: { package: pkg, activeUntil: '2020-01-01T00:00:00Z' }, invoices: [] });
    await act(async () => root.render(<UpgradePanel />));
    expect(container.textContent).toContain('Buat tagihan Pro');
  });

  it('menampilkan perpanjangan Pro tanpa menyebut Free', async () => {
    const data = { subscription: { package: 'pro', activeUntil: '2099-01-01T00:00:00Z' }, invoices: [] };
    vi.mocked(api).mockResolvedValueOnce(data).mockResolvedValueOnce({}).mockResolvedValueOnce(data);
    await act(async () => root.render(<UpgradePanel />));
    expect(container.textContent).toContain('Perpanjang paket Pro');
    await act(async () => [...container.querySelectorAll('button')].find(b => b.textContent?.includes('Buat tagihan Pro'))!.click());
    expect(container.textContent).toContain('Tagihan Pro berlaku 24 jam');
    expect(container.textContent).not.toContain('Paket Free');
  });

  it('memuat ulang tagihan sebelum membuka aksi bayar dan memakai WhatsApp bantuan untuk Custom', async () => {
    vi.mocked(api).mockRejectedValueOnce(new Error('Koneksi terputus.')).mockResolvedValueOnce({
      subscription: { package: 'free' },
      proMonthlyPricePerOutlet: 49000,
      invoices: [],
    });
    const button = (name: string) => [...container.querySelectorAll('button')].find((el) => el.textContent === name);
    await act(async () => { root.render(<UpgradePanel />); });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Koneksi terputus.');
    expect(button('Buat tagihan Pro (24 jam)')).toBeUndefined();
    await act(async () => button('Muat ulang tagihan')?.click());
    await act(async () => button('2 outlet')?.click());
    expect(button('2 outlet')?.getAttribute('aria-pressed')).toBe('true');
    expect(button('1 outlet')?.getAttribute('aria-pressed')).toBe('false');
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Rp98.000');
    const contact = new URL(container.querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]')!.href);
    expect(contact.pathname).toBe('/62895364463252');
    expect(contact.searchParams.get('text')).toBe('Halo Posmivo, saya ingin konsultasi paket Custom.');
  });

  it('menampilkan gambar QRIS, menghilangkan input nomor referensi, dan mengirim screenshot + catatan opsional ke /proof', async () => {
    const sampleQris = 'data:image/png;base64,QRISDATA';
    const sampleProof = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    vi.mocked(api)
      .mockResolvedValueOnce({
        subscription: { package: 'free', outletLimit: 1 },
        proMonthlyPricePerOutlet: 49000,
        maxProOutlets: 3,
        proQrisImageUrl: sampleQris,
        proQrisLabel: 'QRIS Posmivo Official',
        invoices: [
          {
            id: 'inv-1',
            package: 'pro',
            outletLimit: 2,
            amount: 98000,
            status: 'pending',
            expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
            createdAt: new Date().toISOString(),
          },
        ],
      })
      .mockRejectedValueOnce(new Error('Koneksi terputus. Coba lagi.'))
      .mockResolvedValueOnce({
        id: 'inv-1',
        status: 'submitted',
        proofImageUrl: sampleProof,
        transferNote: 'Bayar via BCA',
        late: false,
      })
      .mockResolvedValueOnce({
        subscription: { package: 'free', outletLimit: 1 },
        proMonthlyPricePerOutlet: 49000,
        maxProOutlets: 3,
        proQrisImageUrl: sampleQris,
        proQrisLabel: 'QRIS Posmivo Official',
        invoices: [
          {
            id: 'inv-1',
            package: 'pro',
            outletLimit: 2,
            amount: 98000,
            status: 'submitted',
            proofImageUrl: sampleProof,
            transferNote: 'Bayar via BCA',
            expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
            createdAt: new Date().toISOString(),
          },
        ],
      });

    await act(async () => {
      root.render(<UpgradePanel />);
    });

    expect(container.textContent).not.toContain('Nomor referensi transfer');
    expect(container.textContent).toContain('Scan QRIS untuk membayar');
    expect(container.textContent).toContain('QRIS Posmivo Official');
    const qrisImg = container.querySelector<HTMLImageElement>('img[alt="QRIS Posmivo Official"]');
    expect(qrisImg?.src).toBe(sampleQris);

    const submitBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Kirim bukti bayar',
    )!;
    expect(submitBtn.disabled).toBe(true);

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(['abc'], 'bukti.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    await act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const noteInput = container.querySelector<HTMLInputElement>('input[placeholder*="opsional"]')!;
    const setVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      setVal.call(noteInput, 'Bayar via BCA');
      noteInput.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const findButton = (name: string) => [...container.querySelectorAll('button')].find(b => b.textContent === name)!;
    await act(async () => findButton('Batalkan tagihan').click());
    expect(container.textContent).toContain('Batalkan tagihan Pro ini?');
    await act(async () => findButton('Pertahankan tagihan').click());
    expect(api).toHaveBeenCalledTimes(1);
    expect(noteInput.value).toBe('Bayar via BCA');
    expect(container.querySelector<HTMLImageElement>('img[alt="Pratinjau screenshot bukti bayar"]')?.src).toBe(sampleProof);
    expect(submitBtn.disabled).toBe(false);
    await act(async () => {
      submitBtn.click();
    });

    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Koneksi terputus. Coba lagi.');
    expect(noteInput.value).toBe('Bayar via BCA');
    expect(submitBtn.disabled).toBe(false);
    await act(async () => submitBtn.click());
    expect(vi.mocked(api)).toHaveBeenCalledWith('/billing/upgrade/invoices/inv-1/proof', 'POST', {
      proofImageUrl: sampleProof,
      transferNote: 'Bayar via BCA',
    });
    expect(container.textContent).toContain('Bukti bayar QRIS sudah dikirim.');
  });
});

describe('invoiceLabels', () => {
  it('memberi label Indonesia untuk setiap status tagihan upgrade (dipakai juga di detail klien /platform)', () => {
    for (const status of ['pending', 'submitted', 'approved', 'rejected', 'cancelled', 'expired']) {
      expect(invoiceLabels[status]?.label).toBeTruthy();
      expect(invoiceLabels[status]?.label).not.toBe(status);
    }
  });
});
