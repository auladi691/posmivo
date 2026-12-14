// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { defaultRolePermissions } from '@pos/contracts/access';
import { FeedbackProvider } from './feedback';
import { api } from './lib';
import Home from './page';

vi.mock('./lib', async (original) => ({ ...(await original<typeof import('./lib')>()), api: vi.fn() }));
const { renderCashier } = vi.hoisted(() => ({ renderCashier: vi.fn() }));
vi.mock('./sales', () => ({ Cashier: () => { renderCashier(); return <input aria-label="Cart draft" />; }, Orders: () => null, Shifts: () => null }));

it('does not interpolate shell tracks or sidebar geometry during collapse', () => {
  const css = readFileSync('app/velodrome.css', 'utf8');
  for (const [, selector = '', body = ''] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/\.vdSidebar|\.vdShell(?:\s*,|\s*$|:not\(\.cashierShell\)\s*$)/.test(selector)) continue;
    for (const [, value] of body.matchAll(/transition(?:-property)?:\s*([^;]+);/g)) {
      expect(value, selector.trim()).not.toMatch(/\b(?:all|grid-template-columns|width|height|padding(?:-inline)?|--vd-sidebar-w)\b/);
    }
  }
});

it('uses the fixed dock and no card reveal timelines on workspace pages', () => {
  const css = ['app/velodrome.css', 'app/velodrome-hig.css'].map(path => readFileSync(path, 'utf8')).join('\n');
  expect(css).toMatch(/\.vdDockAnchor\s*\{\s*position:\s*fixed/);
  expect(css).not.toContain('[data-home-dock]');
  expect(css).not.toMatch(/animation:\s*(?:vd-rise|vd-hig-reveal)\b/);
});

it.each([
  ['owner', 'free'], ['owner', 'pro'], ['manager', 'pro'], ['cashier', 'free'], ['waiter', 'pro'],
] as const)('keeps %s (%s) destinations reachable across tablet, desktop and phone', async (role, plan) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const media = window.matchMedia('(max-width: 767px)');
  const original = window.matchMedia.bind(window);
  let width = 768;
  Object.defineProperty(media, 'matches', { configurable: true, get: () => width < 768 });
  vi.spyOn(window, 'matchMedia').mockImplementation(q => q === media.media ? media : original(q));
  const resize = (next: number) => act(() => { width = next; media.dispatchEvent(new Event('change')); });
  vi.mocked(api).mockImplementation(async path => path === '/auth/me' ? {
    organization: { name: 'Test' }, outlets: role === 'owner'
      ? [{ id: 'o1', name: 'Outlet' }, { id: 'o2', name: 'Cabang' }]
      : [{ id: 'o1', name: 'Outlet' }],
    user: { sub: 'u1', displayName: 'Dwi', outletId: 'o1', role, permissions: defaultRolePermissions[role], features: plan === 'free' ? ['catalog', 'reports'] : ['catalog', 'inventory', 'reports'], subscription: { package: plan } },
  } : path.startsWith('/dashboard?') ? Promise.reject(new Error('Ringkasan tidak tersedia'))
    : path === '/settings' ? { settings: { name: 'Test', discountPresets: [] }, flags: [] }
    : path === '/team' || path === '/audit' ? []
    : {});
  localStorage.removeItem('posmivo:sidebar-collapsed');
  localStorage.setItem('posmivo:tablet-navigation', 'bottom');
  localStorage.setItem('posmivo:coach:home:v1:u1', '1');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(<FeedbackProvider><Home /></FeedbackProvider>));
    const nav = host.querySelector('#main-navigation')!;
    const button = (id: string) => nav.querySelector<HTMLButtonElement>(`[data-nav-id="${id}"]`);
    expect(nav).not.toBeNull();
    expect(button('settings')).toBeNull();
    expect(button('profile')).toBeNull();
    expect(button('manage') !== null).toBe(role === 'owner');
    expect(button('team')).toBeNull();
    expect(button('audit')).toBeNull();
    expect(button('features')).toBeNull();
    expect(button('cashier')?.textContent).toBe(role === 'waiter' ? 'Pesanan baru' : 'Kasir');
    act(() => button('cashier')!.click());
    const draft = host.querySelector<HTMLInputElement>('input[aria-label="Cart draft"]')!;
    draft.value = 'retained';
    const navButton = button('cashier');
    const toggle = host.querySelector<HTMLButtonElement>('.vdSidebarToggle')!;
    expect(host.querySelector('.vdSidebarOutlet .outletTrigger')).not.toBeNull();
    toggle.focus();
    renderCashier.mockClear();
    act(() => toggle.click());
    expect(host.querySelector('.vdSidebarOutlet')).toBeNull();
    expect(renderCashier).not.toHaveBeenCalled();
    expect(button('cashier')).toBe(navButton);
    expect(document.activeElement).toBe(toggle);
    expect(button('cashier')?.getAttribute('aria-label')).toBe(role === 'waiter' ? 'Pesanan baru' : 'Kasir');
    expect(button('cashier')?.getAttribute('aria-current')).toBe('page');
    expect(localStorage.getItem('posmivo:sidebar-collapsed')).toBe('1');
    expect(nav.closest('.vdSidebar')?.hasAttribute('data-motion')).toBe(true);
    act(() => button('orders')!.click());
    expect(nav.closest('.vdSidebar')?.hasAttribute('data-motion')).toBe(false);
    act(() => button('cashier')!.click());
    resize(1200);
    expect(host.querySelector('#main-navigation')).toBe(nav);
    resize(767);
    expect(host.querySelector('#main-navigation')).toBeNull();
    expect(host.querySelector('nav[aria-label="Navigasi utama"]')).not.toBeNull();
    resize(768);
    expect(host.querySelector('.vdSidebarToggle')?.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('input[aria-label="Cart draft"]')).toBe(draft);
    expect(draft.value).toBe('retained');
    expect(localStorage.getItem('posmivo:tablet-navigation')).toBe('bottom');

    resize(390);
    const dock = host.querySelector('nav[aria-label="Navigasi utama"]')!;
    expect(dock.querySelector('[data-nav-id="more"]') !== null).toBe(role === 'cashier');
    const open = async (selector: string) => {
      const target = host.querySelector<HTMLButtonElement>(selector);
      expect(target).not.toBeNull();
      await act(async () => target!.click());
    };
    if (role === 'cashier') {
      await open('button[aria-label^="Notifikasi"]');
      expect(host.querySelector('h1')?.textContent).toBe('Notifikasi');
      expect(host.querySelector('.notificationPanel.isPage')).not.toBeNull();
      expect(host.querySelector('dialog[open]')).toBeNull();
      expect(host.querySelector('nav[aria-label="Navigasi utama"]')).toBeNull();
      await open('button[aria-label="Kembali"]');
      expect(host.querySelector('nav [aria-current="page"]')?.getAttribute('data-nav-id')).toBe('cashier');
    }
    if (role === 'owner' || role === 'manager') {
      await open('nav [data-nav-id="dashboard"]');
      if (host.querySelector('[aria-label="Tutup pemberitahuan"]')) await open('[aria-label="Tutup pemberitahuan"]');
      await open('[aria-label="Lihat semua menu"]');
    } else if (role === 'cashier') {
      expect(host.querySelector('[aria-label="Semua menu"]')).toBeNull();
      await open('[data-nav-id="more"]');
      expect(host.querySelector('[data-feature="account"]')).not.toBeNull();
    } else {
      await open('[aria-label="Semua menu"]');
    }
    const menu = host.querySelector('dialog[open]');
    expect(menu?.querySelector('h2')?.textContent).toBe('Semua menu');
    expect(menu?.querySelector('.mbsFooter')?.textContent).toContain('Keluar');
    expect(menu?.querySelector('[data-feature="support"]')).not.toBeNull();
    expect(menu?.querySelector('[data-feature="device"]')?.textContent).toContain('Data perangkat ini');
    expect(host.querySelector('nav[aria-label="Navigasi utama"]')).not.toBeNull();
    await open('[data-feature="account"]');
    expect(host.querySelector('nav[aria-label="Navigasi utama"]')).toBeNull();
    expect(host.querySelector('[aria-label="Profil akun"]')?.textContent).toContain('Keluar');
    expect(host.querySelector('dialog[open]')).toBeNull();
    await open('[aria-label="Kembali ke Semua menu"]');
    expect(host.querySelector('[data-feature="account"]')).not.toBeNull();
    expect(draft.value).toBe('retained');
    if (role === 'owner') {
      expect(host.querySelector('[data-feature="inventory"]')?.getAttribute('data-locked')).toBe(plan === 'free' ? 'true' : null);
      await open('[data-feature="manage"]');
      expect(host.querySelector('dialog.mbsDialog[open]')).toBeNull();
      for (const id of ['settings:identitas', 'settings:pembayaran', 'settings:struk', 'settings:pesanan', 'settings:fitur', 'settings:outlet', 'team', 'audit', 'subscription']) {
        await open(`[data-feature="${id}"]`);
        const selector = '[aria-label="Kembali ke Kelola toko"]';
        if (['team', 'audit', 'subscription'].includes(id)) resize(820);
        await open(selector);
        resize(390);
        expect(host.querySelector(`[data-feature="${id}"]`)).not.toBeNull();
      }
      await open('[aria-label="Kembali ke Semua menu"]');
      expect(host.querySelector('[data-feature="manage"]')).not.toBeNull();
    } else {
      expect(host.querySelector('[data-feature="manage"]')).toBeNull();
    }
  } finally {
    act(() => root.unmount()); host.remove(); localStorage.clear();
    vi.restoreAllMocks(); vi.unstubAllGlobals();
  }
}, 40_000);
