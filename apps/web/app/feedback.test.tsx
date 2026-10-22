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
  [...container.querySelectorAll('button')].find(
    (el) => el.textContent === text,
  )!;
const options = (action: () => Promise<unknown>) => ({
  title: 'Hapus akses?',
  description: 'Riwayat transaksi tetap tersimpan.',
  actionLabel: 'Hapus',
  successMessage: 'Akses dihapus.',
  action,
});

describe('feedback bersama', () => {
  it('menutup sukses setelah 6 detik tetapi mempertahankan error', async () => {
    await act(async () => feedback.notify('Tersimpan.'));
    expect(container.textContent).toContain('Tersimpan.');
    await act(async () => vi.advanceTimersByTime(6000));
    expect(container.querySelector('.toast')).toBeNull();
    await act(async () => feedback.notify('Koneksi terputus.', 'error'));
    await act(async () => vi.advanceTimersByTime(60000));
    expect(container.textContent).toContain('Koneksi terputus.');
  });
  it('Batal tidak menjalankan tindakan', async () => {
    const action = vi.fn().mockResolvedValue(undefined);
    await act(async () => feedback.confirm(options(action)));
    expect(
      container.querySelector('dialog')?.getAttribute('aria-describedby'),
    ).toBeTruthy();
    await act(async () => button('Batal').click());
    expect(action).not.toHaveBeenCalled();
    expect(container.querySelector('dialog')).toBeNull();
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
      container
        .querySelector('dialog')!
        .dispatchEvent(new Event('cancel', { cancelable: true })),
    );
    expect(container.querySelector('dialog')).not.toBeNull();
    await act(async () => finish());
    expect(container.querySelector('dialog')).toBeNull();
    expect(container.textContent).toContain('Akses dihapus.');
  });
  it('kegagalan tetap terlihat di dialog dan bisa dicoba lagi', async () => {
    const action = vi
      .fn()
      .mockRejectedValueOnce(new Error('Belum dapat disimpan.'))
      .mockResolvedValueOnce(undefined);
    await act(async () => feedback.confirm(options(action)));
    await act(async () => button('Hapus').click());
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'Belum dapat disimpan.',
    );
    expect(container.querySelector('.toast')).toBeNull();
    await act(async () => button('Hapus').click());
    expect(action).toHaveBeenCalledTimes(2);
    expect(container.querySelector('dialog')).toBeNull();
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
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Gagal.',
    );
    expect(container.querySelector('[role="status"]')?.textContent).toBe(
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
    expect(container.textContent).toContain('Data sudah tersimpan');
    await act(async () =>
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        ),
    );
    expect(submit).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(2);
    expect(container.textContent).toContain('Perubahan tersimpan.');
  });
});
