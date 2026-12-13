// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Orders } from './sales';
import { FeedbackProvider } from './feedback';

const { request, changed, goTo, read, phoneState } = vi.hoisted(() => ({
  request: vi.fn(),
  changed: vi.fn(),
  goTo: vi.fn(),
  read: vi.fn(),
  phoneState: { isPhone: false },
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
    me: {
      user: {
        sub: 'u-1',
        role: 'owner',
        displayName: 'Arsyila',
        outletId: 'outlet-1',
      },
      outlets: [{ id: 'outlet-1', name: 'Cila Store' }],
      organization: { name: 'Cila Store' },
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

async function enterSearch(label: string, value: string) {
  const input = container.querySelector<HTMLInputElement>(`input[type="search"][aria-label="${label}"]`);
  if (!input) throw new Error(`Search "${label}" not found`);
  expect(input.closest('.catalogSearch.cashierTopSearch')).toBeTruthy();
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return input;
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  phoneState.isPhone = false;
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

  it('shows pending self-orders as a carousel with urgency count and a path to all of them', async () => {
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

    const all = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent === 'Lihat semua (3)',
    )!;
    await act(async () => all.click());
    expect(container.querySelector('[aria-label="Semua pesanan mandiri menunggu"]')?.querySelectorAll('li').length).toBe(3);

    expect(container.querySelector('[aria-label="Tahap pengerjaan pesanan"]')?.textContent).toContain('Tahap');
  });

  it('filters orders inline and keeps the task tabs and contextual strips on mobile', async () => {
    phoneState.isPhone = true;
    await renderOrders();

    expect(findTab('Perlu diproses')).toBeTruthy();
    expect(findTab('Belum bayar')).toBeTruthy();
    expect(findTab('Riwayat')).toBeTruthy();

    // Stage sub-strip visible in Perlu diproses
    expect(container.querySelector('.mobileOrdersSubStrip')).toBeTruthy();
    expect(container.querySelectorAll('.mobileOrderCard').length).toBe(2);

    const search = await enterSearch('Cari pesanan', 'croissant');
    expect(search.closest('[data-testid="mobile-top-portal"]')).toBeNull();
    expect(container.querySelectorAll('.mobileOrderCard')).toHaveLength(1);
    expect(container.querySelector('.mobileOrderCard')?.textContent).toContain('Sari');
    const clear = search.parentElement?.querySelector<HTMLButtonElement>('[aria-label="Hapus pencarian"]');
    await act(async () => clear?.click());
    expect(search.value).toBe('');
    expect(container.querySelectorAll('.mobileOrderCard')).toHaveLength(2);

    // Switching to Belum bayar shows unpaid banner and Bayar CTA on cards
    await act(async () => {
      findTab('Belum bayar').click();
    });
    expect(container.querySelector('.mobileUnpaidBanner')).toBeTruthy();
    expect(container.textContent).toContain('200.000');
    expect(container.textContent).toContain('Bayar');
  });

  it('keeps mobile self-order search independent and retains status search on desktop', async () => {
    phoneState.isPhone = true;
    read.mockImplementation((path: string) => ({
      data: path === '/self-orders' ? {
        selfOrders: ['A1', 'A2'].map((orderCode) => ({
          id: orderCode,
          status: 'pending_confirmation',
          orderCode,
          customerName: 'Tamu QR',
          orderType: 'takeaway',
          grandTotal: 20000,
          createdAt: '2026-11-27T14:30:00.000Z',
          items: [],
        })),
      } : { orders: sampleOrders },
      error: '',
      reload: vi.fn(),
    }));
    await renderOrders();
    const statusSearch = await enterSearch('Cari pesanan', 'croissant');
    await enterSearch('Cari pesanan mandiri', ' a2 ');
    expect(container.querySelector('[aria-label="Lihat detail A1"]')).toBeNull();
    expect(container.querySelector('[aria-label="Lihat detail A2"]')).toBeTruthy();
    expect(statusSearch.value).toBe('croissant');
    expect(container.querySelectorAll('.mobileOrderCard')).toHaveLength(1);

    await enterSearch('Cari pesanan mandiri', 'tidak cocok');
    expect(container.textContent).toContain('Pesanan mandiri tidak ditemukan.');

    phoneState.isPhone = false;
    await renderOrders();
    expect(container.querySelector<HTMLInputElement>('[aria-label="Cari pesanan"]')?.value).toBe('croissant');
    expect(container.querySelector('[aria-label="Cari pesanan mandiri"]')).toBeNull();
    expect(container.querySelector('[aria-label="Lihat detail A1"]')).toBeTruthy();
    expect(container.querySelector('[aria-label="Lihat detail A2"]')).toBeTruthy();
  });
});
