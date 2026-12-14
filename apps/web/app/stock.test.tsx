// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { Catalog } from './stock';
import { FeedbackProvider } from './feedback';

vi.mock('./store-workspace', () => ({
  useApp: () => ({ can: () => true, has: () => true }),
  useData: () => ({
    data: {
      products: [
        { id: 'coffee', name: 'Kopi Susu', sku: 'COFFEE', price: 16000, active: true, options: [] },
        { id: 'tea', name: 'Teh Lemon', sku: 'TEA', price: 12000, active: true, options: [] },
      ],
      categories: [],
    },
  }),
  ErrorLine: () => null,
}));

it('filters the individual phone menu cards from the inline search field', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const media = vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: query === '(max-width: 767px)',
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true,
  }));
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(<FeedbackProvider><Catalog /></FeedbackProvider>));
    const list = container.querySelector('[aria-label="Daftar menu"]');
    expect(list?.className).toBe('mobileConsumerCards');
    expect(list?.querySelectorAll(':scope > article.mobileConsumerCard')).toHaveLength(2);
    const search = container.querySelector('input[type="search"][aria-label="Cari menu"]')!;
    expect(search).not.toBeNull();
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, 'TEA');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(list?.querySelectorAll(':scope > article.mobileConsumerCard')).toHaveLength(1);
    expect(list?.textContent).toContain('Teh Lemon');
  } finally {
    await act(async () => root.unmount());
    container.remove();
    media.mockRestore();
    vi.unstubAllGlobals();
  }
});
