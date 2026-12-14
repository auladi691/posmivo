// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Cashier, Orders, Shifts } from './sales';
import { FeedbackProvider } from './feedback';
import { SELF_ORDER_OPEN_EVENT, SELF_ORDER_OPEN_KEY } from './self-order-alert';

const { request, changed, goTo, read, phoneState, settings } = vi.hoisted(() => ({
  request: vi.fn(),
  changed: vi.fn(),
  goTo: vi.fn(),
  read: vi.fn(),
  phoneState: { isPhone: false },
  settings: { allowNegativeStock: false },
}));

vi.mock('./lib', async () => ({
  ...(await vi.importActual<typeof import('./lib')>('./lib')),
  api: request,
}));

vi.mock('./mobile-primitives', async () => {
  const actual =
    await vi.importActual<typeof import('./mobile-primitives')>(
      './mobile-primitives',
    );
  return {
    ...actual,
    useIsPhoneViewport: () => phoneState.isPhone,
    MobileTopBarPortal: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="mobile-top-portal">{children}</div>
    ),
  };
});

vi.mock('./page', () => ({
  useApp: () => ({
    can: () => true,
    has: () => true,
    changed,
    goTo,
    online: true,
    offlineQueue: { total: 0 },
    me: {
      user: {
        sub: 'u-1',
        role: 'owner',
        displayName: 'Arsyila',
        outletId: 'outlet-1',
      },
      outlets: [{ id: 'outlet-1', name: 'Cila Store' }],
      organization: { name: 'Cila Store', settings },
    },
  }),
  useData: (path: string) => read(path),
  ErrorLine: ({ error }: { error: string }) =>
    error ? <p role="alert">{error}</p> : null,
  Form: ({ children }: { children: React.ReactNode }) => <form>{children}</form>,
}));

const sampleOrders = [
  {
    id: 'ord-paid-queued',
    order_number: 'DEMO-0084',
    status: 'paid',
    fulfillment: 'queued',
    created_at: '2026-11-27T14:30:00.000Z',
    order_type: 'takeaway',
    table_number: null,
    guest_count: 1,
    customer_name: 'Sari',
    note: 'Sedikit es',
    grand_total: 60196,
    display_name: 'Arsyila',
    method: 'qris_static',
    items: [
      { name: 'Es Kopi Susu', quantity: 2 },
      { name: 'Croissant Butter', quantity: 1 },
      { name: 'Matcha Latte', quantity: 1 },
    ],
  },
  {
    id: 'ord-open-dinein',
    order_number: 'DEMO-DINE-4',
    status: 'open',
    fulfillment: 'preparing',
    created_at: '2026-11-27T14:25:00.000Z',
    order_type: 'dine_in',
    table_number: '4',
    guest_count: 2,
    customer_name: 'Bima',
    note: '',
    grand_total: 88000,
    paid_total: 0,
    display_name: 'Arsyila',
    method: null,
    items: [{ name: 'Nasi Goreng Kampung', quantity: 2 }],
  },
  {
    id: 'ord-open-takeaway',
    order_number: 'DEMO-OPEN-2',
    status: 'open',
    fulfillment: 'queued',
    created_at: '2026-11-27T14:20:00.000Z',
    order_type: 'takeaway',
    table_number: null,
    guest_count: 1,
    customer_name: 'Yoga',
    note: '',
    grand_total: 112000,
    paid_total: 0,
    display_name: 'Arsyila',
    method: null,
    items: [{ name: 'Cold Brew', quantity: 4 }],
  },
  {
    id: 'ord-served-history',
    order_number: 'DEMO-0010',
    status: 'paid',
    fulfillment: 'served',
    created_at: '2026-11-26T10:15:00.000Z',
    order_type: 'takeaway',
    table_number: null,
    guest_count: 1,
    customer_name: '',
    note: '',
    grand_total: 35000,
    display_name: 'Arsyila',
    method: 'cash',
    items: [{ name: 'Americano', quantity: 1 }],
  },
  {
    id: 'ord-void-history',
    order_number: 'DEMO-VOID-1',
    status: 'voided',
    fulfillment: 'queued',
    created_at: '2026-11-25T09:00:00.000Z',
    order_type: 'takeaway',
    table_number: null,
    guest_count: 1,
    customer_name: 'Raka',
    note: '',
    grand_total: 25000,
    display_name: 'Arsyila',
    method: 'cash',
    items: [{ name: 'Teh Tarik', quantity: 1 }],
  },
];

