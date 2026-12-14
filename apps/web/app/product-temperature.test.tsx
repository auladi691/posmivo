// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { TemperatureChoices, temperatureProduct } from './product-temperature';

const product = {
  id: 'coffee',
  name: 'Kopi',
  price: 15000,
  temperature_variants: { hot: { price: 20000 }, ice: { price: 25000 } },
};

it('requires a temperature, prices each choice and keeps an ordinary menu unchanged', () => {
  expect(() => temperatureProduct(product)).toThrow('Pilih Hot atau Ice');
  expect(temperatureProduct(product, 'hot')).toMatchObject({
    id: 'coffee',
    name: 'Kopi · Hot',
    price: 20000,
    temperature: 'hot',
  });
  expect(temperatureProduct(product, 'ice')).toMatchObject({
    name: 'Kopi · Ice',
    price: 25000,
    temperature: 'ice',
  });
  expect(product.name).toBe('Kopi');
  const standard = { id: 'snack', name: 'Snack', price: 10000 };
  expect(temperatureProduct(standard)).toBe(standard);
  expect(() => temperatureProduct(standard, 'hot')).toThrow('sudah berubah');
});

it('starts unselected and offers one required radio group with separate prices', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const change = vi.fn();
  try {
    await act(async () =>
      root.render(
        <TemperatureChoices product={product} value="" onChange={change} />,
      ),
    );
    const radios = [
      ...container.querySelectorAll<HTMLInputElement>('input[type=radio]'),
    ];
    expect(radios).toHaveLength(2);
    expect(
      radios.every(
        (radio) =>
          radio.required && !radio.checked && radio.name === 'temperature',
      ),
    ).toBe(true);
    expect(container.textContent).toContain('20.000');
    expect(container.textContent).toContain('25.000');
    await act(async () => radios[0]!.click());
    expect(change).toHaveBeenCalledWith('hot');
    await act(async () =>
      root.render(
        <TemperatureChoices product={product} value="ice" onChange={change} />,
      ),
    );
    expect(radios[0]!.checked).toBe(false);
    expect(radios[1]!.checked).toBe(true);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});

it('preserves and toggles takeawayOnly on temperature recipe items', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = true;
    },
  );
  const { TemperatureEditor } = await import('./temperature-editor');
  const { AppContext } = await import('./store-workspace');
  const { FeedbackProvider } = await import('./feedback');
  const lib = await import('./lib');
  const apiSpy = vi.spyOn(lib, 'api').mockImplementation(async (path: string) => {
    if (path.startsWith('/inventory')) {
      return {
        ingredients: [
          { id: 'cup', name: 'Cup Takeaway', base_unit: 'pcs', active: true },
        ],
      };
    }
    return { ok: true };
  });
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () =>
      root.render(
        <FeedbackProvider>
          <AppContext.Provider
            value={{
              me: { user: { sub: 'u1', outletId: 'o1', permissions: [], features: [] } },
              refresh: async () => {},
              version: 0,
              changed: () => {},
              goTo: () => {},
              can: () => true,
              has: () => true,
              online: true,
              offlineQueue: { pending: 0, failed: 0, conflict: 0, total: 0 },
              refreshOfflineQueue: () => {},
              syncOfflineQueue: async () => {},
            }}
          >
            <TemperatureEditor
              product={{
                id: 'prod-1',
                name: 'Latte',
                price: 20000,
                temperature_variants: {
                  hot: {
                    price: 20000,
                    items: [{ ingredientId: 'cup', quantity: 1, takeawayOnly: false }],
                  },
                  ice: {
                    price: 22000,
                    items: [{ ingredientId: 'cup', quantity: 1, takeawayOnly: true }],
                  },
                },
              }}
              onClose={() => {}}
            />
          </AppContext.Provider>
        </FeedbackProvider>,
      ),
    );
    const hotCheck = container.querySelector<HTMLInputElement>(
      'input[aria-label="Khusus bungkus bahan Hot 1"]',
    )!;
    expect(hotCheck.checked).toBe(false);
    await act(async () => hotCheck.click());
    expect(hotCheck.checked).toBe(true);
    const form = container.querySelector('form')!;
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(apiSpy).toHaveBeenCalledWith(
      '/products/prod-1/temperatures',
      'PUT',
      {
        enabled: true,
        variants: {
          hot: {
            price: 20000,
            items: [{ ingredientId: 'cup', quantity: 1, takeawayOnly: true }],
          },
          ice: {
            price: 22000,
            items: [{ ingredientId: 'cup', quantity: 1, takeawayOnly: true }],
          },
        },
      },
    );
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
}, 20_000); // dynamic import of ./page takes ~4s under a loaded parallel suite
