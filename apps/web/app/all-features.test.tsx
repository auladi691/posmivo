// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/lib/design-system/i18n';
import { AllFeatures, FirstLaunch, HomeCoachMarks, PackageSummary, coachKey } from './all-features';
import { canOpenWorkspacePage, mobileDockIds } from './workspace-navigation';
import type { Row } from './lib';

function renderProfile(subscription?: Row) {
  act(() => root.render(<PackageSummary subscription={subscription} />));
  return container.querySelector('[aria-label="Paket langganan"]')!;
}

describe('PackageSummary', () => {
  it.each([
    [undefined, 'Status paket belum tersedia'], [{ package: 'pro', activeUntil: 'invalid' }, 'Status paket belum tersedia'],
    [{ package: 'pending' }, 'Menunggu pembayaran'], [{ package: 'lifetime' }, 'Beli putus'],
  ] as const)('tidak mengarang status aktif atau Free untuk %s', (sub, status) => {
    const card = renderProfile(sub);
    expect(card.textContent).toContain(status);
    expect(card.textContent).not.toMatch(/Aktif|Gratis selamanya|Upgrade ke Pro/);
  });

  it('hanya memberi banner pada Free, Pro dan Custom tanpa mengubah paket lama', () => {
    for (const name of ['Free', 'Pro', 'Custom']) {
      const card = renderProfile({ package: name.toLowerCase() });
      expect(card.getAttribute('data-tier')).toBe(name.toLowerCase());
      expect(card.querySelector('h2')?.textContent).toBe(`Paket ${name}`);
    }
    for (const pkg of ['starter', 'bisnis', 'lifetime', 'pending', 'unknown']) {
      expect(renderProfile({ package: pkg }).hasAttribute('data-tier')).toBe(false);
    }
    expect(renderProfile({ package: 'bisnis' }).textContent).toContain('Paket Bisnis');
  });

  it('menampilkan ringkasan Free tanpa aksi upgrade di akun', () => {
    expect(renderProfile({ package: 'free' }).textContent).toContain('Paket Free');
    expect(container.querySelector('button')).toBeNull();
  });

  it('membedakan Starter berbayar dari Free dan menampilkan batas tenggang sebenarnya', () => {
    vi.useFakeTimers();
    try {
      const sub = { package: 'starter', activeUntil: '2026-12-01T17:00:00Z', outletLimit: 1 };
      vi.setSystemTime(new Date('2026-12-01T16:59:59Z'));
      expect(renderProfile(sub).textContent).toContain('Aktif sampai 2 Des 2026');
      expect(container.textContent).not.toMatch(/Gratis selamanya|Upgrade ke Pro/);
      vi.setSystemTime(new Date(sub.activeUntil));
      expect(renderProfile(sub).textContent).toContain('Masa tenggang');
      vi.setSystemTime(new Date('2026-12-08T17:00:00Z'));
      expect(renderProfile(sub).textContent).toContain('Penjualan baru dibatasi');
    } finally { vi.useRealTimers(); }
  });
});


it('menjaga akses operasional saat native offline', () => {
  const access = { role: 'waiter', plan: 'pro', offline: true };
  expect(mobileDockIds('cashier')).toEqual(['cashier', 'orders', 'shifts']);
  expect(mobileDockIds('waiter')).toEqual(['orders', 'cashier']);
  expect(canOpenWorkspacePage('cashier', access)).toBe(true);
  expect(canOpenWorkspacePage('cashier', { ...access, plan: 'free' })).toBe(false);
  expect(canOpenWorkspacePage('manage', { ...access, role: 'owner' })).toBe(false);
});

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('AllFeatures', () => {
  it('menandai fitur terkunci paket dan meneruskan item yang dipilih', () => {
    const onOpen = vi.fn();
    act(() => root.render(<AllFeatures onOpen={onOpen} groups={[{ label: 'Kelola', items: [
      { id: 'catalog', label: 'Menu & resep', description: 'Menu' },
      { id: 'inventory', label: 'Persediaan', description: 'Stok', locked: true },
    ] }]} />));
    const locked = container.querySelector<HTMLButtonElement>('[data-feature="inventory"]')!;
    expect(locked.getAttribute('aria-label')).toBe('Persediaan, fitur Pro');
    act(() => locked.click());
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'inventory', locked: true }));
  });
});

