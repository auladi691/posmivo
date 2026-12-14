// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FeedbackProvider } from './feedback';
import { Cashier } from './sales';

const { viewport, account, openOutletPicker, reload } = vi.hoisted(() => ({
  viewport: { phone: false },
  account: { role: 'owner' },
  openOutletPicker: vi.fn(),
  reload: vi.fn(),
}));

vi.mock('./mobile-primitives', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./mobile-primitives')>()),
  useIsPhoneViewport: () => viewport.phone,
  MobileTopBarPortal: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="mobile-top-portal">{children}</div>
  ),
}));

vi.mock('./store-workspace', () => ({
  useApp: () => ({
    can: () => true,
    has: () => false,
    online: true,
    offlineQueue: { total: 0 },
    openOutletPicker,
    me: {
      user: { sub: 'cashier', role: account.role, outletId: 'main' },
      outlets: [{ id: 'main', name: 'Utama' }, { id: 'branch', name: 'Cabang' }],
      organization: { settings: {} },
    },
  }),
  useData: (path: string) => ({ data: path === '/table-orders' ? bills : undefined, error: '', reload }),
  ErrorLine: () => null,
}));

const bills = {
  orders: [
    { id: 'b1', order_number: 'POS-01', customer_name: 'Yoga', order_type: 'takeaway', status: 'open', grand_total: 18000, items: [{ id: 'i1', product_name_snapshot: 'Cold Brew', quantity: 1 }] },
    { id: 'b2', order_number: 'POS-02', table_number: '3', order_type: 'dine_in', status: 'open', grand_total: 22000, items: [{ id: 'i2', product_name_snapshot: 'Es Teh', quantity: 1 }] },
  ],
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  account.role = 'owner';
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
  localStorage.clear();
  sessionStorage.clear();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const renderCashier = () => act(async () => root.render(<FeedbackProvider><Cashier /></FeedbackProvider>));

function tab(prefix: string) {
  const match = [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((button) => button.textContent?.startsWith(prefix));
  if (!match) throw new Error(`Missing tab: ${prefix}`);
  return match;
}

it.each([false, true])('omits cashier header outlet switching with multiple outlets (phone: %s)', async (phone) => {
  viewport.phone = phone;
  await renderCashier();

  const header = container.querySelector(phone ? '[data-testid="mobile-top-portal"]' : '.cashierTopbar');
  expect(header?.textContent).toContain('Kasir');
  expect(header?.querySelector('[aria-label^="Ganti outlet"]')).toBeNull();
  expect(header?.textContent).not.toContain('Ganti outlet');
  expect(openOutletPicker).not.toHaveBeenCalled();
});

it('keeps menu filters and bill search tied to cashier tabs across layouts', async () => {
  viewport.phone = true;
  await renderCashier();

  const menu = tab('Kasir');
  const panel = document.getElementById(menu.getAttribute('aria-controls') ?? '')!;
  expect(panel.getAttribute('aria-labelledby')).toBe(menu.id);
  expect(panel.querySelector('.cashierOrderCarousel')).toBeNull();
  expect(panel.querySelector('[aria-label="Cari produk kasir"]')).not.toBeNull();
  const filter = panel.querySelector<HTMLButtonElement>('[aria-label="Urutkan & filter produk"]')!;
  await act(async () => filter.click());
  expect(document.querySelector('dialog[open]')?.textContent).toContain('Urutkan menu');
  await act(async () => document.querySelector<HTMLInputElement>('[name="cashier-sort"][value="price_asc"]')!.click());
  const apply = [...document.querySelectorAll('dialog[open] button')].find((button) => button.textContent === 'Terapkan') as HTMLButtonElement;
  await act(async () => apply.click());
  expect(filter.textContent).toBe('Filter (1)');

  await act(async () => tab('Tagihan aktif').click());
  const search = panel.querySelector<HTMLInputElement>('[aria-label="Cari tagihan aktif"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(search, 'Cold Brew');
    search.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(panel.querySelectorAll('article')).toHaveLength(1);
  expect(panel.querySelector('article')?.textContent).toContain('Yoga');

  viewport.phone = false;
  await renderCashier();
  expect(panel.getAttribute('aria-labelledby')).toBe(tab('Tagihan aktif').id);
  await act(async () => tab('Kasir').click());
  await act(async () => tab('Tagihan aktif').click());
  expect(search.value).toBe('Cold Brew');
  expect(panel.querySelectorAll('article')).toHaveLength(1);
});

it('uses Pesanan baru for the mobile waiter tab while keeping the desktop tab label', async () => {
  account.role = 'waiter';
  viewport.phone = true;
  await renderCashier();

  expect(tab('Pesanan baru').textContent).toBe('Pesanan baru');
  expect(container.querySelector('[role="tablist"][aria-label="Tampilan pesanan baru"]')).not.toBeNull();

  viewport.phone = false;
  await renderCashier();
  expect(tab('Kasir').textContent).toBe('Kasir');
});
