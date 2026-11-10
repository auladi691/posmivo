'use client';
import { DataTransfer } from './data-transfer';
import { SelectControl } from './select-control';
import { useRef, useState } from 'react';
import { api, date, number, Row, rupiah, today } from './lib';
import { CurrencyField, Empty, Field, Modal, Table } from './components';
import { useFeedback } from './feedback';
import { TemperatureEditor } from './temperature-editor';
import { ProductImage } from './product-image';
import { compressImageFile, formatFileSize } from './image-upload';
import { ErrorLine, Form, Heading, useApp, useData } from './page';

function ProductImageField({ initialUrl = '' }: { initialUrl?: string }) {
  const [imageUrl, setImageUrl] = useState(initialUrl);
  const [statusNote, setStatusNote] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [failedUrl, setFailedUrl] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploadError('');
    setUploading(true);
    try {
      const result = await compressImageFile(file, 'product');
      setImageUrl(result.dataUrl);
      setFailedUrl('');
      setStatusNote(
        `Foto baru siap disimpan (${formatFileSize(result.compressedBytes)} · ${result.width}×${result.height} px).`,
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal memproses foto produk.',
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="field">
      <span>Foto produk (opsional)</span>
      <input type="hidden" name="imageUrl" value={imageUrl} />
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = '';
        }}
      />
      <div className="qrisUploadContainer">
        {!imageUrl ? (
          <div className="qrisUploadEmpty">
            <button
              type="button"
              className="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                width="18"
                height="18"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              {uploading ? 'Memproses foto…' : 'Unggah foto produk'}
            </button>
            <p className="footnote">
              Pilih berkas gambar PNG, JPG, atau WebP. Otomatis diringankan agar
              cepat dimuat tanpa pecah.
            </p>
          </div>
        ) : failedUrl === imageUrl ? (
          <div className="qrisSettingsPreview" role="alert">
            <div className="qrisPreviewContent">
              <strong>Foto produk tidak dapat dimuat</strong>
              <p>Berkas gambar mungkin rusak atau tidak didukung.</p>
              <div className="qrisActionButtons">
                <button
                  type="button"
                  className="button"
                  disabled={uploading}
                  onClick={() => inputRef.current?.click()}
                >
                  Pilih berkas lain
                </button>
                <button
                  type="button"
                  className="button qrisDeleteBtn"
                  disabled={uploading}
                  onClick={() => {
                    setImageUrl('');
                    setFailedUrl('');
                    setStatusNote('');
                  }}
                >
                  Hapus foto
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="qrisSettingsPreview" aria-live="polite">
            <img
              src={imageUrl}
              alt="Pratinjau foto produk"
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(imageUrl)}
            />
            <div className="qrisPreviewContent">
              <strong>Pratinjau foto produk</strong>
              <p>
                {statusNote || 'Foto produk tersimpan untuk katalog kasir.'}
              </p>
              <div className="qrisActionButtons">
                <button
                  type="button"
                  className="button"
                  disabled={uploading}
                  onClick={() => inputRef.current?.click()}
                >
                  {uploading ? 'Memproses…' : 'Ganti foto'}
                </button>
                <button
                  type="button"
                  className="button qrisDeleteBtn"
                  disabled={uploading}
                  onClick={() => {
                    setImageUrl('');
                    setFailedUrl('');
                    setStatusNote('');
                  }}
                >
                  Hapus foto
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {uploadError && (
        <small className="fieldError" role="alert">
          {uploadError}
        </small>
      )}
    </div>
  );
}

