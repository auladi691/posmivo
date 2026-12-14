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

it.each([
  ['owner', 'free'], ['owner', 'pro'], ['manager', 'pro'], ['cashier', 'free'], ['waiter', 'pro'],
] as const)('keeps %s (%s) destinations reachable across tablet, desktop and phone', async (role, plan) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const media = window.matchMedia('(max-width: 767px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const original = window.matchMedia.bind(window);
  let width = 768;
  let reduce = false;
  Object.defineProperty(media, 'matches', { configurable: true, get: () => width < 768 });
  Object.defineProperty(reducedMotion, 'matches', { configurable: true, get: () => reduce });
  vi.spyOn(window, 'matchMedia').mockImplementation(q => {
    if (q === media.media) return media;
    if (q === reducedMotion.media) return reducedMotion;
    return original(q);
  });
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
  localStorage.setItem('posmivo:sidebar-collapsed', '1');
  localStorage.setItem('posmivo:tablet-navigation', 'bottom');
  localStorage.setItem('posmivo:coach:home:v1:u1', '1');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(<FeedbackProvider><Home /></FeedbackProvider>));
    const open = async (selector: string) => {
      const target = host.querySelector<HTMLButtonElement>(selector);
      expect(target, selector).not.toBeNull();
      await act(async () => target!.click());
    };
    if (host.querySelector('[aria-label="Tutup pemberitahuan"]')) await open('[aria-label="Tutup pemberitahuan"]');
    const nav = host.querySelector('#main-navigation')!;
    const button = (id: string) => nav.querySelector<HTMLButtonElement>(`[data-nav-id="${id}"]`);
    const sidebar = nav.closest('.vdSidebar')!;
    const toggle = sidebar.querySelector<HTMLButtonElement>('.vdSidebarToggle')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar.hasAttribute('data-motion')).toBe(false);
    expect(sidebar.querySelector('.vdSidebarOutlet')).toBeNull();
    act(() => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar.querySelector('.vdSidebarOutlet .outletTrigger')).not.toBeNull();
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
    if (role === 'owner') {
      await open('.vdSidebarOutlet button.outletTrigger');
      const outlets = sidebar.querySelector('[role="listbox"][aria-label="Daftar outlet"]');
      expect(outlets?.querySelector('[aria-selected="true"]')?.textContent).toBe('Outlet');
      expect(outlets?.querySelector('[aria-selected="false"]')?.textContent).toBe('Cabang');
    }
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
    expect(sidebar.hasAttribute('data-motion')).toBe(true);
    act(() => button('orders')!.click());
    expect(sidebar.hasAttribute('data-motion')).toBe(false);
    act(() => window.dispatchEvent(new Event('posmivo:back', { cancelable: true })));
    expect(button('cashier')?.getAttribute('aria-current')).toBe('page');
    expect(sidebar.hasAttribute('data-motion')).toBe(false);
    act(() => toggle.click());
    expect(sidebar.hasAttribute('data-motion')).toBe(true);
    const transitionEnd = new Event('transitionend', { bubbles: true });
    Object.defineProperty(transitionEnd, 'propertyName', { value: 'clip-path' });
    act(() => sidebar.dispatchEvent(transitionEnd));
    expect(sidebar.hasAttribute('data-motion')).toBe(false);
    reduce = true;
    act(() => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar.hasAttribute('data-motion')).toBe(false);
    resize(1200);
    expect(host.querySelector('#main-navigation')).toBe(nav);
    resize(767);
    expect(host.querySelector('#main-navigation')).toBeNull();
    expect(host.querySelector('nav[aria-label="Navigasi utama"]')).not.toBeNull();
    resize(768);
    expect(host.querySelector('.vdSidebarToggle')?.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('.vdSidebar')?.hasAttribute('data-motion')).toBe(false);
    expect(host.querySelector('input[aria-label="Cart draft"]')).toBe(draft);
    expect(draft.value).toBe('retained');
    expect(localStorage.getItem('posmivo:tablet-navigation')).toBe('bottom');

    resize(390);
    const dock = host.querySelector('nav[aria-label="Navigasi utama"]')!;
    expect(dock.querySelector('[data-nav-id="more"]') !== null).toBe(role === 'cashier');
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
