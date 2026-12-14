// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Settings, Team } from './settings';
import { FeedbackProvider } from './feedback';

const deviceRows = vi.hoisted(() => ({
  rows: [] as Record<string, any>[],
  removed: [] as Record<string, any>[],
  agents: [] as Record<string, any>[],
}));
const calls = vi.hoisted(() => ({
  api: vi.fn(),
  read: vi.fn(),
  refresh: vi.fn(),
  changed: vi.fn(),
  subscriptionPackage: undefined as string | undefined,
}));
vi.mock('./lib', async () => ({
  ...(await vi.importActual<typeof import('./lib')>('./lib')),
  api: calls.api,
}));
vi.mock('./store-workspace', async () => ({
  ...(await vi.importActual<typeof import('./store-workspace')>('./store-workspace')),
  useData: calls.read,
  useApp: () => ({
    me: {
      user: {
        role: 'owner',
        outletId: 'outlet',
        ...(calls.subscriptionPackage
          ? { subscription: { package: calls.subscriptionPackage } }
          : {}),
      },
      outlets: [],
    },
    can: () => true,
    refresh: calls.refresh,
    changed: calls.changed,
  }),
}));

let container: HTMLDivElement;
let root: Root;
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.clearAllMocks();
  calls.subscriptionPackage = undefined;
  deviceRows.rows = [];
  deviceRows.removed = [];
  deviceRows.agents = [];
  calls.api.mockResolvedValue({});
  calls.refresh.mockResolvedValue(undefined);
  calls.read.mockImplementation((path: string) => ({
    data:
      path === '/settings'
        ? {
            settings: {
              name: 'Kedai uji',
              staffTicketTitle: 'JUDUL LAMA',
              productionPrintMode: 'combined',
              taxPercent: 0,
              servicePercent: 0,
              tableCount: 50,
              accentColor: '#294b38',
              qrisLabel: 'QRIS utama',
              discountPresets: [],
            },
            flags: [],
          }
        : path === '/devices'
          ? { devices: deviceRows.rows, removedDevices: deviceRows.removed }
          : path === '/print-agent/status'
            ? { agents: deviceRows.agents }
          : {},
    error: '',
    reload: vi.fn().mockResolvedValue(true),
  }));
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
  await act(async () =>
    root.render(
        <FeedbackProvider>
          <Settings />
        </FeedbackProvider>
    ),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('submits only checked role permissions after granting and revoking access', async () => {
  calls.read.mockReturnValue({ data: { users: [], permissions: ['orders.read', 'reports.read'], roles: [{ id: 'role-1', key: 'cashier', permissions: ['orders.read'] }] }, reload: vi.fn() });
  await act(async () => root.render(<FeedbackProvider><Team /></FeedbackProvider>));
  const click = async (text: string) => act(async () => [...document.querySelectorAll('button')].find(b => b.textContent?.includes(text))!.click());
  await click('Izin per peran');
  await click('Atur izin');
  const form = document.querySelector('dialog form')! as HTMLFormElement;
  expect(Object.fromEntries(new FormData(form))).toEqual({ 'orders.read': 'on' });
  for (const box of form.querySelectorAll<HTMLInputElement>('[type="checkbox"]')) await act(async () => box.click());
  await act(async () => form.requestSubmit());
  expect(calls.api).toHaveBeenCalledWith('/roles/role-1', 'PUT', { permissions: ['reports.read'] });
});

it('submits the edited combined ticket title through the complete settings form', async () => {
  expect(container.querySelector('[name="accentColor"]')).toBeNull();
  const tab = [...container.querySelectorAll('button')].find(
    (button) => button.textContent === 'Printer & struk',
  )!;
  await act(async () => tab.click());
  const production = [...container.querySelectorAll('button')].find(
    (button) => button.textContent === 'Tiket Dapur & Bar',
  )!;
  await act(async () => production.click());
  const previewBar = () =>
    [...container.querySelectorAll('.receiptPreviewPills button')].map(
      (b) => b.textContent,
    );
  expect(previewBar()).toContain('Tiket Gabungan');
  expect(previewBar()).not.toContain('Tiket Dapur');

  const splitModeBtn = [
    ...container.querySelectorAll('.receiptModeSwitch button'),
  ].find((b) => b.textContent?.includes('Pisah Bar')) as HTMLButtonElement;
  await act(async () => splitModeBtn.click());
  expect(previewBar()).toContain('Tiket Dapur');
  expect(previewBar()).toContain('Tiket Bar');
  expect(previewBar()).not.toContain('Tiket Gabungan');
  const kitchenLabel = [...container.querySelectorAll('label')].find(
    (element) => element.textContent?.includes('Judul tiket khusus dapur'),
  );
  expect(kitchenLabel).toBeTruthy();

  const combinedModeBtn = [
    ...container.querySelectorAll('.receiptModeSwitch button'),
  ].find((b) => b.textContent === 'Gabungan') as HTMLButtonElement;
  await act(async () => combinedModeBtn.click());

  const label = [...container.querySelectorAll('label')].find((element) =>
    element.textContent?.includes('Judul tiket gabungan'),
  ) as HTMLLabelElement;
  // FormField: label sits beside the control and points at it via htmlFor.
  const input = container.querySelector<HTMLInputElement>(`[id="${label.htmlFor}"]`)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )!.set!.call(input, 'JUDUL BARU');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () =>
    container
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
  );
  expect(calls.api).toHaveBeenCalledWith(
    '/settings',
    'PUT',
    expect.objectContaining({
      accentColor: '#294b38',
      productionPrintMode: 'combined',
      staffTicketTitle: 'JUDUL BARU',
    }),
  );
});

