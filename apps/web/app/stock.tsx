'use client';
import { DataTransfer } from './data-transfer';
import { SelectControl } from './select-control';
import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { api, categoryTagBucket, date, number, Row, rupiah, today } from './lib';
import {
  CurrencyField,
  Empty,
  ExpandableSearch,
  Field,
  Modal,
  Table,
} from './components';
import { useFeedback } from './feedback';
import { TemperatureEditor } from './temperature-editor';
import { ProductImage } from './product-image';
import { compressImageFile, formatFileSize } from './image-upload';
import { ErrorLine, Form, useApp, useData } from './page';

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
              <Upload size={18} strokeWidth={1.75} aria-hidden="true" />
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
    [categoryFilter, setCategoryFilter] = useState(''),
    [statusFilter, setStatusFilter] = useState<
      'all' | 'active' | 'archived' | 'unready'
    >('all');
  const done = () => {
    setModal('');
    setSelected(null);
    changed();
  };
  const hasUnsetRecipe = (p: Row) => !p.temperature_variants && !p.recipe_id;
  const products =
    data?.products.filter((p: Row) => {
      const matchesSearch = `${p.name} ${p.sku}`
        .toLowerCase()
        .includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (categoryFilter === '__none__' && p.category_id) return false;
      if (categoryFilter && categoryFilter !== '__none__' && p.category_id !== categoryFilter)
        return false;
      if (statusFilter === 'active' && !p.active) return false;
      if (statusFilter === 'archived' && p.active) return false;
      if (statusFilter === 'unready' && !hasUnsetRecipe(p)) return false;
      return true;
    }) ?? [];
  const isFiltered = Boolean(
    search || categoryFilter || statusFilter !== 'all',
  );
  return (
    <>
      <ErrorLine error={error} />
      <div className="catalogControlBar">
        <div className="catalogLeftControls">
          <label className="catalogCategoryFilter">
            <span className="srOnly">Filter kategori menu</span>
            <SelectControl
              aria-label="Filter kategori menu"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">Semua kategori</option>
              {(data?.categories ?? []).map((c: Row) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="__none__">Tanpa kategori</option>
            </SelectControl>
          </label>
          <label className="catalogStatusFilter">
            <span className="srOnly">Filter status menu</span>
            <SelectControl
              aria-label="Filter status menu"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as 'all' | 'active' | 'archived' | 'unready',
                )
              }
            >
              <option value="all">Semua status</option>
              <option value="active">Aktif</option>
              <option value="archived">Diarsipkan</option>
              <option value="unready">Resep belum diatur</option>
            </SelectControl>
          </label>
          <span className="catalogCountPill" aria-live="polite">
            {products.length} menu
          </span>
        </div>
        <div className="catalogToolbarActions">
          <ExpandableSearch
            value={search}
            onChange={setSearch}
            label="Cari menu"
            placeholder="Cari nama atau SKU…"
          />
          {isFiltered && (
            <button
              type="button"
              className="toolbarResetBtn"
              onClick={() => {
                setSearch('');
                setCategoryFilter('');
                setStatusFilter('all');
              }}
            >
              Reset
            </button>
          )}
          {can('catalog.manage') && (
            <div className="headingActions">
              <DataTransfer
                kind="menu"
                canImport={can('catalog.manage')}
                onDone={changed}
                leadingItems={
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setModal('category')}
                  >
                    Kelola kategori ({data?.categories.length ?? 0})
                  </button>
                }
              />
              <button
                className="primary"
                onClick={() => {
                  setSelected(null);
                  setModal('product');
                }}
              >
                Tambah menu
              </button>
            </div>
          )}
        </div>
      </div>
      <Table
        rows={products}
        illustration={isFiltered ? 'search' : 'welcome'}
        loading={!data && !error}
        empty={isFiltered ? 'Menu tidak ditemukan' : 'Belum ada menu'}
        emptyDescription={
          isFiltered
            ? 'Ubah kata kunci atau reset filter untuk melihat menu lain.'
            : 'Tambahkan menu pertama untuk mulai mengatur resep dan harga jual.'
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
            render: (p) => {
              const categories = data?.categories ?? [];
              const catIndex = categories.findIndex(
                (c: Row) => c.id === p.category_id,
              );
              const cat = catIndex >= 0 ? categories[catIndex]?.name : '';
              const tagSlot =
                catIndex >= 0
                  ? (catIndex % 5) + 1
                  : categoryTagBucket(String(cat));
              return cat ? (
                <span className={`catalogCategoryTag tag-${tagSlot}`}>
                  {cat}
                </span>
              ) : (
                <span className="muted">Tanpa kategori</span>
              );
            },
          },
          {
            label: 'Harga',
            align: 'right',
            render: (p) =>
              p.temperature_variants ? (
                <span className="catalogPriceStack">
                  <strong>Hot {rupiah(p.temperature_variants.hot.price)}</strong>
                  <small className="cellSub">
                    Ice {rupiah(p.temperature_variants.ice.price)}
                  </small>
                </span>
              ) : (
                <strong className="catalogPriceSingle">{rupiah(p.price)}</strong>
              ),
          },
          {
            label: 'Resep',
            render: (p) =>
              p.temperature_variants ? (
                <span>Resep Hot &amp; Ice</span>
              ) : p.recipe_id ? (
                <span>
                  v{p.recipe_version} · {p.recipe.length} bahan
                </span>
              ) : (
                <span className="muted">Belum diatur</span>
              ),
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
                <div className="rowActions catalogRowActions">
                  <button
                    type="button"
                    aria-label={`Edit menu ${p.name}`}
                    onClick={() => {
                      setSelected(p);
                      setModal('product');
                    }}
                  >
                    Edit menu
                  </button>
                  {has('recipes') && (
                    <button
                      type="button"
                      aria-label={`Resep ${p.name}`}
                      onClick={() => {
                        setSelected(p);
                        setModal('recipe');
                      }}
                    >
                      Resep
                    </button>
                  )}
                  {has('recipes') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(p);
                        setModal('temperature');
                      }}
                    >
                      Hot / Ice
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Pilihan tambahan ${p.name} (${p.options.length})`}
                    onClick={() => {
                      setSelected(p);
                      setModal('option');
                    }}
                  >
                    Pilihan ({p.options.length})
                  </button>
                  <button
                    type="button"
                    className="danger"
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
                    Hapus menu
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
          mobileMode="fullscreen"
          dismissibleByBackdrop={false}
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
    <Modal
      title="Kelola kategori menu"
      mobileMode="fullscreen"
      onClose={onClose}
    >
      <p className="muted">
        Tambah, ubah, atau hapus kategori. Menghapus kategori tidak ikut menghapus menunya.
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
                        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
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
                        className="ghostAction"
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
                        className="danger"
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
    <Modal
      title={`Resep · ${product.name}`}
      mobileMode="fullscreen"
      dismissibleByBackdrop={false}
      onClose={onClose}
    >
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
          <Empty title="Belum ada bahan dalam resep" illustration="inventory">
            Pilih bahan di bawah untuk menyusun resep menu ini.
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
    <Modal
      title={`Pilihan tambahan · ${product.name}`}
      mobileMode="fullscreen"
      onClose={onClose}
    >
      <p className="muted">
        Atur pilihan seperti ukuran atau extra shot beserta harga dan pemakaian bahan.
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