export function Catalog() {
  const { confirm } = useFeedback();
  const { data, error } = useData('/catalog');
  const { can, has, changed } = useApp();
  const [modal, setModal] = useState(''),
    [selected, setSelected] = useState<Row | null>(null),
    [search, setSearch] = useState(''),
    [categoryFilter, setCategoryFilter] = useState('');
  const done = () => {
    setModal('');
    setSelected(null);
    changed();
  };
  const products =
    data?.products.filter((p: Row) => {
      const matchesSearch = `${p.name} ${p.sku}`
        .toLowerCase()
        .includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (categoryFilter === '__none__') return !p.category_id;
      if (categoryFilter) return p.category_id === categoryFilter;
      return true;
    }) ?? [];
  return (
    <>
      <Heading
        title="Menu & resep"
        description="Atur menu, kategori, harga, dan bahan yang dipakai untuk setiap porsi."
      >
        {can('catalog.manage') && (
          <>
            <DataTransfer
              kind="menu"
              canImport={can('catalog.manage')}
              onDone={changed}
            >
              <button onClick={() => setModal('category')}>
                Kelola kategori ({data?.categories.length ?? 0})
              </button>
            </DataTransfer>
            <button
              className="primary"
              onClick={() => {
                setSelected(null);
                setModal('product');
              }}
            >
              Tambah menu
            </button>
          </>
        )}
      </Heading>
      <ErrorLine error={error} />
      <div
        className="tabs categoryChips"
        role="tablist"
        aria-label="Filter kategori menu"
      >
        <button
          type="button"
          role="tab"
          aria-selected={categoryFilter === ''}
          className={categoryFilter === '' ? 'selected' : ''}
          onClick={() => setCategoryFilter('')}
        >
          Semua kategori
        </button>
        {(data?.categories ?? []).map((c: Row) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={categoryFilter === c.id}
            className={categoryFilter === c.id ? 'selected' : ''}
            onClick={() => setCategoryFilter(c.id)}
          >
            {c.name}
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={categoryFilter === '__none__'}
          className={categoryFilter === '__none__' ? 'selected' : ''}
          onClick={() => setCategoryFilter('__none__')}
        >
          Tanpa kategori
        </button>
      </div>
      <div className="toolbar catalogToolbar">
        <input
          aria-label="Cari menu"
          placeholder="Cari nama atau SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="muted">{products.length} produk</span>
      </div>
      <Table
        rows={products}
        illustration={search || categoryFilter ? 'search' : 'welcome'}
        loading={!data && !error}
        empty={
          search || categoryFilter ? 'Menu tidak ditemukan' : 'Belum ada menu'
        }
        emptyDescription={
          search || categoryFilter
            ? 'Coba kata kunci atau kategori lain.'
            : 'Tambahkan menu pertama untuk mulai mengatur resep.'
        }
        columns={[
          {
            label: 'Produk',
            render: (p) => (
              <div className="productCell">
                <ProductImage
                  className="productThumb"
                  name={p.name}
                  imageUrl={p.image_url}
                />
                <span>
                  <strong>{p.name}</strong>
                  <small className="cellSub">{p.sku}</small>
                </span>
              </div>
            ),
          },
          {
            label: 'Kategori',
            render: (p) =>
              data?.categories.find((c: Row) => c.id === p.category_id)?.name ??
              'Tidak tersedia',
          },
          {
            label: 'Harga',
            render: (p) =>
              p.temperature_variants ? (
                <span>
                  Hot {rupiah(p.temperature_variants.hot.price)}
                  <small className="cellSub">
                    Ice {rupiah(p.temperature_variants.ice.price)}
                  </small>
                </span>
              ) : (
                rupiah(p.price)
              ),
          },
          {
            label: 'Resep',
            render: (p) =>
              p.temperature_variants
                ? 'Resep Hot & Ice'
                : p.recipe_id
                  ? `v${p.recipe_version} · ${p.recipe.length} bahan`
                  : 'Belum diatur',
          },
          {
            label: 'Status',
            render: (p) => (
              <span className={`badge ${p.active ? 'paid' : 'voided'}`}>
                {p.active ? 'Aktif' : 'Arsip'}
              </span>
            ),
          },
          {
            label: 'Tindakan',
            render: (p) =>
              can('catalog.manage') ? (
                <div className="rowActions">
                  <button
                    onClick={() => {
                      setSelected(p);
                      setModal('product');
                    }}
                  >
                    Edit
                  </button>
                  {has('recipes') && (
                    <>
                      <button
                        onClick={() => {
                          setSelected(p);
                          setModal('recipe');
                        }}
                      >
                        Resep
                      </button>
                      <button
                        onClick={() => {
                          setSelected(p);
                          setModal('temperature');
                        }}
                      >
                        Hot / Ice
                      </button>
                    </>
                  )}
                  <button
                    aria-label={`Pilihan tambahan ${p.name} (${p.options.length})`}
                    onClick={() => {
                      setSelected(p);
                      setModal('option');
                    }}
                  >
                    Pilihan ({p.options.length})
                  </button>
                  <button
                    aria-label={`Hapus menu ${p.name}`}
                    onClick={() =>
                      confirm({
                        title: `Hapus menu ${p.name}?`,
                        description:
                          'Menu yang belum pernah dipakai pada transaksi akan dihapus permanen beserta resep dan pilihannya.',
                        actionLabel: 'Hapus menu',
                        successMessage: 'Menu dihapus.',
                        action: async () => {
                          await api(`/products/${p.id}`, 'DELETE', {});
                          changed();
                        },
                      })
                    }
                  >
                    Hapus
                  </button>
                </div>
              ) : (
                'Tidak tersedia'
              ),
          },
        ]}
      />
      {modal === 'category' && (
        <CategoriesModal
          categories={data?.categories ?? []}
          products={data?.products ?? []}
          onChanged={changed}
          onClose={() => setModal('')}
        />
      )}
      {modal === 'product' && (
        <Modal
          title={selected ? 'Edit menu' : 'Tambah menu'}
          onClose={() => setModal('')}
        >
          <Form
            submit={(d) =>
              api(
                selected ? `/products/${selected.id}` : '/products',
                selected ? 'PUT' : 'POST',
                {
                  ...d,
                  price: Number(d.price),
                  categoryId: d.categoryId || null,
                  imageUrl: d.imageUrl || '',
                  active: d.active === 'true',
                },
              )
            }
            onDone={done}
          >
            <div className="formGrid">
              <Field label="Nama menu" name="name" value={selected?.name} />
              {selected ? (
                <Field label="SKU unik" name="sku" value={selected.sku} />
              ) : (
                <p className="formHint">
                  SKU unik dibuat otomatis setelah menu disimpan.
                </p>
              )}
              <CurrencyField
                label={
                  selected?.temperature_variants
                    ? 'Harga utama saat Hot / Ice nonaktif (Rp)'
                    : 'Harga (Rp)'
                }
                name="price"
                min={0}
                value={selected?.price}
              />
              {selected?.temperature_variants && (
                <p className="formHint">
                  Harga yang dipakai kasir diatur terpisah melalui Hot / Ice.
                </p>
              )}
              <Field
                label="Kategori"
                name="categoryId"
                required={false}
                value={selected?.category_id}
                options={[
                  { value: '', label: 'Tanpa kategori' },
                  ...(data?.categories ?? []).map((c: Row) => ({
                    value: c.id,
                    label: c.name,
                  })),
                ]}
              />
              <Field
                label="Status"
                name="active"
                value={String(selected?.active ?? true)}
                options={[
                  { value: 'true', label: 'Aktif' },
                  { value: 'false', label: 'Arsip' },
                ]}
              />
            </div>
            <ProductImageField
              key={selected?.id ?? 'new'}
              initialUrl={selected?.image_url ?? ''}
            />
          </Form>
        </Modal>
      )}
      {modal === 'recipe' &&
        selected &&
        (selected.temperature_variants ? (
          <TemperatureEditor product={selected} onClose={done} />
        ) : (
          <RecipeEditor product={selected} onClose={done} />
        ))}
      {modal === 'temperature' && selected && (
        <TemperatureEditor product={selected} onClose={done} />
      )}
      {modal === 'option' && selected && (
        <Options product={selected} onClose={done} />
      )}
    </>
  );
}
function CategoriesModal({
  categories,
  products,
  onChanged,
  onClose,
}: {
  categories: Row[];
  products: Row[];
  onChanged: () => void;
  onClose: () => void;
}) {
  const { confirm, notify } = useFeedback();
  const [editingId, setEditingId] = useState('');
  const [editingName, setEditingName] = useState('');
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [formKey, setFormKey] = useState(0);

  async function saveCategory(id: string) {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setError('Nama kategori wajib diisi.');
      return;
    }
    setError('');
    setSavingId(id);
    try {
      await api(`/categories/${id}`, 'PUT', { name: trimmed });
      setEditingId('');
      setEditingName('');
      onChanged();
      notify('Kategori diperbarui.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingId('');
    }
  }

  return (
    <Modal title="Kelola kategori menu" onClose={onClose}>
      <p className="muted">
        Tambah kategori baru, ubah nama kategori, atau hapus kategori yang tidak
        lagi digunakan. Menghapus kategori tidak menghapus menu di dalamnya.
      </p>
      <ErrorLine error={error} />
      {categories.length === 0 ? (
        <p className="muted">Belum ada kategori menu.</p>
      ) : (
        <div className="categoryList">
          {categories.map((c) => {
            const count = products.filter((p) => p.category_id === c.id).length;
            const isEditing = editingId === c.id;
            return (
              <div className="alertItem" key={c.id}>
                {isEditing ? (
                  <>
                    <input
                      aria-label={`Nama baru untuk kategori ${c.name}`}
                      value={editingName}
                      maxLength={160}
                      disabled={savingId === c.id}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void saveCategory(c.id);
                        }
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          setEditingId('');
                          setError('');
                        }
                      }}
                    />
                    <div className="rowActions">
                      <button
                        type="button"
                        className="primary"
                        disabled={savingId === c.id}
                        onClick={() => void saveCategory(c.id)}
                      >
                        {savingId === c.id ? 'Menyimpan…' : 'Simpan'}
                      </button>
                      <button
                        type="button"
                        disabled={savingId === c.id}
                        onClick={() => {
                          setEditingId('');
                          setError('');
                        }}
                      >
                        Batal
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span>
                      <strong>{c.name}</strong>
                      <small className="cellSub">{count} menu</small>
                    </span>
                    <div className="rowActions">
                      <button
                        type="button"
                        aria-label={`Edit kategori ${c.name}`}
                        onClick={() => {
                          setEditingId(c.id);
                          setEditingName(c.name);
                          setError('');
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus kategori ${c.name}`}
                        onClick={() =>
                          confirm({
                            title: `Hapus kategori ${c.name}?`,
                            description:
                              count > 0
                                ? `Terdapat ${count} menu pada kategori ini. Menu tersebut tidak akan terhapus dan akan berpindah menjadi Tanpa kategori.`
                                : 'Kategori ini belum memiliki menu dan akan dihapus dari daftar.',
                            actionLabel: 'Hapus kategori',
                            successMessage: 'Kategori dihapus.',
                            action: async () => {
                              await api(`/categories/${c.id}`, 'DELETE', {});
                              onChanged();
                            },
                          })
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
      <Form
        key={formKey}
        label="Tambah kategori"
        successMessage="Kategori ditambahkan."
        submit={(d) => api('/categories', 'POST', d)}
        onDone={() => {
          setFormKey((k) => k + 1);
          onChanged();
        }}
      >
        <Field label="Tambah kategori baru" name="name" />
      </Form>
    </Modal>
  );
}
function RecipeEditor({
  product,
  onClose,
}: {
  product: Row;
  onClose: () => void;
}) {
  const { data, error } = useData('/inventory');
  const [items, setItems] = useState<Row[]>(
    product.recipe.map((r: Row) => ({
      ingredientId: r.ingredientId,
      quantity: Number(r.quantity),
      takeawayOnly: Boolean(r.takeawayOnly),
    })),
  );
  return (
    <Modal title={`Resep · ${product.name}`} onClose={onClose}>
      <p className="muted">
        Isi jumlah bahan untuk satu porsi. Resep yang disimpan berlaku untuk
        pesanan berikutnya. Riwayat transaksi tetap memakai resep sebelumnya.
      </p>
      <ErrorLine error={error} />
      <Form
        submit={() =>
          api(`/products/${product.id}/recipe`, 'PUT', {
            items: items.map((i) => ({
              ingredientId: i.ingredientId,
              quantity: Number(i.quantity),
              takeawayOnly: Boolean(i.takeawayOnly),
            })),
          })
        }
        onDone={onClose}
      >
        {!items.length && (
          <Empty title="Belum ada bahan baku, nih" illustration="inventory">
            Yuk, tambahkan bahan di bawah buat menyusun resep menu ini.
          </Empty>
        )}
        {items.map((item, index) => (
          <div className="recipeLine" key={index}>
            <SelectControl
              aria-label={`Bahan ${index + 1}`}
              required
              value={item.ingredientId}
              onChange={(e) =>
                setItems(
                  items.map((it, j) =>
                    j === index ? { ...it, ingredientId: e.target.value } : it,
                  ),
                )
              }
            >
              <option value="">Pilih bahan</option>
              {data?.ingredients
                .filter((i: Row) => i.active)
                .map((i: Row) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.base_unit})
                  </option>
                ))}
            </SelectControl>
            <input
              aria-label={`Jumlah bahan ${index + 1}`}
              type="number"
              inputMode="decimal"
              min="0.0001"
              step="0.0001"
              required
              value={item.quantity}
              onChange={(e) =>
                setItems(
                  items.map((it, j) =>
                    j === index ? { ...it, quantity: e.target.value } : it,
                  ),
                )
              }
            />
            <label className="checkRow">
              <input
                type="checkbox"
                aria-label={`Khusus bungkus bahan ${index + 1}`}
                checked={Boolean(item.takeawayOnly)}
                onChange={(e) =>
                  setItems(
                    items.map((it, j) =>
                      j === index
                        ? { ...it, takeawayOnly: e.target.checked }
                        : it,
                    ),
                  )
                }
              />
              <span>Khusus bungkus/takeaway</span>
            </label>
            <button
              type="button"
              aria-label={`Hapus bahan ${index + 1}`}
              onClick={() => setItems(items.filter((_, j) => j !== index))}
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            setItems([
              ...items,
              { ingredientId: '', quantity: 1, takeawayOnly: false },
            ])
          }
        >
          + Tambah bahan
        </button>
      </Form>
    </Modal>
  );
}
function Options({ product, onClose }: { product: Row; onClose: () => void }) {
  const { has } = useApp();
  const { data: inventory } = useData('/inventory');
  const [error, setError] = useState('');
  const [options, setOptions] = useState(product.options as Row[]);
  return (
    <Modal title={`Pilihan tambahan · ${product.name}`} onClose={onClose}>
      <p className="muted">
        Atur pilihan seperti ukuran atau tambahan espresso, beserta harganya.
        Hubungkan dengan bahan jika pilihan ini memakai stok tambahan.
      </p>
      <ErrorLine error={error} />
      {options.map((o) => (
        <div className="alertItem" key={o.id}>
          <span>
            {o.name} · {rupiah(o.price)}
          </span>
          <button
            onClick={async () => {
              try {
                await api(`/options/${o.id}`, 'DELETE', {});
                setOptions(options.filter((x) => x.id !== o.id));
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            Arsipkan
          </button>
        </div>
      ))}
      <Form
        submit={(d) =>
          api(`/products/${product.id}/options`, 'POST', {
            name: d.name,
            price: Number(d.price),
            ingredientId: d.ingredientId || null,
            quantity: Number(d.quantity || 0),
          })
        }
        onDone={onClose}
      >
        <Field label="Nama pilihan" name="name" />
        <CurrencyField
          label="Tambahan harga (Rp)"
          name="price"
          min={0}
          value={0}
        />
        {has('inventory') && (
          <>
            <Field
              label="Bahan tambahan (opsional)"
              name="ingredientId"
              required={false}
              options={[
                { value: '', label: 'Tanpa bahan tambahan' },
                ...(inventory?.ingredients ?? [])
                  .filter((i: Row) => i.active)
                  .map((i: Row) => ({
                    value: i.id,
                    label: i.name + ' (' + i.base_unit + ')',
                  })),
              ]}
            />
            <Field
              label="Jumlah pemakaian bahan"
              name="quantity"
              type="number"
              min={0}
              value={0}
            />
          </>
        )}
      </Form>
    </Modal>
  );
}
export { Inventory } from './inventory';
