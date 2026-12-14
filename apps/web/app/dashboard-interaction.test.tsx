// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardAnalytics } from './dashboard-analytics';
import { DashboardChart } from './dashboard-chart';
import { DashboardOperations } from './dashboard-operations';
import { DashboardActivity } from './dashboard-activity';
import { api, type Row } from './lib';
import Home, { AppContext, ShiftHeaderControl } from './store-workspace';
import { FeedbackProvider } from './feedback';
import { defaultRolePermissions } from '@pos/contracts/access';
vi.mock('./sales', () => ({ Cashier: () => null, Orders: () => null, Shifts: () => null }));
vi.mock('./lib', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lib')>()),
  api: vi.fn(),
}));

let container: HTMLDivElement, root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.mocked(api).mockReset();
});
const rows = [
  { day: '2026-10-29', revenue: 100, orders: 1, profit: 20 },
  { day: '2026-10-30', revenue: 300, orders: 3, profit: 60 },
];
const click = async (text: string) =>
  act(async () => {
    const button = [...container.querySelectorAll('button')].find(
      (b) => b.textContent === text,
    );
    expect(button, text).toBeDefined();
    button!.click();
  });

const clickButtonByAriaLabel = async (label: string) =>
  act(async () => {
    const button = container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    expect(button, label).not.toBeNull();
    button!.click();
  });

