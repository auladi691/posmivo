// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FeedbackProvider, Notice, useFeedback } from './feedback';
import { Form } from './page';

let container: HTMLDivElement;
let root: Root;
let feedback: ReturnType<typeof useFeedback>;

function Probe() {
  feedback = useFeedback();
  return null;
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  // happy-dom does not manage the browser's native dialog top layer.
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = true;
    },
  );
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = false;
    },
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () =>
    root.render(
      <FeedbackProvider>
        <Probe />
      </FeedbackProvider>,
    ),
  );
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const button = (text: string) =>
  [...document.body.querySelectorAll('button')].find(
    (el) => el.textContent?.trim() === text,
  )!;

const options = (action: () => Promise<unknown>) => ({
  title: 'Hapus akses?',
  description: 'Riwayat transaksi tetap tersimpan.',
  actionLabel: 'Hapus',
  successMessage: 'Akses dihapus.',
  action,
});

describe('feedback terpusat popup dialog', () => {
  it('mengantre hasil, menggabungkan pesan identik, dan menutup hanya satu popup pada Back', async () => {
    await act(async () => { feedback.notify('Satu', 'info'); feedback.notify('Satu', 'info'); feedback.notify('Dua', 'info'); });
    expect(document.body.textContent).toContain('Satu');
    expect(document.body.textContent).not.toContain('Dua');
    const back = new Event('pos:overlay-back', { cancelable: true });
    await act(async () => { window.dispatchEvent(back); });
    expect(back.defaultPrevented).toBe(true);
    expect(document.body.textContent).not.toContain('Satu');
    expect(document.body.textContent).toContain('Dua');
    expect(document.body.querySelectorAll('dialog.feedbackPopupDialog')).toHaveLength(1);
    await act(async () => button('Mengerti').click());
    expect(document.body.querySelector('dialog.feedbackPopupDialog')).toBeNull();
  });

  it('membuang hasil konfirmasi lama setelah akun atau outlet berganti', async () => {
    let finish!: () => void;
    await act(async () => feedback.confirm(options(() => new Promise<void>((resolve) => { finish = resolve; }))));
    await act(async () => button('Hapus').click());
    const back = new Event('pos:overlay-back', { cancelable: true });
    await act(async () => { window.dispatchEvent(back); });
    expect(back.defaultPrevented).toBe(true);
    expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();
    await act(async () => { window.dispatchEvent(new Event('pos:feedback-reset')); feedback.notify('Outlet baru', 'info'); });
    await act(async () => finish());
    expect(document.body.textContent).toContain('Outlet baru');
    expect(document.body.textContent).not.toContain('Akses dihapus.');
  });

  it('mengirim sukses rutin sebagai toast non-blokir, error tetap popup modal', async () => {
    await act(async () => feedback.notify('Tersimpan.'));
    expect(document.body.textContent).toContain('Tersimpan.');
    // Sukses tidak lagi memakai <dialog> modal yang memblokir navigasi.
    expect(document.body.querySelector('dialog.feedbackPopupDialog')).toBeNull();
    expect(document.body.querySelector('.v8-toast-region')).not.toBeNull();

    await act(async () => feedback.notify('Koneksi terputus.', 'error'));
    expect(
      document.body.querySelector('dialog.feedbackPopupDialog'),
    ).not.toBeNull();
  });

  it('toast sukses menghilang sendiri setelah durasi berlalu', async () => {
    await act(async () => feedback.notify('Tersimpan.'));
    expect(document.body.textContent).toContain('Tersimpan.');
    await act(async () => vi.advanceTimersByTime(10000));
    expect(document.body.textContent).not.toContain('Tersimpan.');
  });

  it('menampilkan popup error dan menutup saat tombol Tutup diklik', async () => {
    await act(async () => feedback.notify('Koneksi terputus.', 'error'));
    expect(document.body.textContent).toContain('Koneksi terputus.');
    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain('Koneksi terputus.');
    const tutupBtn = button('Tutup');
    expect(tutupBtn).toBeDefined();

    await act(async () => tutupBtn.click());
    expect(document.body.querySelector('.feedbackPopupDialog')).toBeNull();
  });

  it('Batal tidak menjalankan tindakan konfirmasi', async () => {
    const action = vi.fn().mockResolvedValue(undefined);
    await act(async () => feedback.confirm(options(action)));
    expect(
      document.body.querySelector('.confirmationDialog')?.getAttribute('aria-describedby'),
    ).toBeTruthy();
    await act(async () => button('Batal').click());
    expect(action).not.toHaveBeenCalled();
    expect(document.body.querySelector('.confirmationDialog')).toBeNull();
  });

  it('menahan klik ganda dan Escape selama diproses', async () => {
    let finish!: () => void;
    const action = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    await act(async () => feedback.confirm(options(action)));
    await act(async () => {
      button('Hapus').click();
      button('Hapus').click();
    });
    expect(action).toHaveBeenCalledTimes(1);
    expect(button('Memproses…').disabled).toBe(true);
    await act(async () =>
      document.body
        .querySelector('.confirmationDialog')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })),
    );
    expect(document.body.querySelector('.confirmationDialog')).not.toBeNull();
    await act(async () => finish());
    expect(document.body.querySelector('.confirmationDialog')).toBeNull();
    expect(document.body.textContent).toContain('Akses dihapus.');
  });

  it('kegagalan tetap terlihat di dialog dan bisa dicoba lagi', async () => {
    const action = vi
      .fn()
      .mockRejectedValueOnce(new Error('Belum dapat disimpan.'))
      .mockResolvedValueOnce(undefined);
    await act(async () => feedback.confirm(options(action)));
    await act(async () => button('Hapus').click());
    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain(
      'Belum dapat disimpan.',
    );
    await act(async () => button('Hapus').click());
    expect(action).toHaveBeenCalledTimes(2);
    expect(document.body.querySelector('.confirmationDialog')).toBeNull();
  });

  it('pemberitahuan memiliki semantik status atau alert', async () => {
    await act(async () =>
      root.render(
        <>
          <Notice>Gagal.</Notice>
          <Notice tone="success">Selesai.</Notice>
        </>,
      ),
    );
    expect(document.body.querySelector('[role="alert"]')?.textContent).toBe(
      'Gagal.',
    );
    expect(document.body.querySelector('[role="status"]')?.textContent).toBe(
      'Selesai.',
    );
  });

  it('tidak menyimpan dua kali ketika pembaruan tampilan gagal', async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const onDone = vi
      .fn()
      .mockRejectedValueOnce(new Error('Refresh failed'))
      .mockResolvedValueOnce(undefined);
    await act(async () =>
      root.render(
        <FeedbackProvider>
          <Form submit={submit} onDone={onDone}>
            <input name="name" defaultValue="Kopi" />
          </Form>
        </FeedbackProvider>,
      ),
    );
    await act(async () =>
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        ),
    );
    expect(document.body.textContent).toContain('Data sudah tersimpan');
    await act(async () => button('Tutup').click());
    await act(async () =>
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        ),
    );
    expect(submit).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(2);
    expect(document.body.textContent).toContain('Perubahan tersimpan.');
  });
});
