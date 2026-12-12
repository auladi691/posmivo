'use client';
import type { Row } from './lib';
import { rupiah } from './lib';

export type Temperature = 'hot' | 'ice';
export const temperatureLabel = (key: Temperature) =>
  key === 'hot' ? 'Hot' : 'Ice';

export function temperatureProduct(product: Row, key?: Temperature): Row {
  if (!product.temperature_variants) {
    if (key)
      throw new Error('Pilihan Hot / Ice sudah berubah. Pilih ulang menu.');
    return product;
  }
  if (!key || !product.temperature_variants[key])
    throw new Error('Pilih Hot atau Ice terlebih dahulu.');
  return {
    ...product,
    temperature: key,
    name: `${product.name} · ${temperatureLabel(key)}`,
    price: Number(product.temperature_variants[key].price),
  };
}

export function TemperatureChoices({
  product,
  value,
  onChange,
  allowSoldOut = false,
}: {
  product: Row;
  value: Temperature | '';
  onChange: (value: Temperature) => void;
  /** Stok negatif diizinkan: suhu yang habis tetap bisa dipilih, hanya diberi label. */
  allowSoldOut?: boolean;
}) {
  const soldOut = (key: Temperature) => (product.sold_out_temperatures ?? []).includes(key);
  return (
    <fieldset className="temperatureChoices">
      <legend>
        Pilih suhu <span className="muted">· wajib</span>
      </legend>
      <div className="temperatureChoiceGrid">
        {(['hot', 'ice'] as const).map((key) => (
          <label
            key={key}
            className={`temperatureChoice ${value === key ? 'isSelected' : ''}`}
          >
            <input
              type="radio"
              name="temperature"
              value={key}
              required
              checked={value === key}
              disabled={soldOut(key) && !allowSoldOut}
              onChange={() => onChange(key)}
            />
            <span>
              <strong>{temperatureLabel(key)}</strong>
              <small>{soldOut(key) ? 'Habis' : key === 'hot' ? 'Panas' : 'Dingin'}</small>
            </span>
            <strong>{rupiah(product.temperature_variants[key].price)}</strong>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
