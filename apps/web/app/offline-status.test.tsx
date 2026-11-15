// @vitest-environment happy-dom
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { OfflineStatusControl } from './offline-status';
const mock = vi.hoisted(() => ({
  status: {
    supported: true,
    ready: true,
    online: true,
    pending: 0,
    review: 0,
    printIssues: 0,
    lastSync: '',
    message: '',
    blocked: false,
  },
  data: {
    offlineDeviceControls: true,
    canManageOffline: true,
    ready: true,
    released: false,
    releasing: false,
  },
  api: vi.fn(),
  confirm: vi.fn(),
  notify: vi.fn(),
}));
vi.mock('./native-offline', () => ({ useNativeOffline: () => mock.status }));
vi.mock('./lib', () => ({
  api: (...args: unknown[]) => mock.api(...args),
  date: String,
  rupiah: String,
}));
vi.mock('./feedback', () => ({
  useFeedback: () => ({ confirm: mock.confirm, notify: mock.notify }),
}));
vi.mock('./components', () => ({
  Modal: ({ children }: { children: ReactNode }) => (
    <div role="dialog">{children}</div>
  ),
}));
vi.mock('./ui-illustration', () => ({ Illustration: () => null }));
let container: HTMLDivElement, root: Root;
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  Object.assign(mock.status, {
    ready: true,
    online: true,
    message: '',
    blocked: false,
  });
  Object.assign(mock.data, {
    offlineDeviceControls: true,
    canManageOffline: true,
    ready: true,
    released: false,
    releasing: false,
  });
  mock.api.mockReset().mockImplementation(async () => mock.data);
  mock.confirm.mockReset();
  mock.notify.mockReset();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});
const button = (text: string) =>
  [...container.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === text,
  )!;
async function open() {
  await act(async () => {
    root.render(<OfflineStatusControl />);
  });
  await act(async () => {
    container.querySelector('button')!.click();
  });
}
describe('offline device controls', () => {
  it('confirms release and sends the native request only after approval', async () => {
    await open();
    await act(async () => button('Lepaskan offline').click());
    expect(mock.api).not.toHaveBeenCalledWith(
      '/offline/disconnect',
      'POST',
      {},
    );
    await act(async () => {
      await mock.confirm.mock.calls[0]![0].action();
    });
    expect(mock.api).toHaveBeenCalledWith('/offline/disconnect', 'POST', {});
  });
  it('offers reconnect for a released device and calls the explicit connect action', async () => {
    mock.status.ready = false;
    mock.data.ready = false;
    mock.data.released = true;
    await open();
    expect(button('Coba sinkronkan')).toBeUndefined();
    await act(async () => button('Hubungkan offline').click());
    expect(mock.api).toHaveBeenCalledWith('/offline/connect', 'POST', {});
  });
  it('hides management actions from a cashier and an older APK', async () => {
    mock.data.canManageOffline = false;
    await open();
    expect(button('Lepaskan offline')).toBeUndefined();
    mock.data.canManageOffline = true;
    mock.data.offlineDeviceControls = false;
    await act(async () => root.render(<OfflineStatusControl />));
    expect(button('Lepaskan offline')).toBeUndefined();
  });
  it('does not claim success when native release rejects', async () => {
    await open();
    await act(async () => button('Lepaskan offline').click());
    mock.api.mockRejectedValueOnce(Error('Masih ada transaksi tertunda'));
    await act(async () => {
      await expect(mock.confirm.mock.calls[0]![0].action()).rejects.toThrow(
        'transaksi tertunda',
      );
    });
    expect(container.textContent).toContain('Masih ada transaksi tertunda');
  });
  it('shows the actual binding error once instead of asking an online device for Wi-Fi', async () => {
    mock.status.ready = false;
    mock.status.message =
      'Mode offline outlet ini sudah terikat ke tablet lain.';
    await open();
    expect(container.textContent?.split(mock.status.message)).toHaveLength(2);
    expect(container.textContent).not.toContain('Hubungkan tablet ke Wi-Fi');
  });
  it('announces a repeated binding failure even when the panel already has the same message', async () => {
    mock.status.ready = false;
    mock.status.message =
      'Mode offline outlet ini sudah terikat ke tablet lain. Hubungi Pemilik.';
    await open();
    mock.api.mockRejectedValueOnce(Error(mock.status.message));
    await act(async () => button('Hubungkan offline').click());
    expect(mock.notify).toHaveBeenCalledWith(
      expect.stringContaining('Di perangkat lama'),
      'error',
      undefined,
      { title: 'Offline belum terhubung' },
    );
    expect(mock.notify).not.toHaveBeenCalledWith(
      expect.any(String),
      'success',
      expect.anything(),
      expect.anything(),
    );
  });
  it('announces success only after the native coordinator confirms readiness', async () => {
    mock.status.ready = false;
    await open();
    mock.api.mockResolvedValueOnce({ ready: true });
    await act(async () => button('Hubungkan offline').click());
    expect(mock.notify).toHaveBeenCalledWith(
      expect.any(String),
      'success',
      undefined,
      { title: 'Offline siap' },
    );
  });
  it('announces incomplete preparation as an error instead of success', async () => {
    mock.status.ready = false;
    await open();
    mock.api.mockResolvedValueOnce({ ready: false });
    await act(async () => button('Hubungkan offline').click());
    expect(mock.notify).toHaveBeenCalledWith(
      expect.stringContaining('belum selesai'),
      'error',
      undefined,
      { title: 'Offline belum terhubung' },
    );
  });

  it('shows Online separately from offline readiness and keeps a single network trigger', async () => {
    mock.status.ready = false;
    await open();
    const trigger =
      container.querySelector<HTMLButtonElement>('button.connection')!;
    expect(trigger.textContent).toBe('Online');
    expect(container.querySelectorAll('button.connection')).toHaveLength(1);
    expect(container.querySelector('[role="dialog"]')?.textContent).toContain(
      'Offline Belum Siap',
    );
  });
});
