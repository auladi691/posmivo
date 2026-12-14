// @vitest-environment happy-dom
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Inventory } from './inventory';
import { FeedbackProvider } from './feedback';
const { request, changed, read } = vi.hoisted(() => ({
  request: vi.fn(),
  changed: vi.fn(),
  read: vi.fn(),
}));
vi.mock('./lib', async () => ({
  ...(await vi.importActual<typeof import('./lib')>('./lib')),
  api: request,
}));
vi.mock('./store-workspace', () => ({
  useApp: () => ({
    can: () => true,
    changed,
    me: { user: { outletId: 'outlet' }, outlets: [] },
  }),
  useData: (path: string) => read(path),
  ErrorLine: ({ error }: { error: string }) =>
    error ? <p role="alert">{error}</p> : null,
  Heading: ({ title, children }: { title: string; children: ReactNode }) => (
    <header>
      <h1>{title}</h1>
      {children}
    </header>
  ),
  Form: ({ children, submit, onDone, label = 'Simpan' }: any) => (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await submit(Object.fromEntries(new FormData(e.currentTarget)));
        onDone?.();
      }}
    >
      {children}
      <button type="submit">{label}</button>
    </form>
  ),
}));
const ingredients = [
  {
    id: 'water',
    name: 'Air Mineral',
    sku: 'WATER',
    preparation_area: 'bar',
    base_unit: 'ml',
    unit_cost: '1.5000',
    balance: '20',
    usable_balance: '20',
    reorder_point: '10',
    active: true,
    last_received_on: '2026-10-29',
  },
  {
    id: 'onion',
    name: 'Bawang Putih',
    sku: 'ONION',
    preparation_area: 'kitchen',
    base_unit: 'g',
    unit_cost: '40',
    balance: '0',
    reorder_point: '10',
    active: true,
  },
];
let root: Root, container: HTMLDivElement;
function button(name: string) {
  return [...document.body.querySelectorAll('button')].find(
    (b) => b.textContent === name,
  )!;
}
function select(label: string) {
  return container.querySelector(
    `select[aria-label="${label}"]`,
  )! as HTMLSelectElement;
}
async function choose(el: HTMLSelectElement, value: string) {
  await act(async () => {
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  request.mockReset().mockResolvedValue({});
  changed.mockReset();
  read.mockReset().mockImplementation((path: string) =>
    path.includes('view=history')
      ? {
          data: {
            movements: [],
            pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
          },
          error: '',
          reload: vi.fn(),
        }
      : {
          data: { ingredients, expiryAlerts: [] },
          error: '',
          reload: vi.fn(),
        },
  );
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
async function render() {
  await act(async () =>
    root.render(
      <FeedbackProvider>
        <Inventory />
      </FeedbackProvider>,
    ),
  );
}
it('keeps stock and history search and filters in phone content, outside topbar', async () => {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: query === '(max-width: 767px)',
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true,
  }));
  const portal = document.createElement('div');
  portal.id = 'mobile-topbar-portal';
  container.before(portal);

  try {
    await render();
    const control = (label: string) =>
      container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    expect(portal.querySelector('h1')?.textContent).toBe('Persediaan');
    const search = (label: string) =>
      container.querySelector<HTMLInputElement>(`input[type="search"][aria-label="${label}"]`);
    expect(portal.querySelector('input[type="search"], button[aria-label^="Cari"], button[aria-label^="Filter"]')).toBeNull();
    const stockSearch = search('Cari bahan');
    expect(stockSearch).not.toBeNull();
    expect(control('Cari bahan')).toBeNull();
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(stockSearch, 'ONION');
      stockSearch!.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const stockList = container.querySelector('[aria-label="Daftar stok bahan"]');
    expect(stockList?.textContent).toContain('Bawang Putih');
    expect(stockList?.textContent).not.toContain('Air Mineral');
    await act(async () => control('Hapus pencarian')!.click());
    expect(stockList?.textContent).toContain('Air Mineral');
    await act(async () => control('Filter area & kondisi stok')!.click());
    expect(document.querySelector('dialog[open] h2')?.textContent).toBe('Filter & urutkan stok');
    await act(async () => button('Terapkan').click());
    await act(async () => button('Riwayat').click());
    expect(portal.querySelector('input[type="search"], button[aria-label^="Cari"], button[aria-label^="Filter"]')).toBeNull();
    expect(search('Cari riwayat bahan')).not.toBeNull();
    expect(control('Cari riwayat bahan')).toBeNull();
    expect(control('Filter riwayat bahan baku')).not.toBeNull();
  } finally {
    portal.remove();
  }
});

