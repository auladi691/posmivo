'use client';
import { useRef, useState } from 'react';
import { api, date, number, Row, rupiah, today } from './lib';
import {
  matchesPreparationArea,
  preparationAreas,
  stockDate,
} from './inventory-fields';
import { CurrencyField, Empty, Field, Modal, Table } from './components';
import { useFeedback } from './feedback';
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
            <button onClick={() => setModal('category')}>
              Kelola kategori ({data?.categories.length ?? 0})
            </button>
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
      <div className="toolbar">
        <input
          aria-label="Cari menu"
          placeholder="Cari nama atau SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter kategori"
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
        </select>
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
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt=""
                    className="productThumb"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="productThumb productFallback">
                    {p.name[0]}
                  </span>
                )}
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
          { label: 'Harga', render: (p) => rupiah(p.price) },
          {
            label: 'Resep',
            render: (p) =>
              p.recipe_id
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
                    <button
                      onClick={() => {
                        setSelected(p);
                        setModal('recipe');
                      }}
                    >
                      Resep
                    </button>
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
                label="Harga (Rp)"
                name="price"
                min={0}
                value={selected?.price}
              />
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
      {modal === 'recipe' && selected && (
        <RecipeEditor product={selected} onClose={done} />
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
            })),
          })
        }
        onDone={onClose}
      >
        {items.map((item, index) => (
          <div className="recipeLine" key={index}>
            <select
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
            </select>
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
            setItems([...items, { ingredientId: '', quantity: 1 }])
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
export function Inventory() {
  const [view, setView] = useState('stock');
  const { data, error, reload } = useData(`/inventory?view=${view}`, 15000);
  const { me, can, changed } = useApp();
  const [modal, setModal] = useState(''),
    [selected, setSelected] = useState<Row | null>(null),
    [search, setSearch] = useState(''),
    [movementType, setMovementType] = useState('waste'),
    [historyFilter, setHistoryFilter] = useState('all'),
    [historySearch, setHistorySearch] = useState(''),
    [area, setArea] = useState('');
  const done = () => {
    setModal('');
    setSelected(null);
    changed();
  };
  return (
    <>
      <Heading
        title="Persediaan"
        description="Pantau stok yang bisa dipakai dan telusuri penggunaan bahan."
      >
        <a
          className="button"
          href="/templates/Template-Persediaan-Halmit.xlsx"
          download
        >
          Unduh template Excel
        </a>
        {can('inventory.manage') && (
          <button
            className="primary"
            onClick={() => {
              setSelected(null);
              setModal('ingredient');
            }}
          >
            Tambah bahan
          </button>
        )}
      </Heading>
      <ErrorLine error={error} />
      <div className="inventoryAreaFilter">
        <label htmlFor="inventory-area">Area bahan</label>
        <select
          id="inventory-area"
          value={area}
          onChange={(e) => setArea(e.target.value)}
        >
          <option value="">Semua area</option>
          <option value="bar">Bar</option>
          <option value="kitchen">Dapur</option>
          <option value="unassigned">Belum diatur</option>
        </select>
      </div>
      <div
        className="tabs inventoryNavigation"
        aria-label="Tampilan persediaan"
      >
        <button
          aria-pressed={view === 'stock'}
          className={view === 'stock' ? 'selected' : ''}
          onClick={() => setView('stock')}
        >
          Stok bahan
        </button>
        <button
          aria-pressed={view === 'history'}
          className={view === 'history' ? 'selected' : ''}
          onClick={() => setView('history')}
        >
          Riwayat bahan baku
        </button>
      </div>
      {!data && !error && <p role="status">Memuat stok dan riwayat bahan…</p>}
      {error && <button onClick={() => void reload()}>Coba muat lagi</button>}
      {data && view === 'stock' && (
        <section aria-label="Stok bahan">
          {!!data?.expiryAlerts.length && (
            <section className="stockAlert expiryAlert">
              <div>
                <span className="kicker">Perlu perhatian</span>
                <h2>Bahan mendekati atau melewati kedaluwarsa</h2>
                <p>
                  Bahan kedaluwarsa tidak dipakai untuk penjualan. Periksa stok
                  fisik, lalu catat bahan terbuang atau koreksi stok melalui
                  Edit bahan.
                </p>
              </div>
              <div className="expiryAlertItems">
                {data.expiryAlerts.slice(0, 5).map((batch: Row) => (
                  <div key={batch.id}>
                    <strong>{batch.name}</strong>
                    <span>
                      {number(batch.remaining_quantity)} {batch.base_unit} ·{' '}
                      {new Date(
                        `${batch.expires_at}T00:00:00`,
                      ).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
          <div className="toolbar">
            <input
              aria-label="Cari bahan"
              placeholder="Cari bahan…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="muted">Stok outlet aktif</span>
          </div>
          <Table
            illustration={search || area ? 'search' : 'inventory'}
            rows={
              data?.ingredients.filter(
                (i: Row) =>
                  i.name.toLowerCase().includes(search.toLowerCase()) &&
                  matchesPreparationArea(i.preparation_area, area),
              ) ?? []
            }
            empty={
              search || area ? 'Bahan tidak ditemukan' : 'Belum ada bahan baku'
            }
            emptyDescription={
              search || area
                ? 'Coba nama bahan lain atau pilih Semua area. Bahan lama perlu diatur areanya melalui Edit bahan.'
                : 'Tambahkan bahan untuk mulai mencatat stok.'
            }
            columns={[
              {
                label: 'Bahan',
                render: (i) => (
                  <>
                    <strong>{i.name}</strong>
                    <small className="cellSub">
                      {preparationAreas.find(
                        (a) => a.value === i.preparation_area,
                      )?.label ?? 'Belum diatur'}{' '}
                      · {i.active ? 'Aktif' : 'Arsip'}
                    </small>
                  </>
                ),
              },
              {
                label: 'Stok siap pakai',
                render: (i) => (
                  <strong
                    className={
                      Number(
                        i.requires_expiry ? i.usable_balance : i.balance,
                      ) <= Number(i.reorder_point)
                        ? 'warningText'
                        : ''
                    }
                  >
                    {number(i.requires_expiry ? i.usable_balance : i.balance)}{' '}
                    {i.base_unit}
                  </strong>
                ),
              },
              {
                label: 'Kedaluwarsa',
                render: (i) =>
                  i.requires_expiry ? (
                    <>
                      {Number(i.expired_balance) > 0 && (
                        <strong className="warningText">
                          Kedaluwarsa {number(i.expired_balance)} {i.base_unit}
                        </strong>
                      )}
                      <small className="cellSub">
                        {i.next_expiry_at
                          ? `Batch berikutnya: ${new Date(`${i.next_expiry_at}T00:00:00`).toLocaleDateString('id-ID', { dateStyle: 'medium' })}`
                          : 'Tidak ada batch layak pakai'}
                      </small>
                    </>
                  ) : (
                    'Tidak dilacak'
                  ),
              },
              {
                label: 'Batas minimum',
                render: (i) => `${number(i.reorder_point)} ${i.base_unit}`,
              },
              { label: 'Biaya / satuan', render: (i) => rupiah(i.unit_cost) },
              {
                label: 'Masuk terakhir',
                render: (i) => stockDate(i.last_received_on),
              },
              {
                label: 'Tindakan',
                render: (i) =>
                  can('inventory.manage') ? (
                    <div className="rowActions">
                      <button
                        onClick={() => {
                          setSelected(i);
                          setModal('ingredient');
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  ) : (
                    'Tidak tersedia'
                  ),
              },
            ]}
          />
        </section>
      )}
      {data && view === 'history' && (
        <section aria-label="Riwayat bahan baku">
          <div className="sectionTitle">
            <h2>Riwayat bahan baku</h2>
            <span className="muted">Maksimal 200 catatan terbaru</span>
          </div>
          <p className="muted">
            Semua aktivitas mencakup penerimaan, pemakaian, bahan terbuang, dan
            koreksi stok. Pilih Dipakai untuk pesanan untuk melihat bahan yang
            berkurang karena penjualan.
          </p>
          <div className="toolbar inventoryHistoryFilters">
            <input
              aria-label="Cari riwayat bahan"
              placeholder="Cari bahan, menu, atau nomor pesanan"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
            />
            <div className="tabs" aria-label="Jenis riwayat">
              <button
                aria-pressed={historyFilter === 'all'}
                className={historyFilter === 'all' ? 'selected' : ''}
                onClick={() => setHistoryFilter('all')}
              >
                Semua aktivitas
              </button>
              <button
                aria-pressed={historyFilter === 'sale'}
                className={historyFilter === 'sale' ? 'selected' : ''}
                onClick={() => setHistoryFilter('sale')}
              >
                Dipakai untuk pesanan
              </button>
            </div>
          </div>
          <Table
            illustration={
              historySearch || historyFilter !== 'all' ? 'search' : 'inventory'
            }
            rows={
              data?.movements.filter(
                (movement: Row) =>
                  (historyFilter === 'all' ||
                    movement.type === historyFilter) &&
                  matchesPreparationArea(movement.preparation_area, area) &&
                  `${movement.name} ${movement.menu_names ?? ''} ${movement.order_number ?? ''} ${movement.display_name ?? ''} ${movement.reason ?? ''}`
                    .toLowerCase()
                    .includes(historySearch.toLowerCase()),
              ) ?? []
            }
            empty={
              historySearch || historyFilter !== 'all'
                ? 'Catatan tidak ditemukan'
                : 'Belum ada perubahan stok'
            }
            emptyDescription={
              historySearch || historyFilter !== 'all'
                ? 'Ubah pencarian, area bahan, atau pilih Semua aktivitas.'
                : 'Riwayat muncul setelah penerimaan bahan atau penjualan.'
            }
            columns={[
              {
                label: 'Waktu & petugas',
                render: (r) => (
                  <>
                    {date(r.occurred_at)}
                    <small className="cellSub">{r.display_name}</small>
                  </>
                ),
              },
              { label: 'Bahan', render: (r) => r.name },
              {
                label: 'Tanggal masuk',
                render: (r) =>
                  r.type === 'receiving' ? stockDate(r.entry_date) : '—',
              },
              {
                label: 'Jenis',
                render: (r) =>
                  (
                    ({
                      receiving: 'Penerimaan',
                      sale: 'Pemakaian penjualan',
                      waste: 'Bahan terbuang',
                      adjustment: 'Penyesuaian',
                      count: 'Hitung stok fisik',
                      transfer_in: 'Transfer masuk',
                      transfer_out: 'Transfer keluar',
                    }) as Row
                  )[r.type],
              },
              {
                label: 'Jumlah',
                render: (r) => (
                  <span className={r.type === 'waste' ? 'warningText' : ''}>
                    {r.type === 'sale'
                      ? 'Terpakai '
                      : Number(r.quantity) > 0
                        ? '+'
                        : ''}
                    {number(
                      r.type === 'sale'
                        ? Math.abs(Number(r.quantity))
                        : r.quantity,
                    )}{' '}
                    {r.base_unit}
                  </span>
                ),
              },
              {
                label: 'Pesanan & rincian',
                render: (r) => (
                  <div className="movementContext">
                    {r.order_number && <strong>{r.order_number}</strong>}
                    <details>
                      <summary>
                        {r.type === 'sale'
                          ? 'Menu dalam pesanan'
                          : 'Rincian perubahan'}
                      </summary>
                      {r.type === 'sale' && (
                        <p>
                          {r.menu_names ||
                            'Nama menu tidak tersedia untuk catatan ini.'}
                        </p>
                      )}
                      {r.type === 'sale' && (
                        <p>
                          Daftar ini adalah isi pesanan. Pemakaian bahan per
                          menu belum tersedia pada riwayat ini.
                        </p>
                      )}
                      {r.lot_code && <p>Batch: {r.lot_code}</p>}
                      {r.expires_at && (
                        <p>
                          Kedaluwarsa:{' '}
                          {new Date(
                            `${r.expires_at}T00:00:00`,
                          ).toLocaleDateString('id-ID', {
                            dateStyle: 'medium',
                          })}
                        </p>
                      )}
                      <p>{r.reason || 'Tidak ada catatan tambahan.'}</p>
                    </details>
                  </div>
                ),
              },
              {
                label: 'Saldo sebelum',
                render: (r) => `${number(r.balance_before)} ${r.base_unit}`,
              },
              {
                label: 'Saldo setelah',
                render: (r) => `${number(r.balance_after)} ${r.base_unit}`,
              },
            ]}
          />
        </section>
      )}
      {modal === 'ingredient' && (
        <Modal
          title={selected ? 'Edit bahan' : 'Tambah bahan'}
          onClose={() => setModal('')}
        >
          <Form
            submit={(d) =>
              api(
                selected ? `/ingredients/${selected.id}` : '/ingredients',
                selected ? 'PUT' : 'POST',
                {
                  ...d,
                  unitCost: Number(d.unitCost),
                  reorderPoint: Number(d.reorderPoint),
                  initialQuantity: Number(d.initialQuantity || 0),
                  receivedDate:
                    Number(d.initialQuantity || 0) > 0 ? d.receivedDate : '',
                  active: d.active === 'true',
                },
              )
            }
            onDone={done}
          >
            <div className="formGrid">
              <Field label="Nama bahan" name="name" value={selected?.name} />
              <Field
                label="Area bahan"
                name="preparationArea"
                value={selected?.preparation_area ?? 'unassigned'}
                options={preparationAreas}
              />
              {selected ? (
                <Field label="SKU unik" name="sku" value={selected.sku} />
              ) : (
                <p className="formHint">
                  SKU unik dibuat otomatis setelah bahan disimpan.
                </p>
              )}
              <Field
                label="Satuan dasar"
                name="baseUnit"
                value={selected?.base_unit ?? 'g'}
                options={['g', 'ml', 'pcs'].map((v) => ({
                  value: v,
                  label: v,
                }))}
              />
              <CurrencyField
                label="Biaya per satuan (Rp)"
                name="unitCost"
                min={0}
                fractionDigits={4}
                value={selected?.unit_cost ?? 0}
              />
              <Field
                label="Batas minimum stok"
                name="reorderPoint"
                type="number"
                min={0}
                value={selected?.reorder_point ?? 0}
              />
              <Field
                label={
                  selected ? 'Stok tambahan (opsional)' : 'Stok awal (opsional)'
                }
                name="initialQuantity"
                type="number"
                min={0}
                value={0}
              />
              <Field
                label="Tanggal kedaluwarsa (opsional)"
                name="expiryDate"
                type="date"
                required={false}
              />
              <Field
                label="Tanggal masuk stok"
                name="receivedDate"
                type="date"
                value={today()}
                max={today()}
                required={false}
              />
              <p className="formHint">
                Tanggal masuk adalah tanggal bahan diterima. Dipakai jika stok
                awal/tambahan lebih dari 0.
              </p>
              <Field
                label="Kode batch pemasok (opsional)"
                name="lotCode"
                required={false}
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
          </Form>
          {selected && (
            <button
              type="button"
              onClick={() => {
                setMovementType('waste');
                setModal('movement');
              }}
            >
              Koreksi stok atau catat bahan terbuang
            </button>
          )}
        </Modal>
      )}
      {modal === 'movement' && (
        <Modal title="Tambah / koreksi stok" onClose={() => setModal('')}>
          <p className="muted">
            Catat bahan terbuang, hasil hitung stok fisik, atau koreksi stok.
            Penerimaan bahan dan tanggal kedaluwarsa dicatat dari formulir Edit
            bahan. Penjualan dicatat otomatis oleh kasir.
          </p>
          <Form
            submit={(d) =>
              api('/inventory/movements', 'POST', {
                ...d,
                quantity: Number(d.quantity),
                destinationOutletId: d.destinationOutletId || undefined,
                expiryDate: d.expiryDate || '',
              })
            }
            onDone={done}
          >
            <Field
              label="Bahan"
              name="ingredientId"
              value={selected?.id}
              options={(data?.ingredients ?? [])
                .filter((i: Row) => i.active)
                .map((i: Row) => ({
                  value: i.id,
                  label: `${i.name} (${i.base_unit})`,
                }))}
            />
            <Field
              label="Jenis pencatatan"
              name="type"
              value={movementType}
              onChange={setMovementType}
              options={[
                { value: 'waste', label: 'Bahan terbuang' },
                { value: 'count', label: 'Hitung stok fisik (stok opname)' },
                { value: 'adjustment', label: 'Penyesuaian (+ / −)' },
                { value: 'transfer', label: 'Transfer ke outlet lain' },
              ]}
            />
            <Field
              label={
                movementType === 'count'
                  ? 'Jumlah fisik yang dihitung'
                  : 'Jumlah (dalam satuan dasar)'
              }
              name="quantity"
              type="number"
              min={movementType === 'adjustment' ? undefined : 0}
            />
            {movementType === 'transfer' && (
              <Field
                label="Outlet tujuan"
                name="destinationOutletId"
                options={me.outlets
                  .filter((o: Row) => o.id !== me.user.outletId)
                  .map((o: Row) => ({ value: o.id, label: o.name }))}
              />
            )}
            <Field
              label="Alasan / nomor dokumen"
              name="reason"
              type="textarea"
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