describe('Ringkasan sesuai referensi', () => {
  it('menyapa pengguna dan menempatkan filter outlet serta periode di atas Penjualan lunas pada ponsel', async () => {
    const matchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
      matchMedia(query === '(max-width: 767px)' ? 'all' : query),
    );
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-30T12:00:00Z'));
    const openOutlet = vi.fn();
    const changePeriod = vi.fn();
    const render = (hasOutlets = true) => (
      <DashboardAnalytics
        days={1}
        trend={rows}
        outletName="Kedai Teh Tarik Cabang Taman Kota"
        userName="Pemilik Uji"
        timezone="Asia/Jakarta"
        onOpenOutletPicker={hasOutlets ? openOutlet : undefined}
        onPeriodChange={changePeriod}
        openBills={[{ id: 'open-1', grand_total: 900 }]}
      />
    );
    try {
      await act(async () => root.render(render()));
      const hero = container.querySelector('.mobileZenithHero')!;
      const sales = container.querySelector('section[aria-label="Penjualan lunas"]')!;
      expect(hero.querySelector('h2')?.textContent).toBe('Pemilik Uji');
      expect(hero.textContent).toContain('Selamat malam,');
      expect(hero.querySelector('time')?.dateTime).toBeTruthy();
      expect(hero.querySelector('button')).toBeNull();
      const filters = sales.previousElementSibling!;
      const outletLabel = 'Daftar outlet: Kedai Teh Tarik Cabang Taman Kota';
      expect([...filters.querySelectorAll('button')].map((button) => button.getAttribute('aria-label')))
        .toEqual([outletLabel, expect.stringMatching(/^Rentang tanggal:/)]);
      await clickButtonByAriaLabel(outletLabel);
      expect(openOutlet).toHaveBeenCalledOnce();
      const periodTrigger = filters.querySelector<HTMLButtonElement>('button[aria-label^="Rentang tanggal:"]')!;
      await act(async () => periodTrigger.click());
      const sheet = document.querySelector('dialog')!;
      expect(sheet.open).toBe(true);
      const preset = [...sheet.querySelectorAll('button')].find((button) => button.textContent === '7 hari')!;
      await act(async () => preset.click());
      expect(changePeriod).toHaveBeenCalledWith(7);
      expect(document.activeElement).toBe(periodTrigger);
      expect(sales.querySelector('button[aria-label^="Rentang tanggal:"]')).toBeNull();
      expect(sales.querySelector('.mobileZenithBalanceAmount')?.textContent).toMatch(/Rp\s*300/);
      expect([...sales.querySelectorAll('dd')].slice(0, 2).map((cell) => cell.textContent)).toEqual(['3', 'Rp100']);
      expect(container.querySelector('section[aria-label="Tagihan terbuka"]')?.textContent).toMatch(/Rp\s*900/);
      await act(async () => root.render(render(false)));
      expect(filters.querySelector(`button[aria-label="${outletLabel}"]`)).toBeNull();
      expect(filters.textContent).toContain('Kedai Teh Tarik Cabang Taman Kota');
      vi.setSystemTime(new Date('2026-10-30T01:00:00Z'));
      await act(async () => root.render(render()));
      expect(hero.textContent).toContain('Selamat pagi,');
    } finally {
      vi.useRealTimers();
      vi.mocked(window.matchMedia).mockRestore();
    }
  }, 15_000);
  it('menyediakan status dan aksi shift saat offline, memuat, dan mencoba lagi di Penjualan lunas', async () => {
    const matchMedia = window.matchMedia.bind(window);
    const media = vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
      matchMedia(query === '(max-width: 767px)' ? 'all' : query),
    );
    const request = vi.mocked(api);
    const openShiftModal = vi.fn();
    let resolveStatus!: (value: Row) => void;
    request.mockRejectedValueOnce(new Error('offline'));
    request.mockImplementationOnce(() => new Promise((resolve) => { resolveStatus = resolve; }));
    const render = (permitted = true, entitled = true, outlet = 'active') => (
      <AppContext.Provider value={{
        me: { user: { sub: 'dashboard-shifts', outletId: outlet } },
        refresh: async () => {}, version: 0, changed: vi.fn(), goTo: vi.fn(),
        can: (key) => permitted && key === 'sales.create',
        has: (key) => entitled && key === 'shifts',
        online: false, offlineQueue: { pending: 0, failed: 0, conflict: 0, total: 0 },
        refreshOfflineQueue: vi.fn(), syncOfflineQueue: async () => {}, openShiftModal,
      }}>
        <DashboardAnalytics days={1} trend={rows} outletName="Kedai" online={false} onPeriodChange={vi.fn()}
          mobileShiftControl={permitted && entitled ? <ShiftHeaderControl placement="dashboard-sales" /> : undefined} />
      </AppContext.Provider>
    );
    const footer = () => container.querySelector('section[aria-label="Penjualan lunas"] footer');
    try {
      await act(async () => root.render(render(false)));
      expect(footer()).toBeNull();
      await act(async () => root.render(render(true, false)));
      expect(footer()).toBeNull();
      expect(request).not.toHaveBeenCalled();
      act(() => root.render(render()));
      expect(footer()?.textContent).toContain('Memeriksa shift');
      expect(footer()?.querySelector('button')).toBeNull();
      await act(async () => {});
      expect(footer()?.querySelector('[role="status"]')?.textContent).toBe('Status shift tidak tersedia');
      expect(footer()?.querySelector('button')?.textContent).toBe('Coba lagi');
      await act(async () => footer()?.querySelector('button')?.click());
      expect(openShiftModal).not.toHaveBeenCalled();
      await act(async () => resolveStatus({ shifts: [{ id: 'aktif', closed_at: null }] }));
      expect(request.mock.calls).toEqual([['/shifts'], ['/shifts']]);
      expect(footer()?.querySelector('[role="status"]')?.textContent).toBe('Shift aktif');
      expect(footer()?.querySelector('button[data-button-variant="danger-solid"]')?.textContent).toBe('Tutup shift');
      expect(footer()?.querySelectorAll('button')).toHaveLength(1);
      await act(async () => footer()?.querySelector('button')?.click());
      expect(openShiftModal).toHaveBeenCalledExactlyOnceWith('auto');

      request.mockResolvedValueOnce({ shifts: [] });
      await act(async () => root.render(render(true, true, 'closed')));
      expect(footer()?.querySelector('[role="status"]')?.textContent).toBe('Belum ada shift aktif');
      expect(footer()?.querySelector('button[data-button-variant="primary"]')?.textContent).toBe('Buka shift');
    } finally {
      media.mockRestore();
    }
  });
  it.each([
    { shifts: [], label: 'Buka shift', variant: 'primary' },
    { shifts: [{ id: 'aktif', closed_at: null }], label: 'Tutup shift', variant: 'danger-solid' },
  ])('menempatkan $label tepat sekali di ponsel, tablet, dan desktop; membuka dialog bersama', async ({ shifts, label, variant }) => {
    const matchMedia = window.matchMedia.bind(window);
    const breakpoint = matchMedia('(max-width: 767px)');
    let width = 768;
    Object.defineProperty(breakpoint, 'matches', { get: () => width < 768 });
    const media = vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
      query === breakpoint.media ? breakpoint : matchMedia(query),
    );
    const sub = `responsive-shift-${variant}`;
    const coachKey = `posmivo:coach:home:v1:${sub}`;
    localStorage.setItem(coachKey, '1');
    vi.mocked(api).mockImplementation(async (path) => path === '/auth/me' ? {
      organization: { name: 'Kedai' }, outlets: [{ id: 'o1', name: 'Kedai' }],
      user: { sub, displayName: 'Dwi', outletId: 'o1', role: 'owner', permissions: defaultRolePermissions.owner, features: ['catalog', 'reports', 'shifts'], subscription: { package: 'pro' } },
    } : path === '/shifts' ? { shifts } : path.startsWith('/dashboard?') ? { activity: [], openShifts: shifts } : path === '/catalog?sellable=true' ? { categories: [], products: [] } : {});
    const action = () => {
      const buttons = [...container.querySelectorAll('button')].filter((button) => /^(Buka|Tutup) shift$/.test(button.textContent ?? ''));
      expect(buttons).toHaveLength(1);
      const [button] = buttons;
      expect(button?.textContent).toBe(label);
      expect(button?.dataset.buttonVariant).toBe(variant);
      return button!;
    };
    const resize = (next: number) => act(() => { width = next; breakpoint.dispatchEvent(new Event('change')); });
    try {
      await act(async () => root.render(<FeedbackProvider><Home /></FeedbackProvider>));
      expect(action().parentElement?.previousElementSibling?.querySelector('h1')?.textContent).toBe('Dwi');
      expect(action().closest('.vdHero')).not.toBeNull();
      resize(767);
      expect(action().closest('section[aria-label="Penjualan lunas"]')).not.toBeNull();
      await act(async () => action().click());
      const dialog = document.querySelector<HTMLDialogElement>('dialog[open]')!;
      expect(dialog.querySelector(`#${dialog.getAttribute('aria-labelledby')}`)?.textContent).toBe(label);
      resize(769);
      expect(dialog.open).toBe(true);
      await act(async () => dialog.dispatchEvent(new Event('cancel', { cancelable: true })));
      resize(1200);
      expect(action().closest('.vdHero')).not.toBeNull();
      expect(container.querySelector('section[aria-label="Penjualan lunas"] footer')).toBeNull();
    } finally {
      localStorage.removeItem(coachKey);
      media.mockRestore();
    }
  });
  it('mengubah periode lewat tombol preset dan memilih rentang tanggal khusus', async () => {
    const change = vi.fn(),
      range = vi.fn();
    await act(async () =>
      root.render(
        <DashboardAnalytics
          days={7}
          trend={rows}
          onPeriodChange={change}
          onCustomRangeChange={range}
        />,
      ),
    );
    const startTrigger = container.querySelector<HTMLButtonElement>(
      'button[aria-label^="Rentang tanggal:"]',
    )!;
    expect(container.querySelectorAll('button[aria-haspopup="dialog"]')).toHaveLength(1);
    expect(container.querySelector('[aria-label="Pilihan periode cepat"]')).toBeNull();
    await act(async () => startTrigger.click());
    const activePreset = container.querySelector<HTMLButtonElement>(
      'button[aria-pressed="true"]',
    );
    expect(activePreset?.textContent).toBe('7 hari');
    await click('30 hari');
    expect(change).toHaveBeenCalledWith(30);
    expect(range).not.toHaveBeenCalled();
    expect(startTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(startTrigger);
    await act(async () => startTrigger.click());
    expect(
      container.querySelector('[role="group"][aria-label="Tanggal"]'),
    ).not.toBeNull();

    const enabledDays = [
      ...container.querySelectorAll<HTMLButtonElement>(
        '[role="group"][aria-label="Tanggal"] button[data-date]:not(:disabled)',
      ),
    ];
    const startBtn = enabledDays[0]!;
    const endBtn = enabledDays[Math.min(4, enabledDays.length - 1)]!;
    const startIso = startBtn.dataset.date!;
    const endIso = endBtn.dataset.date!;
    await act(async () => startBtn.click());
    await act(async () => endBtn.click());
    await click('Terapkan');
    expect(range).toHaveBeenCalledWith(startIso, endIso);
  }, 15_000);
  it('mengganti metrik grafik tanpa mengubah angka KPI atau memanggil pemuatan periode', async () => {
    const change = vi.fn();
    await act(async () =>
      root.render(
        <DashboardAnalytics days={1} trend={rows} onPeriodChange={change} />,
      ),
    );
    const kpi = container.querySelector(
      'section[aria-label="Penjualan lunas"]',
    )!.textContent;
    await clickButtonByAriaLabel('Metrik grafik');
    await click('Laba');
    expect(container.textContent).toContain('Tren laba kotor');
    const slider = container.querySelector('input[type="range"]')!;
    await act(async () => (slider as HTMLInputElement).focus());
    expect(container.querySelector('output')?.textContent).toContain('60');
    expect(
      container.querySelector('section[aria-label="Penjualan lunas"]')!
        .textContent,
    ).toBe(kpi);
    expect(change).not.toHaveBeenCalled();
  });
  it('menampilkan tanggal dan nilai yang dipilih, lalu tidak membawa tanggal lama ke periode berbeda', async () => {
    const render = (data: typeof rows, metric = 'revenue') =>
      root.render(
        <DashboardChart
          rows={data}
          metric={metric}
          formatValue={(value) => `Nilai ${value}`}
        />,
      );
    await act(async () => render(rows));
    const slider = container.querySelector('input')!;
    await act(async () => {
      slider.focus();
    });
    expect(container.querySelector('output')?.textContent).toBe(
      '30 OktNilai 300',
    );
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!;
      setter.call(slider, '0');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(container.querySelector('output')?.textContent).toBe(
      '29 OktNilai 100',
    );
    await act(async () => render(rows, 'profit'));
    expect(container.querySelector('output')?.textContent).toBe(
      '29 OktNilai 20',
    );
    await act(async () =>
      render([{ day: '2026-09-01', revenue: 10, orders: 1, profit: 2 }]),
    );
    expect(container.querySelector('output')).toBeNull();
    expect(
      container.querySelector('input')?.getAttribute('aria-valuetext'),
    ).toBe('1 Sep, Nilai 10');
  });
  it('tidak menyatakan kondisi normal ketika shift hari sebelumnya belum ditutup', async () => {
    await act(async () =>
      root.render(
        <DashboardOperations
          data={{
            openShifts: [
              {
                id: 's',
                opened_at: '2026-01-01T03:00:00Z',
                opening_cash: 10,
                cash_sales: 20,
                cash_movements: 0,
                display_name: 'Kasir',
              },
            ],
            lowStock: [],
            menuReadiness: { active: 2, ready: 2, drafts: 0 },
          }}
          has={() => true}
          can={() => true}
          goTo={() => {}}
        />,
      ),
    );
    expect(container.textContent).toContain('Perlu perhatian');
    expect(container.textContent).toContain(
      'Shift hari sebelumnya belum ditutup.',
    );
    expect(container.textContent).not.toContain('Semua sistem siap');
  });
  it('menjaga pesanan tidak lunas dan pembatalan tetap berbeda dari pembayaran sukses', async () => {
    await act(async () =>
      root.render(
        <DashboardActivity
          rows={[
            {
              id: 'a',
              order_type: 'dine_in',
              table_number: '2',
              created_at: '2026-10-30T01:00:00Z',
              customer_name: 'Rina',
              status: 'open',
              grand_total: 100,
            },
            {
              id: 'b',
              order_type: 'takeaway',
              created_at: '2026-10-30T01:00:00Z',
              status: 'voided',
              grand_total: 200,
            },
          ]}
        />,
      ),
    );
    const links = container.querySelectorAll('li button');
    expect(links[0]?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(links[0]?.textContent).toContain('Meja 2');
    expect(links[0]?.textContent).toContain('Belum lunas');
    expect(links[1]?.textContent).toContain('Dibatalkan');
    expect(container.textContent).not.toContain('Sudah dibayar');
  });
  it('membatasi aktivitas menjadi lima dan membuka rincian dalam dialog tanpa tautan tab baru', async () => {
    const order = {
      id: '1',
      order_type: 'dine_in',
      table_number: '3',
      customer_name: 'Rina',
      status: 'paid',
      created_at: '2026-10-30T01:00:00Z',
      subtotal: 100,
      grand_total: 100,
    };
    vi.mocked(api).mockResolvedValue({
      order,
      items: [
        {
          id: 'i',
          quantity: 1,
          product_name_snapshot: 'Kopi',
          line_total: 100,
        },
      ],
      payments: [{ id: 'p', method: 'cash', amount: 100 }],
    });
    await act(async () =>
      root.render(
        <DashboardActivity
          rows={Array.from({ length: 7 }, (_, index) => ({
            ...order,
            id: String(index + 1),
          }))}
        />,
      ),
    );
    expect(container.querySelectorAll('li button')).toHaveLength(5);
    expect(container.querySelector('a')).toBeNull();
    const button = container.querySelector('li button') as HTMLButtonElement;
    button.focus();
    await act(async () => button.click());
    expect(api).toHaveBeenCalledWith('/sales/1');
    expect(container.querySelector('dialog')?.textContent).toContain(
      '1 × Kopi',
    );
    expect(container.querySelector('dialog')?.textContent).toContain('Rina');
    await act(async () =>
      (
        container.querySelector(
          '[aria-label="Tutup dialog"]',
        ) as HTMLButtonElement
      ).click(),
    );
    expect(container.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });
  it('menawarkan coba lagi bila detail gagal dimuat', async () => {
    vi.mocked(api)
      .mockRejectedValueOnce(new Error('Koneksi terputus.'))
      .mockResolvedValueOnce({
        order: {
          id: 'a',
          order_type: 'takeaway',
          created_at: '2026-10-30T01:00:00Z',
          status: 'open',
          grand_total: 10,
        },
        items: [],
        payments: [],
      });
    await act(async () =>
      root.render(
        <DashboardActivity
          rows={[
            {
              id: 'a',
              order_type: 'takeaway',
              created_at: '2026-10-30T01:00:00Z',
              status: 'open',
              grand_total: 10,
            },
          ]}
        />,
      ),
    );
    await act(async () =>
      (container.querySelector('li button') as HTMLButtonElement).click(),
    );
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'Koneksi terputus.',
    );
    await click('Coba lagi');
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.querySelector('dialog')?.textContent).toContain(
      'Belum lunas',
    );
    expect(api).toHaveBeenCalledTimes(2);
  });
  it('menampilkan tiga menu terlaris tanpa batang progres', async () => {
    await act(async () =>
      root.render(
        <DashboardAnalytics
          days={7}
          trend={rows}
          onPeriodChange={() => {}}
          products={Array.from({ length: 5 }, (_, index) => ({
            product_id: String(index),
            name: `Menu ${index + 1}`,
            quantity: 5 - index,
          }))}
        />,
      ),
    );
    expect(container.querySelectorAll('[aria-label^="Urutan"]')).toHaveLength(
      3,
    );
    expect(container.textContent).toContain('Menu 3');
    expect(container.textContent).not.toContain('Menu 4');
    expect(container.querySelector('[role="progressbar"]')).toBeNull();
    expect(container.querySelector('[class*="productBar"]')).toBeNull();
  });
  it('membuka detail pesanan saat baris tagihan terbuka diklik dan menampilkan provider pembayaran di aktivitas', async () => {
    vi.mocked(api).mockResolvedValue({
      order: {
        id: 'bill-1',
        order_type: 'dine_in',
        table_number: '7',
        customer_name: 'Hani',
        status: 'open',
        created_at: '2026-11-10T01:00:00Z',
        subtotal: 94000,
        grand_total: 94000,
      },
      items: [
        {
          id: 'i-1',
          quantity: 2,
          product_name_snapshot: 'Es Kopi Susu',
          line_total: 94000,
        },
      ],
      payments: [],
    });
    await act(async () =>
      root.render(
        <DashboardAnalytics
          days={7}
          trend={rows}
          onPeriodChange={() => {}}
          openBills={[
            {
              id: 'bill-1',
              order_type: 'dine_in',
              table_number: '7',
              customer_name: 'Hani',
              grand_total: 94000,
              created_at: '2026-11-10T01:00:00Z',
            },
          ]}
          orders={
            <DashboardActivity
              rows={[
                {
                  id: 'act-1',
                  order_type: 'takeaway',
                  created_at: '2026-11-26T10:00:00Z',
                  customer_name: 'Sari',
                  status: 'paid',
                  method: 'qris_static',
                  provider_name: 'BCA',
                  cashier_name: 'Arsyila',
                  grand_total: 60000,
                },
              ]}
            />
          }
        />,
      ),
    );
    expect(container.textContent).toContain('QRIS BCA');
    const billButton = container.querySelector<HTMLButtonElement>(
      'section[aria-label="Tagihan terbuka"] button[aria-haspopup="dialog"]',
    );
    expect(billButton).not.toBeNull();
    expect(billButton?.textContent).toContain('Meja 7');
    await act(async () => billButton!.click());
    expect(api).toHaveBeenCalledWith('/sales/bill-1');
    expect(container.querySelector('dialog')?.textContent).toContain(
      '2 × Es Kopi Susu',
    );
  });
});
