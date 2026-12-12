'use client';
import { DataTransfer } from './data-transfer';
import {
  SegmentedTabs,
  Button,
  IconButton,
} from '../components/design-system';
import { useOptionalI18n } from '../lib/design-system/i18n';
import { ActionMenu } from './action-menu';
import { SelectControl } from './select-control';
import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Search,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import {
  MobileActiveFilterStrip,
  MobileBottomSheet,
  MobileRadioFilterGroup,
  MobileSearchSheet,
  MobileTopAppBar,
  MobileTopAppBarAction,
  MobileTopAppBarPill,
  MobileTopBarPortal,
  useIsPhoneViewport,
} from './mobile-primitives';
import { api, categoryTagBucket, Row, rupiah } from './lib';
import { hasBasicSales } from '@pos/contracts';
import {
  CurrencyField,
  ExpandableSearch,
  Field,
  Modal,
} from './components';
import { EmptyBlock as Empty, DataTable as Table } from '../components/design-system/data-table';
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
              width={96}
              height={96}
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
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const { confirm } = useFeedback();
  const { data, error } = useData('/catalog');
  const { can, has, changed, me } = useApp();
  const plan = me?.user.subscription?.package;
  const starter = hasBasicSales(plan);
  const productStock = starter || plan === 'bisnis';
  const isPhone = useIsPhoneViewport();
  const [modal, setModal] = useState(''),
    [selected, setSelected] = useState<Row | null>(null),
    [search, setSearch] = useState(''),
    [categoryFilter, setCategoryFilter] = useState(''),
    [statusFilter, setStatusFilter] = useState<
      'all' | 'active' | 'archived' | 'unready'
    >('all'),
    [sortBy, setSortBy] = useState<
      'default' | 'name_asc' | 'price_asc' | 'price_desc'
    >('default'),
    [searchSheetOpen, setSearchSheetOpen] = useState(false),
    [filterSheetOpen, setFilterSheetOpen] = useState(false),
    [draftCategory, setDraftCategory] = useState(''),
    [draftStatus, setDraftStatus] = useState<
      'all' | 'active' | 'archived' | 'unready'
    >('all'),
    [draftSortBy, setDraftSortBy] = useState<
      'default' | 'name_asc' | 'price_asc' | 'price_desc'
    >('default');
  const done = () => {
    setModal('');
    setSelected(null);
    changed();
  };
  const hasUnsetRecipe = (p: Row) => !starter && !p.temperature_variants && !p.recipe_id;
  const stockLabel = (p: Row) => p.stock_quantity == null ? 'Stok tidak dilacak' : `${p.stock_quantity} unit`;
  const catalogUnitPrice = (p: Row) =>
    p.temperature_variants
      ? Math.min(
          Number(p.temperature_variants.hot?.price ?? p.price ?? 0),
          Number(p.temperature_variants.ice?.price ?? p.price ?? 0),
        )
      : Number(p.price ?? 0);
  const filteredProducts: Row[] =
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
  const products: Row[] =
    sortBy === 'default'
      ? filteredProducts
      : [...filteredProducts].sort((a, b) => {
          if (sortBy === 'name_asc') {
            return String(a.name ?? '').localeCompare(
              String(b.name ?? ''),
              'id',
            );
          }
          if (sortBy === 'price_asc') {
            return catalogUnitPrice(a) - catalogUnitPrice(b);
          }
          return catalogUnitPrice(b) - catalogUnitPrice(a);
        });
  const isFiltered = Boolean(
    search || categoryFilter || statusFilter !== 'all' || sortBy !== 'default',
  );
  const allProducts: Row[] = data?.products ?? [];
  const categoriesList: Row[] = data?.categories ?? [];
  const activeCount = allProducts.filter((p) => p.active).length;
  const unreadyCount = allProducts.filter((p) => hasUnsetRecipe(p)).length;
  const archivedCount = allProducts.filter((p) => !p.active).length;
  const catalogFilterCount =
    (categoryFilter ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'default' ? 1 : 0);
  const categoryNameOf = (id: string) => {
    if (id === '__none__') return 'Tanpa kategori';
    return String(
      categoriesList.find((c) => c.id === id)?.name ?? 'Kategori dipilih',
    );
  };
  const catalogStatusLabels: Record<string, string> = {
    all: 'Semua status',
    active: 'Menu aktif',
    unready: 'Resep belum diatur',
    archived: 'Diarsipkan',
  };
  const catalogSortLabels: Record<string, string> = {
    default: 'Urutan bawaan',
    name_asc: 'Nama A–Z',
    price_asc: 'Harga terendah',
    price_desc: 'Harga tertinggi',
  };
  return (
    <>
      <ErrorLine error={error} />
      {isPhone ? (
        <>
          <MobileTopBarPortal active>
            <MobileTopAppBar
              variant="main"
              title={tx('shell.navCatalog', 'Menu & resep')}
              trailing={
                <>
                  <MobileTopAppBarAction
                    icon={<Search size={18} strokeWidth={2.1} aria-hidden="true" />}
                    label="Cari menu"
                    active={Boolean(search.trim())}
                    onClick={() => setSearchSheetOpen(true)}
                  />
                  {can('catalog.manage') && (
                    <MobileTopAppBarPill
                      icon={
                        <Plus size={15} strokeWidth={2.3} aria-hidden="true" />
                      }
                      label="Menu"
                      onClick={() => {
                        setSelected(null);
                        setModal('product');
                      }}
                    />
                  )}
                </>
              }
              secondaryContent={
                <div className="mtaSecondaryInlineBar">
                  <button
                    type="button"
                    className={`mtaInlineFilterBtn ${catalogFilterCount > 0 ? 'isActive' : ''}`}
                    onClick={() => {
                      setDraftCategory(categoryFilter);
                      setDraftStatus(statusFilter);
                      setDraftSortBy(sortBy);
                      setFilterSheetOpen(true);
                    }}
                  >
                    <SlidersHorizontal size={15} strokeWidth={2.1} aria-hidden="true" />
                    <span>
                      {catalogFilterCount > 0
                        ? `Filter (${catalogFilterCount})`
                        : 'Filter & urutkan'}
                    </span>
                  </button>
                  {can('catalog.manage') && (
                    <DataTransfer
                      kind="menu"
                      canImport={can('catalog.manage')}
                      onDone={changed}
                      iconOnly
                      triggerClassName="mtaActionBtn"
                      leadingItems={
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => setModal('category')}
                        >
                          Kelola kategori ({categoriesList.length})
                        </button>
                      }
                    />
                  )}
                </div>
              }
            />
          </MobileTopBarPortal>
          <div className="mobileCompactStrip" role="group" aria-label="Ringkasan status menu">
            <button
              type="button"
              className={`mobileStatChip ${statusFilter === 'all' ? 'isActive' : ''}`}
              aria-pressed={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
            >
              <span>Semua</span>
              <strong>{allProducts.length.toLocaleString('id-ID')}</strong>
            </button>
            <button
              type="button"
              className={`mobileStatChip isOk ${statusFilter === 'active' ? 'isActive' : ''}`}
              aria-pressed={statusFilter === 'active'}
              onClick={() =>
                setStatusFilter(statusFilter === 'active' ? 'all' : 'active')
              }
            >
              <span>Aktif</span>
              <strong>{activeCount.toLocaleString('id-ID')}</strong>
            </button>
            {!starter && <button
              type="button"
              className={`mobileStatChip isWarn ${statusFilter === 'unready' ? 'isActive' : ''}`}
              aria-pressed={statusFilter === 'unready'}
              onClick={() =>
                setStatusFilter(statusFilter === 'unready' ? 'all' : 'unready')
              }
            >
              <span>Resep kosong</span>
              <strong>{unreadyCount.toLocaleString('id-ID')}</strong>
            </button>}
            <button
              type="button"
              className={`mobileStatChip isDanger ${statusFilter === 'archived' ? 'isActive' : ''}`}
              aria-pressed={statusFilter === 'archived'}
              onClick={() =>
                setStatusFilter(statusFilter === 'archived' ? 'all' : 'archived')
              }
            >
              <span>Diarsipkan</span>
              <strong>{archivedCount.toLocaleString('id-ID')}</strong>
            </button>
          </div>
          <MobileActiveFilterStrip
            searchValue={search}
            onClearSearch={() => setSearch('')}
            summaries={[
              ...(categoryFilter
                ? [
                    {
                      id: 'cat',
                      label: categoryNameOf(categoryFilter),
                      onRemove: () => setCategoryFilter(''),
                    },
                  ]
                : []),
              ...(statusFilter !== 'all'
                ? [
                    {
                      id: 'status',
                      label: catalogStatusLabels[statusFilter] ?? statusFilter,
                      onRemove: () => setStatusFilter('all'),
                    },
                  ]
                : []),
              ...(sortBy !== 'default'
                ? [
                    {
                      id: 'sort',
                      label: catalogSortLabels[sortBy] ?? sortBy,
                      onRemove: () => setSortBy('default'),
                    },
                  ]
                : []),
            ]}
            onResetAll={() => {
              setSearch('');
              setCategoryFilter('');
              setStatusFilter('all');
              setSortBy('default');
            }}
          />
        </>
      ) : (
        <div className="catalogRevampLayout">
          <div className="pageToolbarRow catalogToolbarRow">
            <SegmentedTabs
              variant="outline"
              ariaLabel="Filter status menu"
              value={statusFilter}
              onChange={(next) =>
                setStatusFilter(
                  next as 'all' | 'active' | 'archived' | 'unready',
                )
              }
              options={[
                {
                  value: 'all',
                  label: 'Semua',
                  badge:
                    allProducts.length > 0 ? allProducts.length : undefined,
                },
                {
                  value: 'active',
                  label: 'Aktif',
                  badge: activeCount > 0 ? activeCount : undefined,
                },
                ...(!starter ? [{
                  value: 'unready',
                  label: 'Resep belum diatur',
                  badge: unreadyCount > 0 ? unreadyCount : undefined,
                  badgeTone: unreadyCount > 0 ? 'critical' as const : 'default' as const,
                }] : []),
                {
                  value: 'archived',
                  label: 'Diarsipkan',
                  badge: archivedCount > 0 ? archivedCount : undefined,
                },
              ]}
            />
            {can('catalog.manage') && (
              <div className="headingActions catalogTopActions">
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
                  type="button"
                  className="ordersNewBtn"
                  onClick={() => {
                    setSelected(null);
                    setModal('product');
                  }}
                >
                  <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
                  <span>Tambah menu</span>
                </button>
              </div>
            )}
          </div>
          <div className="catalogControlBar catalogSlimBar">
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
                    setSortBy('default');
                  }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {isPhone && data && products.length > 0 ? (
        <div className="mobileConsumerCards" role="region" aria-label="Daftar menu">
          {products.map((p: Row) => {
            const catIndex = categoriesList.findIndex(
              (c: Row) => c.id === p.category_id,
            );
            const catName = catIndex >= 0 ? categoriesList[catIndex]?.name : '';
            const tagSlot =
              catIndex >= 0
                ? (catIndex % 5) + 1
                : categoryTagBucket(String(catName));
            return (
              <article className="mobileConsumerCard" key={p.id}>
                <div className="mobileCardTopRow">
                  <div className="mobileCardMediaRow">
                    <ProductImage
                      className="mobileCardThumb"
                      name={p.name}
                      imageUrl={p.image_url}
                    />
                    <div className="mobileCardMain">
                      <strong className="mobileCardTitle">{p.name}</strong>
                      <span className="mobileCardSub">
                        {p.sku || 'Tanpa SKU'} ·{' '}
                        {starter ? stockLabel(p) : p.temperature_variants
                          ? 'Resep Hot & Ice'
                          : p.recipe_id
                            ? `v${p.recipe_version} · ${p.recipe.length} bahan`
                            : 'Resep belum diatur'}
                      </span>
                    </div>
                  </div>
                  <div className="mobileCardPriceCol">
                    {p.temperature_variants ? (
                      <>
                        <strong className="mobileCardPrice">
                          Hot {rupiah(p.temperature_variants.hot.price)}
                        </strong>
                        <span className="mobileCardSub">
                          Ice {rupiah(p.temperature_variants.ice.price)}
                        </span>
                      </>
                    ) : (
                      <strong className="mobileCardPrice">
                        {rupiah(p.price)}
                      </strong>
                    )}
                  </div>
                </div>
                <div className="mobileCardFooterRow">
                  <div className="mobileCardBadges">
                    {catName ? (
                      <span className={`catalogCategoryTag tag-${tagSlot}`}>
                        {catName}
                      </span>
                    ) : (
                      <span className="badge neutral">Tanpa kategori</span>
                    )}
                    <span className={`badge ${p.active ? 'paid' : 'voided'}`}>
                      {p.active ? 'Aktif' : 'Arsip'}
                    </span>
                  </div>
                  {can('catalog.manage') && (
                    <div className="mobileCardActionRow">
                      <button
                        type="button"
                        className="actionBtn"
                        aria-label={`Edit menu ${p.name}`}
                        onClick={() => {
                          setSelected(p);
                          setModal('product');
                        }}
                      >
                        Edit menu
                      </button>
                      <ActionMenu label="Lainnya" context={p.name}>
                        {has('recipes') && (
                          <button
                            type="button"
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
                          onClick={() => {
                            setSelected(p);
                            setModal('option');
                          }}
                        >
                          Pilihan ({p.options.length})
                        </button>
                        <Button
                          variant="destructive"
                          type="button"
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
                        </Button>
                      </ActionMenu>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Table
        rows={products}
        pageSize={25}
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
            label: 'Menu',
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
            tabular: true,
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
            label: starter ? 'Stok produk jadi' : 'Resep',
            render: (p) =>
              starter ? stockLabel(p) : p.temperature_variants ? (
                <span>Resep Hot &amp; Ice</span>
              ) : p.recipe_id ? (
                <span>
                  v{p.recipe_version} · {p.recipe.length} bahan
                </span>
              ) : (
                <span className="catalogRecipeWarn">Belum diatur</span>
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
            label: 'Aksi',
            isActions: true,
            render: (p) =>
              can('catalog.manage') ? (
                /* Satu aksi primer pill + sisanya di menu kebab agar baris tetap lega. */
                <div className="rowActions catalogRowActions">
                  <button
                    type="button"
                    className="actionBtn"
                    aria-label={`Edit menu ${p.name}`}
                    onClick={() => {
                      setSelected(p);
                      setModal('product');
                    }}
                  >
                    Edit menu
                  </button>
                    <ActionMenu label="Lainnya" context={p.name} iconOnly>
                    {has('recipes') && (
                      <button
                        type="button"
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
                    <Button
                      variant="destructive"
                      type="button"
                      aria-label={`Hapus menu ${p.name}`}
                      onClick={() =>
                        confirm({
                          title: `Hapus menu ${p.name}?`,
                          description:
                            'Menu yang belum pernah dipakai pada transaksi akan dihapus permanen beserta resep dan pilihannya.',
                          actionLabel: 'Ya, hapus',
                          successMessage: 'Menu dihapus.',
                          action: async () => {
                            await api(`/products/${p.id}`, 'DELETE', {});
                            changed();
                          },
                        })
                      }
                    >
                      Hapus menu
                    </Button>
                  </ActionMenu>
                </div>
              ) : (
                'Tidak tersedia'
              ),
          },
        ]}
      />
      )}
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
          subtitle="Lengkapi detail menu, harga jual, dan foto produk"
          headerVariant="focused"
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
                  stockQuantity: d.stockQuantity === '' || d.stockQuantity === undefined || d.stockQuantity === String(selected?.stock_quantity)
                    ? undefined : Number(d.stockQuantity),
                },
              )
            }
            onDone={done}
          >
            <div className="formGrid">
              <Field label="Nama menu" name="name" maxLength={160} value={selected?.name} />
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
              {productStock && <Field label="Stok produk jadi di outlet ini (unit)" name="stockQuantity" type="number"
                required={false} min={0} max={100_000_000} step="1" value={selected?.stock_quantity ?? ''}
                placeholder="Kosongkan jika tidak diubah" />}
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
      {isPhone && (
        <>
          <MobileSearchSheet
            open={searchSheetOpen}
            onClose={() => setSearchSheetOpen(false)}
            value={search}
            onChange={setSearch}
            storageKey="catalog"
            label="Cari menu"
            placeholder="Ketik nama menu atau SKU…"
            suggestions={categoriesList
              .slice(0, 6)
              .map((c: Row) => String(c.name))}
            loading={!data && !error}
            error={error}
            emptyText={
              search.trim() && products.length === 0
                ? 'Menu tidak ditemukan untuk kata kunci ini.'
                : undefined
            }
            resultSummary={
              search.trim()
                ? `${products.length} menu cocok dengan "${search.trim()}"`
                : undefined
            }
          >
            {products.length > 0 && (
              <div className="mobileSearchPreviewGrid">
                {products.slice(0, 8).map((p: Row) => (
                  <button
                    key={p.id}
                    type="button"
                    className="mobileSearchPreviewCard"
                    onClick={() => {
                      setSearchSheetOpen(false);
                      if (can('catalog.manage')) {
                        setSelected(p);
                        setModal('product');
                      }
                    }}
                  >
                    <ProductImage
                      className="mobileSearchPreviewThumb"
                      name={p.name}
                      imageUrl={p.image_url}
                    />
                    <strong>{p.name}</strong>
                    <span>{rupiah(catalogUnitPrice(p))}</span>
                  </button>
                ))}
              </div>
            )}
          </MobileSearchSheet>
          <MobileBottomSheet
            open={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            title="Filter & urutkan menu"
            subtitle="Atur kategori, status resep, dan urutan daftar"
            footer={
              <>
                <button
                  type="button"
                  className="mbsBtnSecondary"
                  disabled={
                    !draftCategory &&
                    draftStatus === 'all' &&
                    draftSortBy === 'default'
                  }
                  onClick={() => {
                    setDraftCategory('');
                    setDraftStatus('all');
                    setDraftSortBy('default');
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="mbsBtnPrimary"
                  onClick={() => {
                    setCategoryFilter(draftCategory);
                    setStatusFilter(draftStatus);
                    setSortBy(draftSortBy);
                    setFilterSheetOpen(false);
                  }}
                >
                  Terapkan
                </button>
              </>
            }
          >
            <MobileRadioFilterGroup
              title="Kategori menu"
              name="catalog-category"
              value={draftCategory}
              onChange={setDraftCategory}
              options={[
                { value: '', label: 'Semua kategori' },
                ...categoriesList.map((c: Row) => ({
                  value: String(c.id),
                  label: String(c.name),
                })),
                { value: '__none__', label: 'Tanpa kategori' },
              ]}
            />
            <MobileRadioFilterGroup
              title={starter ? 'Status' : 'Status & resep'}
              name="catalog-status"
              value={draftStatus}
              onChange={(next) =>
                setDraftStatus(
                  next as 'all' | 'active' | 'archived' | 'unready',
                )
              }
              options={[
                { value: 'all', label: `Semua status (${allProducts.length})` },
                { value: 'active', label: `Aktif (${activeCount})` },
                ...(!starter ? [{
                  value: 'unready',
                  label: `Resep belum diatur (${unreadyCount})`,
                }] : []),
                { value: 'archived', label: `Diarsipkan (${archivedCount})` },
              ]}
            />
            <MobileRadioFilterGroup
              title="Urutkan menu"
              name="catalog-sort"
              value={draftSortBy}
              onChange={(next) =>
                setDraftSortBy(
                  next as 'default' | 'name_asc' | 'price_asc' | 'price_desc',
                )
              }
              options={[
                { value: 'default', label: 'Urutan bawaan' },
                { value: 'name_asc', label: 'Nama (A–Z)' },
                { value: 'price_asc', label: 'Harga paling murah' },
                { value: 'price_desc', label: 'Harga paling mahal' },
              ]}
            />
          </MobileBottomSheet>
        </>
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

  async function moveCategory(index: number, offset: -1 | 1) {
    const ids = categories.map((c) => String(c.id));
    const target = index + offset;
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    setError('');
    setSavingId(ids[target]!);
    try {
      await api('/categories/order', 'PUT', { ids });
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingId('');
    }
  }

  return (
    <Modal
      title="Kelola kategori menu"
      subtitle="Tambah, edit, atau hapus kategori pengelompokan menu"
      headerVariant="detail"
      mobileMode="fullscreen"
      onClose={onClose}
    >
      <p className="muted">
        Tambah, ubah, urutkan, atau hapus kategori. Urutan di sini dipakai di layar Kasir.
        Menghapus kategori tidak ikut menghapus menunya.
      </p>
      <ErrorLine error={error} />
      {categories.length === 0 ? (
        <p className="muted">Belum ada kategori menu.</p>
      ) : (
        <div className="categoryList">
          {categories.map((c, index) => {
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
                      <Button
                        type="button"
                        disabled={savingId === c.id}
                        onClick={() => void saveCategory(c.id)}
                      >
                        {savingId === c.id ? 'Menyimpan…' : 'Simpan'}
                      </Button>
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
                      <IconButton
                        variant="tertiary"
                        aria-label={`Naikkan urutan kategori ${c.name}`}
                        disabled={index === 0 || !!savingId}
                        onClick={() => void moveCategory(index, -1)}
                      >
                        <ArrowUp size={18} aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        variant="tertiary"
                        aria-label={`Turunkan urutan kategori ${c.name}`}
                        disabled={index === categories.length - 1 || !!savingId}
                        onClick={() => void moveCategory(index, 1)}
                      >
                        <ArrowDown size={18} aria-hidden="true" />
                      </IconButton>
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
                      <Button
                        variant="destructive"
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
                      </Button>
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
      subtitle="Atur komposisi bahan baku untuk setiap porsi"
      headerVariant="focused"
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
      subtitle="Atur add-on ukuran, topping, dan harga tambahan"
      headerVariant="focused"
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
        <Field label="Nama pilihan" name="name" maxLength={160} />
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