it('opens migrated settings when devices and printer agents lack an activity timestamp', async () => {
  deviceRows.rows = [{ id: 'migrated-device', name: 'Tablet migrasi', platform: 'android', last_seen_at: null }];
  deviceRows.agents = [{ device_name: 'Penghubung migrasi', last_seen_at: null }];
  await act(async () => root.render(
    <FeedbackProvider><Settings /></FeedbackProvider>,
  ));
  const openTab = async (label: string) => {
    const tab = [...container.querySelectorAll('button')].find((button) => button.textContent === label)!;
    await act(async () => tab.click());
  };
  await openTab('Printer & struk');
  expect(container.textContent).toContain('Penghubung migrasi · Belum terhubung ke instalasi ini');
  await openTab('Perangkat outlet');
  expect(container.textContent).toContain('Tablet migrasi');
  expect(container.textContent).toContain('–');
});

it('shows Owner offline release and deletion with an explicit synchronization confirmation', async () => {
  deviceRows.rows = [
    {
      id: 'device-test',
      name: 'Tablet lama',
      platform: 'android',
      last_seen_at: new Date().toISOString(),
      offline_workspaces: 1,
      offline_revision: 'a'.repeat(32),
    },
  ];
  await act(async () => {
    root.render(
      <FeedbackProvider>
        <Settings />
      </FeedbackProvider>,
    );
  });
  const tab = [...container.querySelectorAll('button')].find(
    (b) => b.textContent === 'Perangkat outlet',
  )!;
  await act(async () => tab.click());
  expect(container.textContent).toContain('Terhubung');
  const remove = [...document.querySelectorAll('button')].find(
    (b) => b.textContent === 'Hapus perangkat',
  )!;
  expect(remove.disabled).toBe(true);
  const release = [...document.querySelectorAll('button')].find(
    (b) => b.textContent === 'Lepaskan offline',
  )!;
  await act(async () => release.click());
  expect(document.body.textContent).toContain(
    'Server tidak bisa memeriksa antrean lokal',
  );
  const confirm = [...document.querySelectorAll('button')].find(
    (b) => b.textContent === 'Sudah sinkron, lepaskan offline',
  )!;
  await act(async () => confirm.click());
  expect(calls.api).toHaveBeenCalledWith(
    '/devices/device-test/offline/release',
    'POST',
    { confirmedSynced: true, offlineRevision: 'a'.repeat(32) },
  );
});

it('removes an unbound device only after Owner confirms synchronization', async () => {
  deviceRows.rows = [
    {
      id: 'device-delete',
      name: 'Tablet lama',
      platform: 'android',
      last_seen_at: new Date().toISOString(),
      offline_workspaces: 0,
      offline_revision: 'a'.repeat(32),
    },
  ];
  await act(async () =>
    root.render(
        <FeedbackProvider>
          <Settings />
        </FeedbackProvider>
    ),
  );
  await act(async () =>
    [...container.querySelectorAll('button')]
      .find((b) => b.textContent === 'Perangkat outlet')!
      .click(),
  );
  const remove = [...container.querySelectorAll('button')].find(
    (b) => b.textContent === 'Hapus perangkat',
  )!;
  expect(remove.disabled).toBe(false);
  await act(async () => remove.click());
  expect(calls.api).not.toHaveBeenCalledWith(
    '/devices/device-delete/delete',
    'POST',
    expect.anything(),
  );
  await act(async () =>
    [...document.querySelectorAll('button')]
      .find((b) => b.textContent === 'Sudah sinkron, hapus perangkat')!
      .click(),
  );
  expect(calls.api).toHaveBeenCalledWith(
    '/devices/device-delete/delete',
    'POST',
    { confirmedSynced: true },
  );
});

