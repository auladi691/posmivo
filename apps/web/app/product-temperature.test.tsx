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
