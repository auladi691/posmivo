// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/lib/design-system/theme';
import { FeedbackProvider } from './feedback';
import { api } from './lib';
import Home from './page';

vi.mock('./lib', async (original) => ({ ...(await original<typeof import('./lib')>()), api: vi.fn() }));
vi.mock('./sales', () => ({ Cashier: () => <input aria-label="Cart draft" />, Orders: () => null, Shifts: () => null }));

it.each(['owner', 'waiter'])('keeps %s destinations reachable across tablet, desktop and phone', async (role) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const media = window.matchMedia('(max-width: 767px)');
  const original = window.matchMedia.bind(window);
  let width = 768;
  Object.defineProperty(media, 'matches', { configurable: true, get: () => width < 768 });
  vi.spyOn(window, 'matchMedia').mockImplementation(q => q === media.media ? media : original(q));
  const resize = (next: number) => act(() => { width = next; media.dispatchEvent(new Event('change')); });
  vi.mocked(api).mockImplementation(async path => path === '/auth/me' ? {
    organization: { name: 'Test' }, outlets: [{ id: 'o1', name: 'Outlet' }],
    user: { sub: 'u1', displayName: 'Dwi', outletId: 'o1', role, permissions: ['orders.create', 'catalog.read'], features: ['catalog'], subscription: { package: 'pro' } },
  } : {});
  localStorage.setItem('posmivo:tablet-navigation', 'bottom');
  localStorage.setItem('posmivo:coach:home:v1:u1', '1');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(<ThemeProvider><FeedbackProvider><Home /></FeedbackProvider></ThemeProvider>));
    const nav = host.querySelector('#main-navigation')!;
    const button = (id: string) => nav.querySelector<HTMLButtonElement>(`[data-nav-id="${id}"]`);
    expect(nav).not.toBeNull();
    expect(button('settings')).toBeNull();
    expect(button('profile') !== null).toBe(role === 'owner');
    expect(button('features')).toBeNull();
    expect(button('cashier')?.textContent).toBe(role === 'waiter' ? 'Pesanan baru' : 'Kasir');
    act(() => button('cashier')!.click());
    const draft = host.querySelector<HTMLInputElement>('input[aria-label="Cart draft"]')!;
    draft.value = 'retained';
    act(() => host.querySelector<HTMLButtonElement>('.vdSidebarToggle')!.click());
    expect(button('cashier')?.getAttribute('aria-label')).toBe(role === 'waiter' ? 'Pesanan baru' : 'Kasir');
    expect(button('cashier')?.getAttribute('aria-current')).toBe('page');
    expect(localStorage.getItem('posmivo:sidebar-collapsed')).toBe('1');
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
  } finally {
    act(() => root.unmount()); host.remove(); localStorage.clear();
    vi.restoreAllMocks(); vi.unstubAllGlobals();
  }
});
