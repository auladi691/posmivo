'use client';
import { useState } from 'react';
import { CurrencyField, Modal } from './components';
import { ErrorLine, Form, useData } from './page';
import { api, type Row } from './lib';
import { SelectControl } from './select-control';
import { temperatureLabel, type Temperature } from './product-temperature';

export function TemperatureEditor({
  product,
  onClose,
}: {
  product: Row;
  onClose: () => void;
}) {
  const { data, error } = useData('/inventory?view=stock');
  const [enabled, setEnabled] = useState(Boolean(product.temperature_variants));
  const [tab, setTab] = useState<Temperature>('hot');
  const [variants, setVariants] = useState<
    Record<Temperature, { price: string; items: Row[] }>
  >(() => {
    const initial = (key: Temperature) => ({
      price: String(
        product.temperature_variants?.[key]?.price ?? product.price,
      ),
      items: (
        product.temperature_variants?.[key]?.items ??
        product.recipe ??
        []
      ).map((item: Row) => ({
        ingredientId: item.ingredientId,
        quantity: String(item.quantity),
        takeawayOnly: Boolean(item.takeawayOnly),
      })),
    });
    return { hot: initial('hot'), ice: initial('ice') };
  });
  const variant = variants[tab];
  const updateItems = (items: Row[]) =>
    setVariants((current) => ({
      ...current,
      [tab]: { ...current[tab], items },
    }));
  return (
    <Modal
      title={`Hot / Ice · ${product.name}`}
      subtitle="Atur varian suhu, harga, dan resep per varian"
      headerVariant="focused"
      mobileMode="fullscreen"
      dismissibleByBackdrop={false}
      onClose={onClose}
      className="temperatureDialog"
    >
      <p className="muted">
        Kasir wajib memilih salah satu suhu. Harga dan resep dihitung sesuai
        pilihan.
      </p>
      <ErrorLine error={error} />
      <Form
        label="Simpan pengaturan"
        successMessage="Pengaturan Hot / Ice tersimpan."
        submit={() => {
          if (
            enabled &&
            (['hot', 'ice'] as const).some((key) => !variants[key].items.length)
          )
            throw new Error(
              'Isi setidaknya satu bahan pada resep Hot dan resep Ice.',
            );
          return api(
            `/products/${product.id}/temperatures`,
            'PUT',
            enabled
              ? {
                  enabled: true,
                  variants: Object.fromEntries(
                    (['hot', 'ice'] as const).map((key) => [
                      key,
                      {
                        price: Number(variants[key].price),
                        items: variants[key].items.map((item) => ({
                          ingredientId: item.ingredientId,
                          quantity: Number(item.quantity),
                          takeawayOnly: Boolean(item.takeawayOnly),
                        })),
                      },
                    ]),
                  ),
                }
              : { enabled: false },
          );
        }}
        onDone={onClose}
      >
        <label className="checkRow">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          <span>Sediakan pilihan Hot dan Ice</span>
        </label>
        {enabled ? (
          <>
            {!product.temperature_variants && (
              <p className="formHint">
                Resep utama disalin untuk kedua suhu. Periksa keduanya, hapus es
                dari Hot, dan sesuaikan takaran sebelum menyimpan.
              </p>
            )}
            <div className="tabs" role="tablist" aria-label="Resep suhu">
              {(['hot', 'ice'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  aria-controls="temperature-recipe-panel"
                  id={`temperature-tab-${key}`}
                  tabIndex={tab === key ? 0 : -1}
                  className={tab === key ? 'selected' : ''}
                  onClick={() => setTab(key)}
                  onKeyDown={(event) => {
                    if (
                      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(
                        event.key,
                      )
                    ) {
                      event.preventDefault();
                      const next =
                        event.key === 'Home'
                          ? 'hot'
                          : event.key === 'End'
                            ? 'ice'
                            : key === 'hot'
                              ? 'ice'
                              : 'hot';
                      setTab(next);
                      document
                        .getElementById(`temperature-tab-${next}`)
                        ?.focus();
                    }
                  }}
                >
                  {temperatureLabel(key)} · {variants[key].items.length} bahan
                </button>
              ))}
            </div>
            <section
              id="temperature-recipe-panel"
              role="tabpanel"
              aria-labelledby={`temperature-tab-${tab}`}
            >
              <CurrencyField
                key={tab}
                label={`Harga jual ${temperatureLabel(tab)} (Rp)`}
                name={`${tab}Price`}
                value={variant.price}
                onChange={(price) =>
                  setVariants((current) => ({
                    ...current,
                    [tab]: { ...current[tab], price },
                  }))
                }
              />
              <h3>Resep {temperatureLabel(tab)} per porsi</h3>
              <p className="muted">
                Isi semua bahan untuk suhu ini. Resep utama tidak ikut
                ditambahkan.
              </p>
              {variant.items.map((item, index) => (
                <div className="recipeLine" key={`${tab}-${index}`}>
                  <SelectControl
                    aria-label={`Bahan ${temperatureLabel(tab)} ${index + 1}`}
                    required
                    value={item.ingredientId}
                    onChange={(event) =>
                      updateItems(
                        variant.items.map((row, i) =>
                          i === index
                            ? { ...row, ingredientId: event.target.value }
                            : row,
                        ),
                      )
                    }
                  >
                    <option value="">Pilih bahan</option>
                    {(data?.ingredients ?? [])
                      .filter((ingredient: Row) => ingredient.active)
                      .map((ingredient: Row) => (
                        <option key={ingredient.id} value={ingredient.id}>
                          {ingredient.name} ({ingredient.base_unit})
                        </option>
                      ))}
                  </SelectControl>
                  <input
                    aria-label={`Jumlah bahan ${temperatureLabel(tab)} ${index + 1}`}
                    type="number"
                    inputMode="decimal"
                    required
                    min="0.0001"
                    step="0.0001"
                    value={item.quantity}
                    onChange={(event) =>
                      updateItems(
                        variant.items.map((row, i) =>
                          i === index
                            ? { ...row, quantity: event.target.value }
                            : row,
                        ),
                      )
                    }
                  />
                  <label className="checkRow">
                    <input
                      type="checkbox"
                      aria-label={`Khusus bungkus bahan ${temperatureLabel(tab)} ${index + 1}`}
                      checked={Boolean(item.takeawayOnly)}
                      onChange={(event) =>
                        updateItems(
                          variant.items.map((row, i) =>
                            i === index
                              ? { ...row, takeawayOnly: event.target.checked }
                              : row,
                          ),
                        )
                      }
                    />
                    <span>Khusus bungkus/takeaway</span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Hapus bahan ${temperatureLabel(tab)} ${index + 1}`}
                    onClick={() =>
                      updateItems(variant.items.filter((_, i) => i !== index))
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateItems([
                    ...variant.items,
                    { ingredientId: '', quantity: '1', takeawayOnly: false },
                  ])
                }
              >
                Tambah bahan {temperatureLabel(tab)}
              </button>
              <p className="formHint">
                Perubahan hanya berlaku untuk pesanan baru. Pesanan yang sudah
                tersimpan tetap memakai resep sebelumnya.
              </p>
            </section>
          </>
        ) : (
          <p className="formHint">
            Menu memakai harga dan resep utama. Jika resep utama belum diisi,
            menu belum dapat dijual.
          </p>
        )}
      </Form>
    </Modal>
  );
}
