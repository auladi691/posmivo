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