describe('inventory tablet workflows', () => {
  it('offers a dedicated receipt form with only Bar/Kitchen materials and posts no master update', async () => {
    await render();
    await act(async () => button('Kelola data').click());
    await act(async () => button('Stok masuk').click());
    const form = container.querySelector('dialog form')! as HTMLFormElement;
    const material = form.querySelector(
      '[name="ingredientId"]',
    )! as HTMLSelectElement;
    await choose(material, 'water');
    (form.querySelector('[name="quantity"]')! as HTMLInputElement).value = '5';
    await act(async () =>
      form.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      ),
    );
    expect(request).toHaveBeenCalledWith(
      '/inventory/movements',
      'POST',
      expect.objectContaining({
        ingredientId: 'water',
        type: 'receiving',
        quantity: 5,
        reason: 'Penerimaan stok',
      }),
    );
    expect(
      request.mock.calls.some(([url]) => url.includes('/ingredients')),
    ).toBe(false);
  });
  it('filters stock condition without hiding the detail action and preserves fractional unit cost', async () => {
    await render();
    const emptyCard = [...container.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Stok habis'),
    )!;
    await act(async () => emptyCard.click());
    expect(container.textContent).toContain('Bawang Putih');
    expect(container.textContent).not.toContain('Air Mineral');
    await act(async () => button('Reset filter').click());
    await act(async () =>
      container
        .querySelector<HTMLButtonElement>('[aria-label="Rincian Air Mineral"]')!
        .click(),
    );
    expect(container.querySelector('dialog')!.textContent).toContain('1,5');
    expect(container.querySelector('dialog')!.textContent).toContain(
      'Stok masuk',
    );
  });
  it('updates only explicitly selected ingredients in bulk and offers no combined area', async () => {
    await render();
    const check = container.querySelector<HTMLInputElement>(
      '[aria-label="Pilih Air Mineral"]',
    )!;
    await act(async () => check.click());
    await act(async () => button('Ubah area').click());
    const form = container.querySelector('dialog form')! as HTMLFormElement;
    const area = form.querySelector('select')!;
    expect([...area.options].map((o) => o.value)).toEqual([
      '',
      'bar',
      'kitchen',
    ]);
    await choose(area, 'kitchen');
    await act(async () =>
      form.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      ),
    );
    expect(request).toHaveBeenCalledWith('/inventory/areas', 'POST', {
      ingredientIds: ['water'],
      preparationArea: 'kitchen',
    });
  });
  it.each([
    ['id', '14 Des 2026, 01.00'],
    ['en', 'Dec 14, 2026, 1:00 AM'],
  ])('shows Jakarta time in the %s history table', async (locale, expected) => {
    vi.spyOn(document.documentElement, 'lang', 'get').mockReturnValue(locale);
    const occurred_at = '2026-12-13T18:00:00Z';
    read.mockReturnValue({
      data: {
        ingredients, expiryAlerts: [],
        movements: [{ id: 'movement', name: 'Air', quantity: 1, occurred_at }],
        pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
      },
      error: '', reload: vi.fn(),
    });
    await render();
    await act(async () => button('Riwayat bahan baku').click());
    expect(container.querySelector(`time[datetime="${occurred_at}"]`)?.textContent).toBe(expected);
  });
  it('shows a filter-specific empty state and requests server-side history pages', async () => {
    await render();
    await act(async () => button('Riwayat bahan baku').click());
    await choose(select('Area bahan'), 'bar');
    expect(container.textContent).toContain(
      'Belum ada pergerakan stok Bar pada periode ini.',
    );
    expect(container.textContent).not.toContain('Belum ada perubahan stok');
    const path = read.mock.calls.at(-1)![0];
    expect(path).toContain('view=history');
    expect(path).toContain('pageSize=20');
    expect(path).toContain('area=bar');
    await act(async () => button('Reset filter').click());
    expect(select('Area bahan').value).toBe('');
  });
  it('renders inventory search input directly open without collapsing to an icon button', async () => {
    await render();
    const searchInput = container.querySelector<HTMLInputElement>(
      'input[type="search"][aria-label="Cari bahan"]',
    );
    expect(searchInput).not.toBeNull();
    expect(container.querySelector('.searchToggleBtn')).toBeNull();
  });
});
