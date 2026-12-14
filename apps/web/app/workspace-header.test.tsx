// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AccountControl,
  ConnectionInfoSheet,
  ConnectionStatus,
} from './workspace-header';
import { OutletPicker } from './components';
import {
  beginServerRequest,
  markServerChecking,
  finishServerRequest,
  serverSnapshot,
} from './server-connection';
import { api } from './lib';
let container: HTMLDivElement, root: Root;
const queue = { pending: 0, failed: 0, conflict: 0, total: 0 };
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-29T06:00:00Z'));
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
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
  finishServerRequest(beginServerRequest(), true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe('top bar tablet', () => {
  it('menunjukkan identitas dan outlet tanpa mengubah izin atau langsung keluar', async () => {
    const logout = vi.fn();
    await act(async () =>
      root.render(
        <AccountControl
          name="Aldi Cashier"
          role="Kasir"
          outlet="Posmivo Signature"
          onSignOut={logout}
        />,
      ),
    );
    expect(container.querySelector('.accountIdentity')?.textContent).toBe(
      'Aldi Kasir',
    );
    expect(
      container.querySelector('.accountControl .sr-only')?.textContent,
    ).toBe('Akun aktif: Aldi Cashier');
    await act(async () =>
      (container.querySelector('.accountControl') as HTMLButtonElement).click(),
    );
    expect(container.querySelector('dialog')?.textContent).toContain(
      'Posmivo Signature',
    );
    expect(container.querySelector('dialog')?.textContent).toContain(
      'Aldi Cashier',
    );
    expect(container.querySelector('dialog')?.textContent).toContain('Kasir');
    expect(logout).not.toHaveBeenCalled();
    await act(async () =>
      Array.from(container.querySelectorAll<HTMLButtonElement>('.accountActions button'))
        .find((button) => button.textContent === 'Keluar')!
        .click(),
    );
    expect(logout).toHaveBeenCalledTimes(1);
    expect(container.querySelector('dialog')).toBeNull();
  });

  it('menampilkan HP sebagai identitas login, email opsional, dan melarang menghapus satu-satunya identifier', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ displayName: 'Sari', email: null, phone: '6281234567890' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetcher);
    const onSaved = vi.fn();

    await act(async () =>
      root.render(
        <AccountControl
          name="Sari"
          role="Pemilik"
          outlet="Kedai Sari"
          phone="6281234567890"
          email={null}
          onSignOut={vi.fn()}
          onProfileSaved={onSaved}
        />,
      ),
    );
    await act(async () =>
      (container.querySelector('.accountControl') as HTMLButtonElement).click(),
    );
    const dialog = container.querySelector('dialog')!;
    expect(dialog.textContent).toContain('Nomor WhatsApp (login)');
    expect(dialog.textContent).toContain('6281234567890');
    expect(dialog.textContent).toContain('Email (opsional)');
    expect(dialog.textContent).toContain('Belum diisi');

    await act(async () =>
      Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'))
        .find((b) => b.textContent === 'Ubah profil')!
        .click(),
    );

    const phoneInput = dialog.querySelector<HTMLInputElement>('input[type="tel"]')!;
    const setInputValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )!.set!;
    await act(async () => {
      setInputValue.call(phoneInput, '');
      phoneInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      dialog
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(dialog.querySelector('[role="alert"]')?.textContent).toContain(
      'Sisakan minimal satu nomor WhatsApp atau email',
    );
    expect(fetcher).not.toHaveBeenCalled();

    await act(async () => {
      setInputValue.call(phoneInput, '081234567890');
      phoneInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      dialog
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(fetcher).toHaveBeenCalledWith(
      '/api/auth/me',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({
          displayName: 'Sari',
          email: null,
          phone: '081234567890',
          avatarUrl: '',
        }),
      }),
    );
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('memungkinkan akun email lama mengubah profil tanpa nomor HP', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          displayName: 'Pemilik Lama Edit',
          email: 'lama@posmivo.test',
          phone: null,
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetcher);
    const onSaved = vi.fn();

    await act(async () =>
      root.render(
        <AccountControl
          name="Pemilik Lama"
          role="Pemilik"
          outlet="Outlet Lama"
          email="lama@posmivo.test"
          phone={null}
          onSignOut={vi.fn()}
          onProfileSaved={onSaved}
        />,
      ),
    );
    await act(async () =>
      (container.querySelector('.accountControl') as HTMLButtonElement).click(),
    );
    const dialog = container.querySelector('dialog')!;
    await act(async () =>
      Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'))
        .find((b) => b.textContent === 'Ubah profil')!
        .click(),
    );

    const nameInput = dialog.querySelectorAll<HTMLInputElement>(
      '.accountProfileForm input:not([type="file"])',
    )[0]!;
    const setInputValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )!.set!;
    await act(async () => {
      setInputValue.call(nameInput, 'Pemilik Lama Edit');
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      dialog
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(fetcher).toHaveBeenCalledWith(
      '/api/auth/me',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({
          displayName: 'Pemilik Lama Edit',
          email: 'lama@posmivo.test',
          phone: null,
          avatarUrl: '',
        }),
      }),
    );
    expect(onSaved).toHaveBeenCalledTimes(1);
  });
  it('menampilkan kegagalan API lalu pulih, sementara 403 tetap dianggap server tersambung', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await act(async () =>
      root.render(<ConnectionStatus online queue={queue} />),
    );
    fetcher.mockRejectedValueOnce(new TypeError('network'));
    await act(async () => {
      await expect(api('/dashboard')).rejects.toThrow('Tidak dapat terhubung');
    });
    expect(container.textContent).toContain('Server terputus');
    fetcher.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Tidak diizinkan' }), {
        status: 403,
      }),
    );
    await act(async () => {
      await expect(api('/dashboard')).rejects.toThrow('Tidak diizinkan');
    });
    expect(container.textContent).toContain('Online');
    expect(serverSnapshot().state).toBe('connected');
    await act(async () =>
      root.render(<ConnectionStatus online={false} queue={queue} />),
    );
    expect(container.textContent).toContain('Offline');
  });
  it('tidak menambah health request ketika permintaan operasional masih berhasil', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await act(async () =>
      root.render(<ConnectionStatus online queue={queue} />),
    );
    for (let i = 0; i < 12; i++) {
      await act(async () => {
        finishServerRequest(beginServerRequest(), true);
        await vi.advanceTimersByTimeAsync(10_000);
      });
    }
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('memeriksa kesiapan database saat idle dan memulihkan koneksi setelah gagal', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ status: 'ready' })));
    vi.stubGlobal('fetch', fetcher);
    await act(async () =>
      root.render(<ConnectionStatus online queue={queue} />),
    );
    await act(async () => {
      finishServerRequest(beginServerRequest(), false);
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0]).toBe('/api/ready');
    expect(container.textContent).toContain('Online');
  });
  it('keeps the healthy network visible and opens its detail dialog', async () => {
    await act(async () =>
      root.render(<ConnectionStatus online queue={queue} />),
    );
    const trigger =
      container.querySelector<HTMLButtonElement>('button.connection')!;
    expect(trigger.textContent).toContain('Online');
    expect(container.querySelectorAll('.connection')).toHaveLength(1);
    await act(async () => trigger.click());
    expect(
      container.querySelector('.topbarPopover')?.textContent,
    ).toContain('Data perangkat ini');
    expect(
      container.querySelector('.topbarPopover')?.textContent,
    ).toContain('Pesanan menunggu');
  });
  it('does not treat a successful local offline response as a failed server request', async () => {
    window.__posmivoNative = { version: '0.3.6', offline: true };
    window.__posmivoOfflineApi = async () => ({
      status: 200,
      data: { items: [] },
      offline: true,
    });
    try {
      finishServerRequest(beginServerRequest(), true);
      await api('/catalog');
      expect(serverSnapshot().state).toBe('connected');
    } finally {
      delete window.__posmivoNative;
      delete window.__posmivoOfflineApi;
    }
  });

  it('shows the checking state without claiming the device is already online', async () => {
    markServerChecking(beginServerRequest());
    await act(async () =>
      root.render(<ConnectionStatus online queue={queue} />),
    );
    expect(container.querySelector('button.connection')?.textContent).toContain(
      'Menghubungkan…',
    );
  });

  it('opens ConnectionInfoSheet on mobile outside hidden desktop topbar and runs speed test', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ status: 'ready' })));
    vi.stubGlobal('fetch', fetcher);
    const onClose = vi.fn();
    await act(async () =>
      root.render(
        <ConnectionInfoSheet open onClose={onClose} online queue={queue} />,
      ),
    );
    const dialog = document.body.querySelector('dialog');
    expect(dialog?.open).toBe(true);
    expect(dialog?.textContent).toContain('Data perangkat ini');
    const testBtn = dialog?.querySelector<HTMLButtonElement>('.networkTestBtn');
    expect(testBtn?.textContent?.trim()).toBe('Tes');
    await act(async () => {
      testBtn?.click();
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledWith(
      '/api/ready',
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('renders OutletPicker as a static badge when only one outlet exists, and interactive listbox when multiple exist', async () => {
    const onChange = vi.fn().mockResolvedValue(undefined);
    await act(async () =>
      root.render(
        <OutletPicker
          outlets={[{ id: 'o1', name: 'Cila Store' }]}
          value="o1"
          onChange={onChange}
        />,
      ),
    );
    expect(container.querySelector('button.outletTrigger')).toBeNull();
    expect(container.querySelector('.outletTrigger.isStatic')?.textContent).toContain(
      'Cila Store',
    );

    await act(async () =>
      root.render(
        <OutletPicker
          outlets={[
            { id: 'o1', name: 'Cila Store' },
            { id: 'o2', name: 'Cabang Dua Kawasan Perdagangan Jakarta Barat', code: 'CABANGDUAJAKARTABARAT123456789' },
          ]}
          value="o1"
          onChange={onChange}
        />,
      ),
    );
    const trigger = container.querySelector<HTMLButtonElement>(
      'button.outletTrigger',
    );
    expect(trigger).not.toBeNull();
    await act(async () => trigger?.click());
    const [active, inactive] = container.querySelectorAll<HTMLButtonElement>('[role="option"]');
    expect(document.activeElement).toBe(active);
    expect(active!.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(inactive!.getAttribute('aria-selected')).toBe('false');
    expect(inactive!.querySelector('svg')).toBeNull();
    expect(inactive!.querySelector('.outletOptionCopy span')?.textContent).toBe('Cabang Dua Kawasan Perdagangan Jakarta Barat');
    expect(inactive!.querySelector('small')?.textContent).toBe('CABANGDUAJAKARTABARAT123456789');
    act(() => {
      active!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    expect(document.activeElement).toBe(inactive);
    expect(onChange).not.toHaveBeenCalled();
    await act(async () => inactive!.click());
    expect(onChange).toHaveBeenCalledWith('o2');
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });
});