function click(label: string) {
  const button = [...container.querySelectorAll('button')].find((b) => b.textContent === label);
  expect(button, label).toBeDefined();
  act(() => button!.click());
}

describe('HomeCoachMarks', () => {
  it('menampilkan intro sebelum login dan melewatinya saat kembali', () => {
    act(() => root.render(<FirstLaunch>Login</FirstLaunch>));
    expect(container.textContent).not.toContain('Login');
    expect(container.querySelector('dialog')).toBeNull();
    expect(container.querySelector('main h1')?.textContent).toBe('Selamat datang di Posmivo');
    click('Lanjut'); click('Lanjut'); click('Ke layar masuk');
    expect(container.textContent).toBe('Login');
    act(() => root.render(null));
    act(() => root.render(<FirstLaunch>Login</FirstLaunch>));
    expect(container.textContent).toBe('Login');
  });
  it('uses English guide text and keeps the sign-in action on the final step', () => {
    act(() => root.render(<I18nProvider initialLocale="en"><FirstLaunch>Login</FirstLaunch></I18nProvider>));
    expect(container.querySelector('main h1')?.textContent).toBe('Welcome to Posmivo');
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Step 1 of 3');
    click('Next');
    click('Next');
    expect(container.textContent).toContain('When your connection drops');
    click('Go to sign-in');
    expect(container.textContent).toBe('Login');
  });

  it('menyorot tombol yang ada, mengukur ulang pengganti, dan melewati target yang hilang', async () => {
    const shell = document.createElement('main');
    document.body.append(shell);
    const anchor = (id: string, x: number) => {
      const el = document.createElement('button');
      el.dataset.navId = id;
      el.getBoundingClientRect = () => new DOMRect(x, 80, 48, 48);
      shell.append(el);
      return el;
    };
    const orders = anchor('orders', 80);
    anchor('cashier', 160);
    try {
      act(() => root.render(<HomeCoachMarks userId="pelayan" role="waiter" />));
      expect(container.querySelector('h2')?.textContent).toBe('Daftar pesanan');
      const spot = () => container.querySelector<HTMLElement>('[data-guiding="true"] > [aria-hidden="true"]');
      expect(spot()?.style.left).toBe('76px');
      await act(async () => { orders.remove(); anchor('orders', 120); await new Promise(requestAnimationFrame); });
      await vi.waitFor(() => expect(spot()?.style.left).toBe('116px'));
      await act(async () => { shell.querySelector('[data-nav-id="orders"]')!.remove(); await new Promise(requestAnimationFrame); });
      await vi.waitFor(() => expect(container.querySelector('h2')?.textContent).toBe('Pesanan baru'));
      click('Selesai');
      expect(localStorage.getItem(coachKey('pelayan'))).toBeTruthy();
    } finally { shell.remove(); }
  });

  it('menunggu splash dan dialog lain lalu mengembalikan fokus setelah selesai tanpa target', async () => {
    const splash = document.createElement('div');
    splash.setAttribute('aria-label', 'Memuat Posmivo');
    const alert = document.createElement('dialog');
    const opener = document.createElement('button');
    document.body.append(opener, splash, alert);
    alert.showModal();
    try {
      opener.dataset.navId = 'orders';
      opener.getBoundingClientRect = () => new DOMRect(64, 80, 48, 48);
      act(() => root.render(<HomeCoachMarks userId="staf" role="staff" />));
      expect(container.textContent).toBe('');
      await act(async () => { splash.remove(); await new Promise(requestAnimationFrame); });
      expect(container.textContent).toBe('');
      await act(async () => { alert.close(); opener.focus(); await new Promise(requestAnimationFrame); });
      expect(document.activeElement?.textContent).toBe('Selesai');
      click('Selesai');
      expect(container.textContent).toBe('');
      expect(document.activeElement).toBe(opener);
    } finally { opener.remove(); splash.remove(); alert.remove(); }
  });

});
