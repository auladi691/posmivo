// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { FeedbackProvider } from './feedback';
import { api } from './lib';
import { SupportTickets } from './support';

vi.mock('./lib', () => ({ api: vi.fn() }));
vi.mock('./store-workspace', () => ({ Form: () => null }));
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('menyediakan kontak bantuan saat offline tanpa menyertakan isi laporan', async () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(<FeedbackProvider><SupportTickets online={false} /></FeedbackProvider>));
    expect(api).not.toHaveBeenCalled();
    const trigger = container.querySelector<HTMLButtonElement>('[role="combobox"][aria-label="Status laporan"]')!;
    vi.stubGlobal('innerWidth', 390);
    try {
      await act(async () => trigger.click());
      const list = container.querySelector('[role="listbox"]');
      expect(list?.querySelector('strong')?.textContent).toBe('Status laporan');
      await act(async () => list?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(trigger);
    } finally {
      vi.unstubAllGlobals();
    }
    const link = container.querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]');
    expect(link?.textContent).toBe('Chat via WhatsApp');
    expect(link?.href).toBe('https://wa.me/62895364463252');
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Tidak ada koneksi');
  } finally {
    act(() => root.unmount());
    container.remove();
  }
});
