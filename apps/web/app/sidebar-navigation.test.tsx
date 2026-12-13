// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { FeedbackProvider } from './feedback';
import { api } from './lib';
import Home from './page';

vi.mock('./lib', async (original) => ({ ...(await original<typeof import('./lib')>()), api: vi.fn() }));
const { renderCashier } = vi.hoisted(() => ({ renderCashier: vi.fn() }));
vi.mock('./sales', () => ({
  Cashier: () => {
    renderCashier();
    return <input aria-label="Cart draft" />;
  },
  Orders: () => null,
  Shifts: () => null,
}));

it.each(['owner', 'waiter'])('keeps %s destinations reachable across tablet, desktop and phone', async (role) => {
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
    organization: { name: 'Test' }, outlets: [{ id: 'o1', name: 'Outlet' }],
    user: { sub: 'u1', displayName: 'Dwi', outletId: 'o1', role, permissions: ['orders.create', 'catalog.read'], features: ['catalog'], subscription: { package: 'pro' } },
  } : {});
  localStorage.setItem('posmivo:tablet-navigation', 'bottom');
  localStorage.setItem('posmivo:sidebar-collapsed', '1');
  localStorage.setItem('posmivo:coach:home:v1:u1', '1');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(<FeedbackProvider><Home /></FeedbackProvider>));
    const nav = host.querySelector('#main-navigation')!;
    const button = (id: string) => nav.querySelector<HTMLButtonElement>(`[data-nav-id="${id}"]`);
    const sidebar = nav.closest('.vdSidebar')!;
    const toggle = sidebar.querySelector<HTMLButtonElement>('.vdSidebarToggle')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar.hasAttribute('data-motion')).toBe(false);
    act(() => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar.querySelector('.vdSidebarOutlet .outletTrigger')).not.toBeNull();
    expect(nav).not.toBeNull();
    expect(button('settings')).toBeNull();
    expect(button('profile') !== null).toBe(role === 'owner');
    expect(button('features')).toBeNull();
    expect(button('cashier')?.textContent).toBe(role === 'waiter' ? 'Pesanan baru' : 'Kasir');
    act(() => button('cashier')!.click());
    const draft = host.querySelector<HTMLInputElement>('input[aria-label="Cart draft"]')!;
    draft.value = 'retained';
    const cashierButton = button('cashier');
    toggle.focus();
    renderCashier.mockClear();
    act(() => toggle.click());
    expect(renderCashier).not.toHaveBeenCalled();
    expect(button('cashier')).toBe(cashierButton);
    expect(document.activeElement).toBe(toggle);
    expect(sidebar.querySelector('.vdSidebarOutlet')).toBeNull();
    expect(sidebar.hasAttribute('data-motion')).toBe(true);
    expect(button('cashier')?.getAttribute('aria-label')).toBe(role === 'waiter' ? 'Pesanan baru' : 'Kasir');
    expect(button('cashier')?.getAttribute('aria-current')).toBe('page');
    expect(localStorage.getItem('posmivo:sidebar-collapsed')).toBe('1');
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
  } finally {
    act(() => root.unmount()); host.remove(); localStorage.clear();
    vi.restoreAllMocks(); vi.unstubAllGlobals();
  }
});