it('uses the safe existing native release when Owner is managing this same APK', async () => {
  deviceRows.rows = [
    {
      id: 'device-self',
      name: 'Perangkat ini',
      platform: 'android',
      last_seen_at: new Date().toISOString(),
      offline_workspaces: 1,
      offline_revision: 'a'.repeat(32),
    },
  ];
  const originalNative = window.__posmivoNative,
    originalStatus = window.__posmivoOfflineStatus;
  window.__posmivoNative = { version: '0.3.6', offline: true };
  window.__posmivoOfflineStatus = {
    ready: true,
    online: true,
    pending: 0,
    review: 0,
    printIssues: 0,
    lastSync: '',
    message: '',
  };
  calls.api.mockImplementation(async (path: string) =>
    path === '/devices'
      ? { id: 'device-self' }
      : path === '/offline/status'
        ? { offlineDeviceControls: true }
        : {},
  );
  try {
    await act(async () =>
      root.render(
        <FeedbackProvider>
          <Settings />
        </FeedbackProvider>,
      ),
    );
    await act(async () =>
      [...container.querySelectorAll('button')]
        .find((b) => b.textContent === 'Perangkat outlet')!
        .click(),
    );
    await act(async () =>
      [...document.querySelectorAll('button')]
        .find((b) => b.textContent === 'Lepaskan offline')!
        .click(),
    );
    await act(async () =>
      [...document.querySelectorAll('button')]
        .find((b) => b.textContent === 'Sudah sinkron, lepaskan offline')!
        .click(),
    );
    expect(calls.api).toHaveBeenCalledWith('/offline/disconnect', 'POST', {});
    expect(calls.api).not.toHaveBeenCalledWith(
      '/devices/device-self/offline/release',
      'POST',
      expect.anything(),
    );
  } finally {
    window.__posmivoNative = originalNative;
    window.__posmivoOfflineStatus = originalStatus;
  }
});

it('shows deleted devices and restores their registration only after Owner confirms', async () => {
  deviceRows.removed = [
    {
      id: 'device-restore',
      name: 'Redmi test',
      platform: 'android',
      revoked_at: new Date().toISOString(),
    },
  ];
  await act(async () =>
    root.render(
        <FeedbackProvider>
          <Settings />
        </FeedbackProvider>
    ),
  );
  await act(async () =>
    [...container.querySelectorAll('button')]
      .find((b) => b.textContent === 'Perangkat outlet')!
      .click(),
  );
  expect(container.textContent).toContain('Belum ada perangkat aktif');
  expect(container.textContent).toContain('Perangkat yang dihapus');
  expect(container.textContent).toContain('Redmi test');
  await act(async () =>
    [...container.querySelectorAll('button')]
      .find((b) => b.textContent === 'Aktifkan kembali')!
      .click(),
  );
  expect(calls.api).not.toHaveBeenCalledWith(
    '/devices/device-restore/restore',
    'POST',
    expect.anything(),
  );
  expect(document.body.textContent).toContain(
    'Ikatan offline lama tidak diaktifkan otomatis',
  );
  const dialog = document.querySelector('dialog[open]')!;
  await act(async () =>
    [...dialog.querySelectorAll('button')]
      .find((b) => b.textContent === 'Aktifkan kembali')!
      .click(),
  );
    expect(calls.api).toHaveBeenCalledWith(
      '/devices/device-restore/restore',
      'POST',
      { confirmed: true },
    );
  });

it('tidak menawarkan penggantian tema', () => {
  expect(container.querySelector('[role="radiogroup"][aria-label="Tampilan"]')).toBeNull();
});

it('mengunci sakelar Persediaan dan Resep serta menyembunyikan laba di paket Free', async () => {
  calls.subscriptionPackage = 'free';
  calls.read.mockImplementation((path: string) => ({
    data:
      path === '/settings'
        ? {
            settings: {
              name: 'Kedai Free',
              staffTicketTitle: 'PESANAN',
              productionPrintMode: 'combined',
              taxPercent: 0,
              servicePercent: 0,
              tableCount: 10,
              qrisLabel: 'QRIS utama',
              discountPresets: [],
            },
            flags: [
              { key: 'catalog', enabled: true, outlet_id: null },
              { key: 'inventory', enabled: true, outlet_id: null },
              { key: 'recipes', enabled: true, outlet_id: null },
            ],
          }
        : {},
    error: '',
    reload: vi.fn().mockResolvedValue(true),
  }));
  await act(async () =>
    root.render(
        <FeedbackProvider>
          <Settings />
        </FeedbackProvider>
    ),
  );
  const featTab = [...container.querySelectorAll('button')].find(
    (b) => b.textContent === 'Fitur operasional',
  )!;
  await act(async () => featTab.click());

  const invSwitch = container.querySelector<HTMLInputElement>(
    'input[role="switch"][aria-label="Persediaan"]',
  )!;
  const recipeSwitch = container.querySelector<HTMLInputElement>(
    'input[role="switch"][aria-label="Resep & pemakaian bahan"]',
  )!;
  expect(invSwitch.checked).toBe(false);
  expect(invSwitch.disabled).toBe(true);
  expect(recipeSwitch.checked).toBe(false);
  expect(recipeSwitch.disabled).toBe(true);
  expect(container.textContent).toContain('Tersedia mulai dari Paket Pro.');
});