let root: Root;
let container: HTMLDivElement;

async function renderOrders() {
  await act(async () => {
    root.render(
      <FeedbackProvider>
        <Orders />
      </FeedbackProvider>,
    );
  });
}

function findTab(labelPrefix: string): HTMLButtonElement {
  const el = [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(
    (b) => b.textContent?.includes(labelPrefix),
  );
  if (!el) throw new Error(`Tab "${labelPrefix}" not found`);
  return el;
}

function findButton(label: string, scope: ParentNode = container): HTMLButtonElement {
  const button = [...scope.querySelectorAll<HTMLButtonElement>('button')].find(
    (item) => (item.getAttribute('aria-label') ?? item.textContent) === label,
  );
  if (!button) throw new Error(`Button "${label}" not found`);
  return button;
}

async function enterSearch(scope: ParentNode, label: string, value: string) {
  const input = scope.querySelector<HTMLInputElement>(`input[type="search"][aria-label="${label}"]`);
  if (!input) throw new Error(`Search "${label}" not found`);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return input;
}

async function openOrderFilters() {
  await act(async () => findButton('Filter, urutkan & ekspor').click());
}

async function selectOrderFilter(name: string, value: string) {
  const radio = document.querySelector<HTMLInputElement>(`[name="${name}"][value="${value}"]`);
  if (!radio) throw new Error(`Filter ${name}=${value} not found`);
  await act(async () => radio.click());
}

async function applyOrderFilters() {
  await act(async () => findButton('Terapkan', document).click());
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  phoneState.isPhone = false;
  settings.allowNegativeStock = false;
  request.mockReset().mockResolvedValue({});
  changed.mockReset();
  goTo.mockReset();
  read.mockReset().mockReturnValue({
    data: { orders: sampleOrders },
    error: '',
    reload: vi.fn(),
  });
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = true;
    },
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Orders redesigned workspace', () => {
  it('opens on Perlu diproses with synced counts, item previews, and no KPI/Lacak bloat', async () => {
    await renderOrders();

    // No giant KPI grid and no duplicate Lacak pesanan carousel
    expect(container.querySelector('.v8KpiGrid')).toBeNull();
    expect(container.textContent).not.toContain('Lacak pesanan');

    // 3 clear task tabs with synced counts: 2 active (Sari + Bima), 2 unpaid (Bima + Yoga), 3 history (Sari + Americano + Raka)
    expect(findTab('Perlu diproses').getAttribute('aria-selected')).toBe('true');
    expect(findTab('Perlu diproses').textContent).toContain('2');
    expect(findTab('Belum bayar').textContent).toContain('2');
    expect(findTab('Riwayat').textContent).toContain('3');

    // Menu item preview renders right in table rows
    expect(container.textContent).toContain('2× Es Kopi Susu, 1× Croissant Butter +1 menu lain');
    expect(container.textContent).toContain('Lunas · QRIS');
    expect(container.textContent).toContain('Belum dibayar');

    // Clicking Meja filter narrows active orders to dine-in and updates stage counts synchronously
    const mejaToggle = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.includes('Meja (1)'),
    )!;
    await act(async () => {
      mejaToggle.click();
    });
    expect(container.textContent).toContain('Bima');
    expect(container.textContent).not.toContain('Sari');
  });

  it('supports searching by menu item name and switching cleanly to Belum bayar with direct Bayar CTA', async () => {
    await renderOrders();

    // Search by menu item name ("croissant")
    const searchInput = container.querySelector<HTMLInputElement>(
      'input[placeholder*="Cari nama"]',
    )!;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set;
      setter?.call(searchInput, 'croissant');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(container.textContent).toContain('Sari');
    expect(container.textContent).not.toContain('Bima');

    // Reset filter and open Belum bayar tab
    const resetBtn = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent === 'Reset',
    )!;
    await act(async () => {
      resetBtn.click();
    });
    await act(async () => {
      findTab('Belum bayar').click();
    });

    // Shows both Bima (dine-in) and Yoga (takeaway) + accurate unpaid total (88,000 + 112,000 = 200,000)
    expect(container.textContent).toContain('Yoga');
    expect(container.textContent).toContain('Bima');
    expect(container.textContent).toContain('200.000');

    // Clicking Bayar routes to Cashier and dispatches open-bill payment intent
    const intentSpy = vi.fn();
    window.addEventListener('posmivo:cashier-intent', intentSpy);
    const payButtons = [
      ...container.querySelectorAll<HTMLButtonElement>('button'),
    ].filter((b) => b.textContent === 'Bayar');
    expect(payButtons.length).toBe(2);
    await act(async () => {
      payButtons[0]!.click();
    });
    window.removeEventListener('posmivo:cashier-intent', intentSpy);
    expect(goTo).toHaveBeenCalledWith('cashier');
    expect(intentSpy).toHaveBeenCalledTimes(1);
  });

  it('shows contextual Riwayat filters and preserves full details in Daftar card view', async () => {
    await renderOrders();

    await act(async () => {
      findTab('Riwayat').click();
    });

    // Friendly customer fallback instead of "Tanpa nama"
    expect(container.textContent).toContain('Pelanggan walk-in');
    expect(container.textContent).not.toContain('Tanpa nama');

    // Contextual history sub-filters (no Menunggu/Disiapkan contradiction!)
    expect(container.textContent).toContain('Dibatalkan');
    expect(container.textContent).not.toContain('Menunggu');

    // Switch to Daftar (card grid) and confirm payment subtitle + items stay visible
    const cardsToggle = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Daftar"]',
    )!;
    await act(async () => {
      cardsToggle.click();
    });
    expect(container.querySelectorAll('.orderRichCard').length).toBe(3);
    expect(container.textContent).toContain('1× Americano');
    expect(container.textContent).toContain('Lunas · Tunai');
  });

  it('keeps the desktop self-order carousel, count, and detail access', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    const selfOrders = ['A1', 'A2', 'A3'].map((code, index) => ({
      id: `self-${index}`,
      status: 'pending_confirmation',
      orderCode: code,
      customerName: `Tamu ${index}`,
      grandTotal: 20000,
      tableNumber: String(index + 1),
      orderType: 'dine_in',
      createdAt: '2026-11-27T14:30:00.000Z',
      items: [{ name: 'Teh', quantity: 1, price: 20000 }],
    }));
    read.mockImplementation((path: string) => ({
      data: path === '/self-orders' ? { selfOrders } : { orders: sampleOrders },
      error: '',
      reload: vi.fn(),
    }));
    await renderOrders();

    const carousel = container.querySelector('[aria-label="Pesanan mandiri menunggu"]');
    expect(carousel?.querySelectorAll('li').length).toBe(3);
    expect(container.textContent).toContain('3 menunggu konfirmasi');

    expect(container.textContent).not.toContain('Lihat semua');
    await act(async () => findButton('Lihat detail A3', carousel!).click());
    expect(document.querySelector('dialog[open]')?.textContent).toContain('A3');

    expect(container.querySelector('[aria-label="Tahap pengerjaan pesanan"]')?.textContent).toContain('Tahap');
  });

  it('switches mobile queues without losing the selected status and opens self-order links on either entry path', async () => {
    phoneState.isPhone = true;
    const selfOrders = ['A1', 'A2'].map((orderCode) => ({
      id: orderCode,
      status: 'pending_confirmation',
      orderCode,
      customerName: 'Tamu QR',
      grandTotal: 20000,
      orderType: 'takeaway',
      createdAt: '2026-11-27T14:30:00.000Z',
      items: [],
    }));
    read.mockImplementation((path: string) => ({
      data: path === '/self-orders' ? { selfOrders } : { orders: sampleOrders },
      error: '',
      reload: vi.fn(),
    }));
    sessionStorage.setItem(SELF_ORDER_OPEN_KEY, 'A1');
    await renderOrders();

    const panel = container.querySelector('[role="tabpanel"]');
    expect(findTab('Self order').getAttribute('aria-selected')).toBe('true');
    expect(sessionStorage.getItem(SELF_ORDER_OPEN_KEY)).toBeNull();
    expect(document.querySelector('dialog[open]')?.textContent).toContain('A1');
    const closeDetail = async () => {
      const close = document.querySelector<HTMLButtonElement>('dialog[open] [aria-label="Tutup dialog"]');
      await act(async () => close?.click());
      expect(document.querySelector('dialog[open]')).toBeNull();
    };
    await closeDetail();
    expect(panel?.textContent).toContain('Self order masuk');
    expect(panel?.querySelectorAll('ul[aria-label="Semua pesanan mandiri menunggu"] > li')).toHaveLength(2);
    expect(panel?.querySelector('[aria-label="Pesanan mandiri menunggu"]')).toBeNull();
    expect(panel?.querySelector('[aria-label="Daftar pesanan"]')).toBeNull();
    expect(panel?.textContent).not.toContain('Lihat semua');
    expect(container.querySelector('[aria-label="Cari pesanan"]')).toBeNull();
    await enterSearch(container, 'Cari pesanan mandiri', 'a2');
    expect(panel?.querySelectorAll('ul[aria-label="Semua pesanan mandiri menunggu"] > li')).toHaveLength(1);
    expect(findButton('Lihat detail A2', panel!)).toBeTruthy();

    await act(async () => findTab('Status pesanan').click());
    await openOrderFilters();
    await selectOrderFilter('orders-task', 'unpaid');
    await applyOrderFilters();
    await act(async () => {
      sessionStorage.setItem(SELF_ORDER_OPEN_KEY, 'A2');
      window.dispatchEvent(new Event(SELF_ORDER_OPEN_EVENT));
    });
    expect(findTab('Self order').getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('dialog[open]')?.textContent).toContain('A2');
    await closeDetail();
    await act(async () => findTab('Status pesanan').click());
    expect(panel?.querySelector('.mobileUnpaidBanner')?.textContent).toContain('200.000');

    const statusSearch = await enterSearch(container, 'Cari pesanan', 'Nasi');
    expect(statusSearch.closest('[data-testid="mobile-top-portal"]')).toBeNull();
    expect(panel?.querySelectorAll('.mobileOrderCard')).toHaveLength(1);
    await act(async () => findTab('Self order').click());
    expect(container.querySelector<HTMLInputElement>('[aria-label="Cari pesanan mandiri"]')?.value).toBe('a2');
    await enterSearch(container, 'Cari pesanan mandiri', 'tidak cocok');
    expect(panel?.textContent).toContain('Pesanan mandiri tidak ditemukan.');

    phoneState.isPhone = false;
    await renderOrders();
    expect(container.querySelector<HTMLInputElement>('[aria-label="Cari pesanan"]')?.value).toBe('Nasi');
    expect(container.querySelector('[aria-label="Cari pesanan mandiri"]')).toBeNull();
    expect(findButton('Lihat detail A1')).toBeTruthy();
    expect(findButton('Lihat detail A2')).toBeTruthy();
  });

  it('shows full-width status list in a titled surface and filters all three categories from page content', async () => {
    phoneState.isPhone = true;
    await renderOrders();

    const statusView = findTab('Status pesanan');
    expect(statusView.getAttribute('aria-selected')).toBe('true');
    const panel = document.getElementById(statusView.getAttribute('aria-controls') ?? '');
    expect(panel?.getAttribute('aria-labelledby')).toBe(statusView.id);
    expect(panel?.querySelector('[role="tablist"]')).toBeNull();
    const cards = panel?.querySelector('ul[aria-label="Daftar pesanan"]');
    const surface = cards?.closest('section');
    expect(surface?.querySelector('header h3')?.textContent).toBe('Status pesanan');
    expect(surface?.querySelector('header p')?.textContent).toContain('Pantau pesanan');
    const search = surface?.querySelector<HTMLInputElement>('input[type="search"][aria-label="Cari pesanan"]');
    expect(search).toBeTruthy();
    expect(cards?.children).toHaveLength(2);
    expect(search?.closest('.catalogSearch.cashierTopSearch')).toBeTruthy();
    await enterSearch(surface!, 'Cari pesanan', 'croissant');
    expect(cards?.children).toHaveLength(1);
    expect(cards?.textContent).toContain('Sari');
    await act(async () => findButton('Hapus pencarian', surface!).click());
    expect(cards?.children).toHaveLength(2);

    await openOrderFilters();
    await selectOrderFilter('orders-stage', 'preparing');
    expect(cards?.children).toHaveLength(2);
    await applyOrderFilters();
    expect(cards?.children).toHaveLength(1);
    expect(cards?.textContent).toContain('Bima');

    await openOrderFilters();
    await selectOrderFilter('orders-task', 'unpaid');
    await selectOrderFilter('orders-unpaid-channel', 'dine_in');
    await applyOrderFilters();
    expect(cards?.children).toHaveLength(1);
    expect(cards?.textContent).toContain('Bima');
    expect(cards?.textContent).toContain('Bayar');
    expect(cards?.textContent).not.toContain('Yoga');
    expect(container.querySelector('.mobileUnpaidBanner')?.textContent).toContain('88.000');

    await openOrderFilters();
    await selectOrderFilter('orders-task', 'history');
    await selectOrderFilter('orders-history-status', 'reversed');
    await applyOrderFilters();
    expect(cards?.children).toHaveLength(1);
    expect(cards?.textContent).toContain('Raka');
  });

  it('initializes task category from a deep link', async () => {
    phoneState.isPhone = true;
    window.history.replaceState(null, '', '/?ordersTab=history');
    await renderOrders();

    const cards = container.querySelector('ul[aria-label="Daftar pesanan"]');
    expect(cards?.children).toHaveLength(3);
    expect(cards?.textContent).toContain('Raka');
    await openOrderFilters();
    expect(document.querySelector<HTMLInputElement>('[name="orders-task"]:checked')?.value).toBe('history');
  });

  it('locks both product controls after sellout without losing cart quantity', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const product = { id: 'teh', name: 'Teh', active: true, price: 5000, options: [], sold_out: false };
    const catalog = { products: [product], categories: [] };
    read.mockImplementation((path: string) => ({ data: path.startsWith('/catalog?') ? catalog : undefined, error: '' }));
    const render = () => act(async () => root.render(<FeedbackProvider><Cashier /></FeedbackProvider>));
    await render();
    const card = container.querySelector<HTMLElement>('article.product')!;
    const [add, favorite] = card.querySelectorAll('button');
    if (!add || !favorite) throw new Error('Missing product controls');
    expect(add.querySelector('svg')).not.toBeNull();
    await act(async () => add.click());
    expect(card.dataset.inCart).toBe('true');
    Object.assign(product, { sold_out: true, temperature_variants: { hot: { price: 5000 }, ice: { price: 6000 } } });
    await render();
    expect(add.querySelector('.sr-only')?.textContent).toContain('Habis');
    expect(card.textContent?.match(/Habis/g)).toHaveLength(1);
    expect(card.dataset.unavailable).toBe('true');
    expect(card.dataset.inCart).toBeUndefined();
    expect(add.querySelector('svg')).toBeNull();
    expect(add.disabled).toBe(true);
    expect(favorite.disabled).toBe(true);
    await act(async () => { add.click(); favorite.click(); });
    expect(container.querySelector('dialog[open]')).toBeNull();
    expect(favorite.getAttribute('aria-pressed')).toBe('false');
    const increment = findButton('Tambah Teh');
    expect(increment.disabled).toBe(true);
    await act(async () => increment.click());
    expect(card.querySelector('[aria-label="1 di keranjang"]')).not.toBeNull();
    await act(async () => findButton('Kurangi Teh').click());
    expect(card.querySelector('[aria-label="1 di keranjang"]')).toBeNull();

    settings.allowNegativeStock = true;
    await render();
    expect(card.dataset.soldOut).toBe('true');
    expect(card.dataset.unavailable).toBe('true');
    expect(add.disabled).toBe(true);
    await act(async () => add.click());
    expect(document.querySelector('dialog[open]')).toBeNull();
  });

  it('uses matching cashier tabs and opens search and filters from the menu panel', async () => {
    phoneState.isPhone = true;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const bills = sampleOrders.filter((order) => order.status === 'open').map((order) => ({
      ...order,
      items: order.items.map((item) => ({ ...item, product_name_snapshot: item.name })),
    }));
    // Mount without cached bills so earlier Orders intent cannot open payment.
    read.mockReturnValue({ error: '', reload: vi.fn() });
    await act(async () => root.render(<FeedbackProvider><Cashier /></FeedbackProvider>));
    read.mockImplementation((path: string) => ({
      data: path === '/table-orders' ? { orders: bills } : undefined,
      error: '',
      reload: vi.fn(),
    }));
    await act(async () => root.render(<FeedbackProvider><Cashier /></FeedbackProvider>));

    const menu = findTab('Kasir');
    await act(async () => menu.click());
    const panel = document.getElementById(menu.getAttribute('aria-controls') ?? '');
    expect(panel?.getAttribute('aria-labelledby')).toBe(menu.id);
    const search = panel?.querySelector<HTMLInputElement>('input[type="search"][aria-label="Cari produk kasir"]');
    const filter = findButton('Urutkan & filter produk');
    expect(search).toBeTruthy();
    expect(findTab('Tagihan aktif').textContent).toContain(String(bills.length));
    expect(panel?.contains(filter)).toBe(true);
    expect(search?.closest('[data-testid="mobile-top-portal"]')).toBeNull();
    expect(filter.closest('[data-testid="mobile-top-portal"]')).toBeNull();
    await act(async () => filter.click());
    expect(document.querySelector('dialog[open]')?.textContent).toContain('Urutkan menu');
    await selectOrderFilter('cashier-category', '__favorites__');
    await applyOrderFilters();
    expect(filter.textContent).toBe('Filter (1)');
    await act(async () => filter.click());
    await selectOrderFilter('cashier-sort', 'price_asc');
    await applyOrderFilters();
    expect(filter.textContent).toBe('Filter (2)');
    await act(async () => findButton('Reset semua').click());
    expect(filter.textContent).toBe('Filter');
    await act(async () => findTab('Tagihan aktif').click());
    expect(findTab('Tagihan aktif').getAttribute('aria-selected')).toBe('true');
    expect(panel?.contains(search!)).toBe(false);
    await enterSearch(panel!, 'Cari tagihan aktif', 'Cold Brew');
    expect(panel?.querySelectorAll('article')).toHaveLength(1);
    expect(panel?.querySelector('article')?.textContent).toContain('Yoga');
    phoneState.isPhone = false;
    await act(async () => root.render(<FeedbackProvider><Cashier /></FeedbackProvider>));
    const tabs = container.querySelectorAll('[aria-label="Tampilan kasir"] [role="tab"]');
    expect(tabs).toHaveLength(2);
    expect(panel?.getAttribute('aria-labelledby')).toBe(findTab('Tagihan aktif').id);
    await act(async () => findTab('Kasir').click());
    await enterSearch(panel!, 'Cari produk kasir', 'Kopi');
    await act(async () => findTab('Tagihan aktif').click());
    expect(panel?.querySelector<HTMLInputElement>('[aria-label="Cari tagihan aktif"]')?.value).toBe('Cold Brew');
    await act(async () => findTab('Kasir').click());
    expect(panel?.querySelector<HTMLInputElement>('[aria-label="Cari produk kasir"]')?.value).toBe('Kopi');
  });

  it('puts close shift below mobile content and opens the existing close form without closing it', async () => {
    phoneState.isPhone = true;
    read.mockImplementation((path: string) => ({
      data: path === '/shifts' ? { shifts: [{ id: 'shift-1', opened_at: new Date().toISOString() }] } : undefined,
      error: '',
      reload: vi.fn(),
    }));
    await act(async () => root.render(<Shifts />));

    expect(container.querySelector('[data-testid="mobile-top-portal"]')?.textContent).not.toContain('Tutup shift');
    const action = container.querySelector<HTMLButtonElement>('.mobileShiftActionBar button')!;
    expect(action.textContent).toBe('Tutup shift');
    await act(async () => action.click());
    const dialog = document.querySelector('dialog[open]');
    expect(dialog?.textContent).toContain('Kas aktual di laci');
    expect(request).not.toHaveBeenCalled();
    await act(async () => dialog?.querySelector<HTMLButtonElement>('[aria-label="Kembali"]')?.click());
    expect(document.querySelector('dialog[open]')).toBeNull();
    await act(async () => findTab('Riwayat shift').click());
    expect(container.querySelector('.mobileShiftActionBar')).toBeNull();
  });
});
