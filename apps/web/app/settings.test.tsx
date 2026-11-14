// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Settings } from './settings';
import { FeedbackProvider } from './feedback';

const calls = vi.hoisted(() => ({
  api: vi.fn(),
  read: vi.fn(),
  refresh: vi.fn(),
  changed: vi.fn(),
}));
vi.mock('./lib', async () => ({
  ...(await vi.importActual<typeof import('./lib')>('./lib')),
  api: calls.api,
}));
vi.mock('./page', async () => ({
  ...(await vi.importActual<typeof import('./page')>('./page')),
  useData: calls.read,
  useApp: () => ({
    me: { user: { role: 'owner', outletId: 'outlet' }, outlets: [] },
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
      </FeedbackProvider>,
    ),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('submits the edited combined ticket title through the complete settings form', async () => {
  const tab = [...container.querySelectorAll('button')].find(
    (button) => button.textContent === 'Template Struk & Printer',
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
  )!;
  const input = label.querySelector('input')!;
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
      productionPrintMode: 'combined',
      staffTicketTitle: 'JUDUL BARU',
    }),
  );
});
