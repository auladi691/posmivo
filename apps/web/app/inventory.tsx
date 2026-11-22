'use client';
import { DataTransfer } from './data-transfer';
import { useOptionalI18n } from '../lib/v8/i18n';
import { DateRangePicker } from './date-range-picker';
import { SelectControl } from './select-control';
import { useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, CalendarX2, Package, PackageX, Plus, Search, SlidersHorizontal } from 'lucide-react';
import {
  buildDateRangePresets,
  MobileActiveFilterStrip,
  MobileBottomSheet,
  MobileDateFilterGroup,
  MobileRadioFilterGroup,
  MobileSearchSheet,
  MobileTopAppBar,
  MobileTopAppBarAction,
  MobileTopAppBarPill,
  MobileTopBarPortal,
  useIsPhoneViewport,
} from './mobile-primitives';
import { api, date, number, Row, today } from './lib';
import {
  daysAgo,
  matchesPreparationArea,
  preparationAreas,
  stockCondition,
  stockDate,
  unitCost,
  usableStock,
} from './inventory-fields';
import {
  CurrencyField,
  Empty,
  ExpandableSearch,
  Field,
  Modal,
} from './components';
import { ErrorLine, Form, useApp, useData } from './page';

const areas = preparationAreas.filter((a) => a.value !== 'unassigned');
const types: Record<string, string> = {
  receiving: 'Stok masuk',
  sale: 'Pemakaian pesanan',
  waste: 'Bahan terbuang',
  adjustment: 'Penyesuaian',
  count: 'Stok opname',
  transfer_in: 'Transfer masuk',
  transfer_out: 'Transfer keluar',
};
function AreaFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="inventoryFilter">
      <span className="srOnly">Area bahan</span>
      <SelectControl
        aria-label="Area bahan"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Semua area</option>
        <option value="bar">Bar</option>
        <option value="kitchen">Dapur</option>
        <option value="unassigned">Belum diatur</option>
      </SelectControl>
    </label>
  );
}
function InventoryTable({
  head,
  children,
  label,
}: {
  head: ReactNode;
  children: ReactNode;
  label: string;
}) {
  return (
    <div
      className="inventoryTableFrame"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table className="inventoryTable">
        <thead>{head}</thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Inventory() {
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const { data, error, reload } = useData('/inventory?view=stock', 20000);
  const { me, can, changed, notificationsControl } = useApp();
  const isPhone = useIsPhoneViewport();
  const [view, setView] = useState('stock'),
    [area, setArea] = useState(''),
    [search, setSearch] = useState(''),
    [condition, setCondition] = useState('all'),
    [sortBy, setSortBy] = useState<
      'default' | 'name_asc' | 'stock_asc' | 'stock_desc'
    >('default'),
    [searchSheetOpen, setSearchSheetOpen] = useState(false),
    [filterSheetOpen, setFilterSheetOpen] = useState(false),
    [draftArea, setDraftArea] = useState(''),
    [draftCondition, setDraftCondition] = useState('all'),
    [draftSortBy, setDraftSortBy] = useState<
      'default' | 'name_asc' | 'stock_asc' | 'stock_desc'
    >('default');
  const [modal, setModal] = useState(''),
    [selected, setSelected] = useState<Row | null>(null),
    [selectedIds, setSelectedIds] = useState<string[]>([]),
    [movementType, setMovementType] = useState('waste');
  const [receivingId, setReceivingId] = useState('');
  const ingredients: Row[] = data?.ingredients ?? [];
  const ingredient = ingredients.find((i) => i.id === selected?.id) ?? selected;
  const receiving = ingredients.find((i) => i.id === receivingId);
  const manage = can('inventory.manage');
  const unassigned = ingredients.filter(
    (i) => !['bar', 'kitchen'].includes(i.preparation_area),
  ).length;
  const filteredRows = ingredients.filter(
    (i) =>
      matchesPreparationArea(i.preparation_area, area) &&
      `${i.name} ${i.sku}`.toLowerCase().includes(search.toLowerCase()) &&
      (condition === 'all' ||
        (condition === 'expired'
          ? Number(i.expired_balance) > 0
          : stockCondition(i).value === condition)),
  );
  const rows =
    sortBy === 'default'
      ? filteredRows
      : [...filteredRows].sort((a, b) => {
          if (sortBy === 'name_asc') {
            return String(a.name ?? '').localeCompare(
              String(b.name ?? ''),
              'id',
            );
          }
          if (sortBy === 'stock_asc') {
            return usableStock(a) - usableStock(b);
          }
          return usableStock(b) - usableStock(a);
        });
  const lowCount = ingredients.filter(
    (i) => stockCondition(i).value === 'low',
  ).length;
  const emptyCount = ingredients.filter(
    (i) => stockCondition(i).value === 'empty',
  ).length;
  const expiredCount = ingredients.filter(
    (i) => Number(i.expired_balance) > 0,
  ).length;
  const filtered = Boolean(
    search || area || condition !== 'all' || sortBy !== 'default',
  );
  function reset() {
    setArea('');
    setSearch('');
    setCondition('all');
    setSortBy('default');
  }
  const inventoryFilterCount =
    (area ? 1 : 0) +
    (condition !== 'all' ? 1 : 0) +
    (sortBy !== 'default' ? 1 : 0);
  const areaLabelMap: Record<string, string> = {
    bar: 'Area Bar',
    kitchen: 'Area Dapur',
    unassigned: 'Belum diatur',
  };
  const conditionLabelMap: Record<string, string> = {
    all: 'Semua kondisi',
    low: 'Stok menipis',
    empty: 'Stok habis',
    expired: 'Kedaluwarsa',
  };
  const sortLabelMap: Record<string, string> = {
    default: 'Urutan bawaan',
    name_asc: 'Nama A–Z',
    stock_asc: 'Stok tersedikit',
    stock_desc: 'Stok terbanyak',
  };
  function open(kind: string, item: Row | null = null) {
    setSelected(item);
    setReceivingId(item?.id ?? '');
    setModal(kind);
  }
  function done() {
    setModal('');
    setSelected(null);
    setSelectedIds([]);
    changed();
  }
  const chosen = ingredients.filter((i) => selectedIds.includes(i.id));
  return (
    <section className="inventoryPage">
      {isPhone && view === 'stock' && (
        <MobileTopBarPortal active>
          <MobileTopAppBar
            variant="main"
            title={tx('shell.navInventory', 'Persediaan')}
            subtitle={
              data
                ? rows.length === ingredients.length
                  ? `${ingredients.length} bahan`
                  : `${rows.length} dari ${ingredients.length} bahan`
                : 'Memuat stok'
            }
            trailing={
              <>
                {notificationsControl}
                {manage && (
                  <MobileTopAppBarPill
                    icon={<Plus size={15} strokeWidth={2.3} aria-hidden="true" />}
                    label="Stok"
                    onClick={() => open('receiving')}
                  />
                )}
              </>
            }
            secondaryContent={
              <div className="mtaSecondaryStack">
                <div
                  className="tabs statusFilter inventoryTabs mtaSubTabs"
                  role="group"
                  aria-label="Tampilan persediaan"
                >
                  <button
                    type="button"
                    aria-pressed
                    className="selected"
                    onClick={() => setView('stock')}
                  >
                    Stok bahan
                  </button>
                  <button
                    type="button"
                    aria-pressed={false}
                    onClick={() => setView('history')}
                  >
                    Riwayat bahan baku
                  </button>
                </div>
                <div className="mtaSecondaryToolRow">
                  <button
                    type="button"
                    className={`mtaSecondarySearchBtn ${search.trim() ? 'isActive' : ''}`}
                    onClick={() => setSearchSheetOpen(true)}
                  >
                    <Search size={16} strokeWidth={2.1} aria-hidden="true" />
                    <span>
                      {search.trim()
                        ? `Cari: ${search.trim()}`
                        : 'Cari bahan persediaan…'}
                    </span>
                  </button>
                  <MobileTopAppBarAction
                    icon={
                      <SlidersHorizontal
                        size={18}
                        strokeWidth={2.1}
                        aria-hidden="true"
                      />
                    }
                    label="Filter area & kondisi stok"
                    badgeCount={inventoryFilterCount}
                    active={inventoryFilterCount > 0}
                    onClick={() => {
                      setDraftArea(area);
                      setDraftCondition(condition);
                      setDraftSortBy(sortBy);
                      setFilterSheetOpen(true);
                    }}
                  />
                  <DataTransfer
                    kind="inventory"
                    canImport={manage}
                    onDone={changed}
                    iconOnly
                    triggerClassName="mtaActionBtn"
                    leadingItems={
                      manage ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => open('ingredient')}
                        >
                          Tambah bahan
                        </button>
                      ) : undefined
                    }
                  />
                </div>
              </div>
            }
          />
        </MobileTopBarPortal>
      )}
      <div className="pageToolbarRow desktopTabletToolbarRow">
        <div
          className="tabs statusFilter inventoryTabs"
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
        {view === 'stock' && (
          <div className="headingActions">
            <DataTransfer
              kind="inventory"
              canImport={manage}
              onDone={changed}
              leadingItems={
                manage ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => open('ingredient')}
                  >
                    Tambah bahan
                  </button>
                ) : undefined
              }
            />
            {manage && (
              <button
                type="button"
                className="primary"
                onClick={() => open('receiving')}
              >
                Stok masuk
              </button>
            )}
          </div>
        )}
      </div>
      <ErrorLine error={error} />
      {!data && !error && <p role="status">Memuat persediaan…</p>}
      {error && <button onClick={() => void reload()}>Coba lagi</button>}
      {view === 'stock' && data && (
        <>
          {isPhone ? (
            <>
              <div
                className="mobileCompactStrip"
                role="group"
                aria-label="Ringkasan kondisi stok"
              >
                <button
                  type="button"
                  className={`mobileStatChip ${condition === 'all' ? 'isActive' : ''}`}
                  aria-pressed={condition === 'all'}
                  onClick={() => setCondition('all')}
                >
                  <span>Total</span>
                  <strong>{number(ingredients.length)}</strong>
                </button>
                <button
                  type="button"
                  className={`mobileStatChip isWarn ${condition === 'low' ? 'isActive' : ''}`}
                  aria-pressed={condition === 'low'}
                  onClick={() =>
                    setCondition((prev) => (prev === 'low' ? 'all' : 'low'))
                  }
                >
                  <span>Menipis</span>
                  <strong>{number(lowCount)}</strong>
                </button>
                <button
                  type="button"
                  className={`mobileStatChip isDanger ${condition === 'empty' ? 'isActive' : ''}`}
                  aria-pressed={condition === 'empty'}
                  onClick={() =>
                    setCondition((prev) => (prev === 'empty' ? 'all' : 'empty'))
                  }
                >
                  <span>Habis</span>
                  <strong>{number(emptyCount)}</strong>
                </button>
                <button
                  type="button"
                  className={`mobileStatChip isDanger ${condition === 'expired' ? 'isActive' : ''}`}
                  aria-pressed={condition === 'expired'}
                  onClick={() =>
                    setCondition((prev) =>
                      prev === 'expired' ? 'all' : 'expired',
                    )
                  }
                >
                  <span>Kedaluwarsa</span>
                  <strong>{number(expiredCount)}</strong>
                </button>
              </div>
              <MobileActiveFilterStrip
                searchValue={search}
                onClearSearch={() => setSearch('')}
                summaries={[
                  ...(area
                    ? [
                        {
                          id: 'area',
                          label: areaLabelMap[area] ?? area,
                          onRemove: () => setArea(''),
                        },
                      ]
                    : []),
                  ...(condition !== 'all'
                    ? [
                        {
                          id: 'condition',
                          label: conditionLabelMap[condition] ?? condition,
                          onRemove: () => setCondition('all'),
                        },
                      ]
                    : []),
                  ...(sortBy !== 'default'
                    ? [
                        {
                          id: 'sort',
                          label: sortLabelMap[sortBy] ?? sortBy,
                          onRemove: () => setSortBy('default'),
                        },
                      ]
                    : []),
                ]}
                onResetAll={reset}
              />
            </>
          ) : (
            <>
              <section className="rexoraMetricStrip" aria-label="Ringkasan kondisi stok">
                <button
                  type="button"
                  className={`rexoraMetricTile ${condition === 'all' ? 'isActive' : ''}`}
                  aria-pressed={condition === 'all'}
                  onClick={() => setCondition('all')}
                >
                  <span className="rexoraMetricHead">
                    <span className="rexoraMetricIcon" aria-hidden="true">
                      <Package />
                    </span>
                    <span>Total bahan</span>
                  </span>
                  <strong>{number(ingredients.length)}</strong>
                </button>
                <button
                  type="button"
                  className={`rexoraMetricTile isWarning ${condition === 'low' ? 'isActive' : ''}`}
                  aria-pressed={condition === 'low'}
                  onClick={() =>
                    setCondition((prev) => (prev === 'low' ? 'all' : 'low'))
                  }
                >
                  <span className="rexoraMetricHead">
                    <span className="rexoraMetricIcon" aria-hidden="true">
                      <AlertTriangle />
                    </span>
                    <span>Stok menipis</span>
                  </span>
                  <strong>{number(lowCount)}</strong>
                </button>
                <button
                  type="button"
                  className={`rexoraMetricTile isCritical ${condition === 'empty' ? 'isActive' : ''}`}
                  aria-pressed={condition === 'empty'}
                  onClick={() =>
                    setCondition((prev) => (prev === 'empty' ? 'all' : 'empty'))
                  }
                >
                  <span className="rexoraMetricHead">
                    <span className="rexoraMetricIcon" aria-hidden="true">
                      <PackageX />
                    </span>
                    <span>Stok habis</span>
                  </span>
                  <strong>{number(emptyCount)}</strong>
                </button>
                <button
                  type="button"
                  className={`rexoraMetricTile isCritical ${condition === 'expired' ? 'isActive' : ''}`}
                  aria-pressed={condition === 'expired'}
                  onClick={() =>
                    setCondition((prev) =>
                      prev === 'expired' ? 'all' : 'expired',
                    )
                  }
                >
                  <span className="rexoraMetricHead">
                    <span className="rexoraMetricIcon" aria-hidden="true">
                      <CalendarX2 />
                    </span>
                    <span>Kedaluwarsa</span>
                  </span>
                  <strong>{number(expiredCount)}</strong>
                </button>
              </section>
              <div className="inventoryToolbar">
                <div className="toolbarLeftGroup">
                  <AreaFilter value={area} onChange={setArea} />
                </div>
                <div className="toolbarRightGroup">
                  <ExpandableSearch
                    value={search}
                    onChange={setSearch}
                    label="Cari bahan"
                    placeholder="Cari bahan atau SKU…"
                  />
                  {filtered && (
                    <button
                      type="button"
                      className="toolbarResetBtn"
                      onClick={reset}
                    >
                      Reset filter
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
          {!!unassigned && manage && (
            <div className="inventorySetup">
              <span>{number(unassigned)} bahan belum memiliki area.</span>
              <button
                onClick={() => {
                  setArea('unassigned');
                  setSearch('');
                  setCondition('all');
                }}
              >
                Atur area bahan
              </button>
            </div>
          )}
          {selectedIds.length > 0 && (
            <div className="inventorySelection" role="status">
              <strong>{number(selectedIds.length)} bahan dipilih</strong>
              <button onClick={() => setModal('area')}>Ubah area</button>
              <button
                type="button"
                className="ghostAction"
                onClick={() => setSelectedIds([])}
              >
                Batalkan pilihan
              </button>
            </div>
          )}
          {!rows.length ? (
            <Empty
              title={
                filtered
                  ? 'Bahan belum ditemukan'
                  : 'Belum ada bahan baku'
              }
              illustration={filtered ? 'search' : 'inventory'}
            >
              {filtered
                ? 'Coba kata kunci lain atau reset filter yang aktif.'
                : 'Tambahkan bahan baku untuk mulai mencatat stok.'}
            </Empty>
          ) : isPhone ? (
            <div className="mobileConsumerCards" role="region" aria-label="Daftar stok bahan">
              {rows.map((i) => {
                const state = stockCondition(i);
                const areaText =
                  preparationAreas.find((a) => a.value === i.preparation_area)
                    ?.label ?? 'Belum diatur';
                return (
                  <article className="mobileConsumerCard" key={i.id}>
                    <div className="mobileCardTopRow">
                      <div className="mobileCardMediaRow">
                        {manage && (
                          <label className="inventoryCheckbox">
                            <input
                              type="checkbox"
                              aria-label={`Pilih ${i.name}`}
                              checked={selectedIds.includes(i.id)}
                              onChange={(e) =>
                                setSelectedIds(
                                  e.target.checked
                                    ? [...selectedIds, i.id]
                                    : selectedIds.filter((id) => id !== i.id),
                                )
                              }
                            />
                          </label>
                        )}
                        <div className="mobileCardMain">
                          <strong className="mobileCardTitle">{i.name}</strong>
                          <span className="mobileCardSub">
                            {areaText}
                            {i.sku ? ` · ${i.sku}` : ''} · Min.{' '}
                            {number(i.reorder_point)} {i.base_unit}
                          </span>
                        </div>
                      </div>
                      <div className="mobileCardPriceCol">
                        <strong className="mobileCardPrice">
                          {number(usableStock(i))} {i.base_unit}
                        </strong>
                      </div>
                    </div>
                    <div className="mobileCardFooterRow">
                      <div className="mobileCardBadges">
                        <span className={`inventoryStatus ${state.value}`}>
                          {state.label}
                        </span>
                        {Number(i.expired_balance) > 0 && (
                          <span className="badge danger">
                            Kedaluwarsa {number(i.expired_balance)}{' '}
                            {i.base_unit}
                          </span>
                        )}
                      </div>
                      <div className="mobileCardActionRow">
                        <button
                          type="button"
                          className="actionBtn"
                          aria-label={`Rincian ${i.name}`}
                          onClick={() => open('detail', i)}
                        >
                          Rincian
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <InventoryTable
              label="Daftar stok bahan"
              head={
                <tr>
                  {manage && (
                    <th className="inventoryPick">
                      <label className="inventoryCheckbox">
                        <input
                          type="checkbox"
                          aria-label="Pilih semua bahan yang ditampilkan"
                          checked={
                            rows.length > 0 &&
                            rows.every((i) => selectedIds.includes(i.id))
                          }
                          onChange={(e) =>
                            setSelectedIds(
                              e.target.checked
                                ? [
                                    ...new Set([
                                      ...selectedIds,
                                      ...rows.map((i) => i.id),
                                    ]),
                                  ]
                                : selectedIds.filter(
                                    (id) => !rows.some((i) => i.id === id),
                                  ),
                            )
                          }
                        />
                      </label>
                    </th>
                  )}
                  <th scope="col">
                    <span className="thPill">Bahan</span>
                  </th>
                  <th scope="col" className="inventoryNumeric tableColRight">
                    <span className="thPill">Stok siap pakai</span>
                  </th>
                  <th scope="col">
                    <span className="thPill">Kondisi</span>
                  </th>
                  <th scope="col" className="inventoryAction">
                    <span className="thPill">Tindakan</span>
                  </th>
                </tr>
              }
            >
              {rows.map((i) => {
                const state = stockCondition(i);
                return (
                  <tr key={i.id}>
                    {manage && (
                      <td className="inventoryPick">
                        <label className="inventoryCheckbox">
                          <input
                            type="checkbox"
                            aria-label={`Pilih ${i.name}`}
                            checked={selectedIds.includes(i.id)}
                            onChange={(e) =>
                              setSelectedIds(
                                e.target.checked
                                  ? [...selectedIds, i.id]
                                  : selectedIds.filter((id) => id !== i.id),
                              )
                            }
                          />
                        </label>
                      </td>
                    )}
                    <td>
                      <strong>{i.name}</strong>
                      <small className="cellSub">
                        {preparationAreas.find(
                          (a) => a.value === i.preparation_area,
                        )?.label ?? 'Belum diatur'}
                      </small>
                    </td>
                    <td className="inventoryNumeric">
                      <strong>
                        {number(usableStock(i))} {i.base_unit}
                      </strong>
                      <small className="cellSub">
                        Min. {number(i.reorder_point)} {i.base_unit}
                      </small>
                    </td>
                    <td>
                      <span className={`inventoryStatus ${state.value}`}>
                        {state.label}
                      </span>
                      {Number(i.expired_balance) > 0 && (
                        <small className="inventoryWarning">
                          Kedaluwarsa {number(i.expired_balance)} {i.base_unit}
                        </small>
                      )}
                    </td>
                    <td className="inventoryAction">
                      <button
                        type="button"
                        className="tableActionLink"
                        aria-label={`Rincian ${i.name}`}
                        onClick={() => open('detail', i)}
                      >
                        Rincian
                      </button>
                    </td>
                  </tr>
                );
              })}
            </InventoryTable>
          )}
          <p className="inventoryCount">
            {number(rows.length)} dari {number(ingredients.length)} bahan · stok
            outlet aktif
          </p>
        </>
      )}
      {view === 'history' && (
        <InventoryHistory
          area={area}
          onAreaChange={setArea}
          view={view}
          onSwitchView={setView}
          notificationsControl={notificationsControl}
        />
      )}
      {modal === 'detail' && ingredient && (
        <Modal
          title={ingredient.name}
          subtitle="Rincian stok, area pengelola, dan batch kedaluwarsa"
          headerVariant="detail"
          mobileMode="fullscreen"
          onClose={() => setModal('')}
        >
          <dl className="inventoryDetails">
            <div>
              <dt>Area pengelola</dt>
              <dd>
                {preparationAreas.find(
                  (a) => a.value === ingredient.preparation_area,
                )?.label ?? 'Belum diatur'}
              </dd>
            </div>
            <div>
              <dt>Stok siap pakai</dt>
              <dd>
                {number(usableStock(ingredient))} {ingredient.base_unit}
              </dd>
            </div>
            <div>
              <dt>Batas minimum</dt>
              <dd>
                {number(ingredient.reorder_point)} {ingredient.base_unit}
              </dd>
            </div>
            <div>
              <dt>Biaya per {ingredient.base_unit}</dt>
              <dd>{unitCost(ingredient.unit_cost)}</dd>
            </div>
            <div>
              <dt>Masuk terakhir</dt>
              <dd>{stockDate(ingredient.last_received_on)}</dd>
            </div>
            <div>
              <dt>Kedaluwarsa terdekat</dt>
              <dd>
                {ingredient.requires_expiry
                  ? ingredient.next_expiry_at
                    ? stockDate(ingredient.next_expiry_at)
                    : 'Tidak ada batch layak pakai'
                  : 'Tidak dilacak'}
              </dd>
            </div>
            {Number(ingredient.expired_balance) > 0 && (
              <div>
                <dt>Stok kedaluwarsa</dt>
                <dd>
                  {number(ingredient.expired_balance)} {ingredient.base_unit}
                </dd>
              </div>
            )}
          </dl>
          <details className="inventoryOptional">
            <summary>Identitas bahan</summary>
            <p>SKU: {ingredient.sku}</p>
            <p>Status: {ingredient.active ? 'Aktif' : 'Diarsipkan'}</p>
          </details>
          {manage && (
            <div className="inventoryDialogActions">
              <button
                className="primary"
                disabled={!ingredient.active}
                onClick={() => open('receiving', ingredient)}
              >
                Stok masuk
              </button>
              <button onClick={() => open('ingredient', ingredient)}>
                Ubah bahan
              </button>
              <button
                disabled={!ingredient.active}
                onClick={() => {
                  setMovementType('waste');
                  open('movement', ingredient);
                }}
              >
                Koreksi stok
              </button>
            </div>
          )}
        </Modal>
      )}
      {modal === 'ingredient' && (
        <IngredientForm
          ingredient={ingredient}
          onClose={() => setModal('')}
          onDone={done}
        />
      )}
      {modal === 'receiving' && (
        <Modal
          title="Catat stok masuk"
          subtitle="Catat penerimaan barang dan harga beli batch baru"
          headerVariant="focused"
          mobileMode="fullscreen"
          dismissibleByBackdrop={false}
          onClose={() => setModal('')}
        >
          <Form
            label="Simpan penerimaan"
            successMessage="Stok masuk berhasil dicatat."
            submit={(d) =>
              api('/inventory/movements', 'POST', {
                ingredientId: d.ingredientId,
                type: 'receiving',
                quantity: Number(d.quantity),
                receivedDate: d.receivedDate,
                expiryDate: d.expiryDate || '',
                lotCode: d.lotCode || '',
                reason: d.reason || 'Penerimaan stok',
              })
            }
            onDone={done}
          >
            <Field
              label="Bahan"
              name="ingredientId"
              value={receivingId}
              onChange={setReceivingId}
              options={[
                { value: '', label: 'Pilih bahan' },
                ...ingredients
                  .filter((i) => i.active)
                  .map((i) => ({
                    value: i.id,
                    label: `${i.name} · ${i.base_unit}`,
                  })),
              ]}
            />
            <div className="formGrid">
              <Field
                label={`Jumlah masuk${receiving ? ` (${receiving.base_unit})` : ''}`}
                name="quantity"
                type="number"
                min={0.0001}
              />
              <Field
                label="Tanggal masuk"
                name="receivedDate"
                type="date"
                value={today()}
                max={today()}
              />
            </div>
            <details
              className="inventoryOptional"
              open={receiving?.requires_expiry || undefined}
            >
              <summary>
                Kedaluwarsa & batch
                {receiving?.requires_expiry
                  ? ' · tanggal wajib diisi'
                  : ' (opsional)'}
              </summary>
              <div className="formGrid">
                <Field
                  key={receivingId}
                  label="Tanggal kedaluwarsa"
                  name="expiryDate"
                  type="date"
                  required={Boolean(receiving?.requires_expiry)}
                />
                <Field
                  label="Kode batch pemasok"
                  name="lotCode"
                  required={false}
                  maxLength={100}
                />
              </div>
            </details>
            <Field
              label="Catatan penerimaan (opsional)"
              name="reason"
              required={false}
              maxLength={300}
            />
          </Form>
        </Modal>
      )}
      {modal === 'area' && (
        <Modal title="Ubah area bahan" onClose={() => setModal('')}>
          <p>
            {number(chosen.length)} bahan akan dipindahkan ke area yang dipilih.
            Resep dan jumlah stok tidak berubah.
          </p>
          <p className="muted">{chosen.map((i) => i.name).join(', ')}</p>
          <Form
            label="Simpan area"
            successMessage="Area bahan diperbarui."
            submit={(d) =>
              api('/inventory/areas', 'POST', {
                ingredientIds: selectedIds,
                preparationArea: d.preparationArea,
              })
            }
            onDone={done}
          >
            <Field
              label="Area pengelola"
              name="preparationArea"
              options={[{ value: '', label: 'Pilih area' }, ...areas]}
            />
          </Form>
        </Modal>
      )}
      {modal === 'movement' && (
        <Modal
          title="Koreksi stok"
          subtitle="Catat bahan terbuang, opname, atau penyesuaian saldo"
          headerVariant="focused"
          mobileMode="fullscreen"
          dismissibleByBackdrop={false}
          onClose={() => setModal('')}
        >
          <p className="muted">
            Catat bahan terbuang, hasil hitung stok, atau penyesuaian. Untuk
            penerimaan, gunakan Stok masuk.
          </p>
          <Form
            label="Simpan koreksi"
            submit={(d) =>
              api('/inventory/movements', 'POST', {
                ...d,
                quantity: Number(d.quantity),
                destinationOutletId: d.destinationOutletId || undefined,
              })
            }
            onDone={done}
          >
            <Field
              label="Bahan"
              name="ingredientId"
              value={ingredient?.id}
              options={ingredients
                .filter((i) => i.active)
                .map((i) => ({
                  value: i.id,
                  label: `${i.name} · ${i.base_unit}`,
                }))}
            />
            <Field
              label="Jenis koreksi"
              name="type"
              value={movementType}
              onChange={setMovementType}
              options={[
                { value: 'waste', label: 'Bahan terbuang' },
                { value: 'count', label: 'Stok opname' },
                { value: 'adjustment', label: 'Penyesuaian (+ / −)' },
                { value: 'transfer', label: 'Transfer ke outlet lain' },
              ]}
            />
            <Field
              label={
                movementType === 'count'
                  ? 'Jumlah stok fisik'
                  : 'Jumlah dalam satuan dasar'
              }
              name="quantity"
              type="number"
              min={movementType === 'adjustment' ? undefined : 0}
            />
            {movementType === 'transfer' && (
              <Field
                label="Outlet tujuan"
                name="destinationOutletId"
                options={[
                  { value: '', label: 'Pilih outlet' },
                  ...me.outlets
                    .filter((o: Row) => o.id !== me.user.outletId)
                    .map((o: Row) => ({ value: o.id, label: o.name })),
                ]}
              />
            )}
            <Field
              label="Alasan koreksi"
              name="reason"
              type="textarea"
              minLength={3}
              maxLength={300}
            />
          </Form>
        </Modal>
      )}
      {isPhone && view === 'stock' && (
        <>
          <MobileSearchSheet
            open={searchSheetOpen}
            onClose={() => setSearchSheetOpen(false)}
            value={search}
            onChange={setSearch}
            storageKey="inventory"
            label="Cari bahan baku"
            placeholder="Ketik nama bahan atau SKU…"
            suggestions={ingredients.slice(0, 6).map((i) => String(i.name))}
            loading={!data && !error}
            error={error}
            emptyText={
              search.trim() && rows.length === 0
                ? 'Bahan baku tidak ditemukan.'
                : undefined
            }
            resultSummary={
              search.trim()
                ? `${rows.length} bahan cocok dengan "${search.trim()}"`
                : undefined
            }
          />
          <MobileBottomSheet
            open={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            title="Filter & Urutkan Stok"
            subtitle="Pilih area persiapan, kondisi stok, dan urutan"
            footer={
              <>
                <button
                  type="button"
                  className="mbsBtnSecondary"
                  disabled={
                    !draftArea &&
                    draftCondition === 'all' &&
                    draftSortBy === 'default'
                  }
                  onClick={() => {
                    setDraftArea('');
                    setDraftCondition('all');
                    setDraftSortBy('default');
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="mbsBtnPrimary"
                  onClick={() => {
                    setArea(draftArea);
                    setCondition(draftCondition);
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
              title="Area persiapan"
              name="inventory-area"
              value={draftArea}
              onChange={setDraftArea}
              options={[
                { value: '', label: 'Semua area' },
                { value: 'bar', label: 'Bar' },
                { value: 'kitchen', label: 'Dapur' },
                { value: 'unassigned', label: 'Belum diatur' },
              ]}
            />
            <MobileRadioFilterGroup
              title="Kondisi stok"
              name="inventory-condition"
              value={draftCondition}
              onChange={setDraftCondition}
              options={[
                { value: 'all', label: `Semua (${ingredients.length})` },
                { value: 'low', label: `Stok menipis (${lowCount})` },
                { value: 'empty', label: `Stok habis (${emptyCount})` },
                { value: 'expired', label: `Kedaluwarsa (${expiredCount})` },
              ]}
            />
            <MobileRadioFilterGroup
              title="Urutkan bahan"
              name="inventory-sort"
              value={draftSortBy}
              onChange={(next) =>
                setDraftSortBy(
                  next as 'default' | 'name_asc' | 'stock_asc' | 'stock_desc',
                )
              }
              options={[
                { value: 'default', label: 'Urutan bawaan' },
                { value: 'name_asc', label: 'Nama (A–Z)' },
                { value: 'stock_asc', label: 'Stok paling sedikit' },
                { value: 'stock_desc', label: 'Stok paling banyak' },
              ]}
            />
          </MobileBottomSheet>
        </>
      )}
    </section>
  );
}
function IngredientForm({
  ingredient,
  onClose,
  onDone,
}: {
  ingredient: Row | null;
  onClose: () => void;
  onDone: () => void;
}) {
  return (
    <Modal
      title={ingredient ? 'Ubah bahan' : 'Tambah bahan'}
      subtitle="Atur nama bahan, satuan, area persiapan, dan batas minimum"
      headerVariant="focused"
      mobileMode="fullscreen"
      dismissibleByBackdrop={false}
      onClose={onClose}
    >
      <Form
        label="Simpan bahan"
        submit={(d) =>
          api(
            ingredient ? `/ingredients/${ingredient.id}` : '/ingredients',
            ingredient ? 'PUT' : 'POST',
            {
              ...d,
              sku: ingredient?.sku || undefined,
              unitCost: Number(d.unitCost),
              reorderPoint: Number(d.reorderPoint),
              initialQuantity: Number(d.initialQuantity || 0),
              receivedDate:
                Number(d.initialQuantity || 0) > 0 ? d.receivedDate : '',
              active: ingredient ? d.active === 'true' : true,
            },
          )
        }
        onDone={onDone}
      >
        <h3 className="inventoryFormHeading">Informasi bahan</h3>
        <div className="formGrid">
          <Field label="Nama bahan" name="name" value={ingredient?.name} />
          <Field
            label="Area pengelola"
            name="preparationArea"
            value={ingredient?.preparation_area}
            options={[{ value: '', label: 'Pilih area' }, ...areas]}
          />
          {ingredient ? (
            <div className="field">
              <span>Satuan dasar</span>
              <strong>{ingredient.base_unit}</strong>
              <input
                type="hidden"
                name="baseUnit"
                value={ingredient.base_unit}
              />
            </div>
          ) : (
            <Field
              label="Satuan dasar"
              name="baseUnit"
              value="g"
              options={['g', 'ml', 'pcs'].map((value) => ({
                value,
                label: value,
              }))}
            />
          )}
          <CurrencyField
            label="Biaya per satuan (Rp)"
            name="unitCost"
            fractionDigits={4}
            min={0}
            value={ingredient?.unit_cost ?? 0}
          />
          <Field
            label="Batas minimum stok"
            name="reorderPoint"
            type="number"
            min={0}
            value={Number(ingredient?.reorder_point ?? 0)}
          />
        </div>
        {!ingredient && (
          <>
            <p className="formHint">SKU dibuat otomatis saat bahan disimpan.</p>
            <details className="inventoryOptional">
              <summary>Catat stok awal (opsional)</summary>
              <div className="formGrid">
                <Field
                  label="Jumlah stok awal"
                  name="initialQuantity"
                  type="number"
                  min={0}
                  value={0}
                  required={false}
                />
                <Field
                  label="Tanggal masuk"
                  name="receivedDate"
                  type="date"
                  value={today()}
                  max={today()}
                  required={false}
                />
                <Field
                  label="Tanggal kedaluwarsa (opsional)"
                  name="expiryDate"
                  type="date"
                  required={false}
                />
                <Field
                  label="Kode batch pemasok (opsional)"
                  name="lotCode"
                  required={false}
                />
              </div>
            </details>
          </>
        )}
        {ingredient && (
          <details className="inventoryOptional">
            <summary>Status & SKU</summary>
            <p>SKU: {ingredient.sku}</p>
            <Field
              label="Status bahan"
              name="active"
              value={String(ingredient.active)}
              options={[
                { value: 'true', label: 'Aktif' },
                { value: 'false', label: 'Diarsipkan' },
              ]}
            />
          </details>
        )}
      </Form>
    </Modal>
  );
}
function InventoryHistory({
  area,
  onAreaChange,
  view = 'history',
  onSwitchView,
  notificationsControl,
}: {
  area: string;
  onAreaChange: (area: string) => void;
  view?: 'stock' | 'history';
  onSwitchView?: (next: 'stock' | 'history') => void;
  notificationsControl?: ReactNode;
}) {
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const isPhone = useIsPhoneViewport();
  const [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [type, setType] = useState('all'),
    [from, setFrom] = useState(daysAgo(30, today())),
    [to, setTo] = useState(today()),
    [page, setPage] = useState(1),
    [detail, setDetail] = useState<Row | null>(null),
    [searchSheetOpen, setSearchSheetOpen] = useState(false),
    [filterSheetOpen, setFilterSheetOpen] = useState(false),
    [draftArea, setDraftArea] = useState(area),
    [draftType, setDraftType] = useState('all'),
    [draftRange, setDraftRange] = useState<{ from: string; to: string }>({
      from: daysAgo(30, today()),
      to: today(),
    });
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const params = new URLSearchParams({
    view: 'history',
    page: String(page),
    pageSize: '20',
    type,
    area: area || 'all',
    search: query,
  });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const { data, error, reload } = useData(
    `/inventory?${params.toString()}`,
    30000,
  );
  const rows: Row[] = data?.movements ?? [],
    pagination = data?.pagination;
  const isFiltered = Boolean(area || query || type !== 'all');
  const historyFilterCount =
    (area ? 1 : 0) + (type !== 'all' ? 1 : 0) + (from || to ? 1 : 0);
  const historyAreaLabelMap: Record<string, string> = {
    bar: 'Area Bar',
    kitchen: 'Area Dapur',
    unassigned: 'Belum diatur',
  };
  function reset() {
    setSearch('');
    setQuery('');
    setType('all');
    onAreaChange('');
    setPage(1);
  }
  return (
    <section className="inventoryHistory" aria-label="Riwayat bahan baku">
      {isPhone ? (
        <>
          <MobileTopBarPortal active>
            <MobileTopAppBar
              variant="main"
              title={tx('shell.navInventory', 'Persediaan')}
              subtitle="Riwayat keluar-masuk bahan baku"
              trailing={notificationsControl}
              secondaryContent={
                <div className="mtaSecondaryStack">
                  <div
                    className="tabs statusFilter inventoryTabs mtaSubTabs"
                    role="group"
                    aria-label="Tampilan persediaan"
                  >
                    <button
                      type="button"
                      aria-pressed={view === 'stock'}
                      className={view === 'stock' ? 'selected' : ''}
                      onClick={() => onSwitchView?.('stock')}
                    >
                      Stok bahan
                    </button>
                    <button
                      type="button"
                      aria-pressed={view === 'history'}
                      className={view === 'history' ? 'selected' : ''}
                      onClick={() => onSwitchView?.('history')}
                    >
                      Riwayat bahan baku
                    </button>
                  </div>
                  <div className="mtaSecondaryToolRow">
                    <button
                      type="button"
                      className={`mtaSecondarySearchBtn ${search.trim() ? 'isActive' : ''}`}
                      onClick={() => setSearchSheetOpen(true)}
                    >
                      <Search size={16} strokeWidth={2.1} aria-hidden="true" />
                      <span>
                        {search.trim()
                          ? `Cari: ${search.trim()}`
                          : 'Cari riwayat bahan…'}
                      </span>
                    </button>
                    <MobileTopAppBarAction
                      icon={
                        <SlidersHorizontal
                          size={18}
                          strokeWidth={2.1}
                          aria-hidden="true"
                        />
                      }
                      label="Filter riwayat bahan baku"
                      badgeCount={historyFilterCount}
                      active={historyFilterCount > 0}
                      onClick={() => {
                        setDraftArea(area);
                        setDraftType(type);
                        setDraftRange({ from, to });
                        setFilterSheetOpen(true);
                      }}
                    />
                  </div>
                </div>
              }
            />
          </MobileTopBarPortal>
          <MobileActiveFilterStrip
            searchValue={search}
            onClearSearch={() => {
              setSearch('');
              setQuery('');
              setPage(1);
            }}
            summaries={[
              ...(area
                ? [
                    {
                      id: 'area',
                      label: historyAreaLabelMap[area] ?? area,
                      onRemove: () => {
                        onAreaChange('');
                        setPage(1);
                      },
                    },
                  ]
                : []),
              ...(type !== 'all'
                ? [
                    {
                      id: 'type',
                      label: types[type] ?? type,
                      onRemove: () => {
                        setType('all');
                        setPage(1);
                      },
                    },
                  ]
                : []),
              ...(from || to
                ? [
                    {
                      id: 'date',
                      label:
                        from && to ? `${from} s.d. ${to}` : from || to,
                      onRemove: () => {
                        setFrom('');
                        setTo('');
                        setPage(1);
                      },
                    },
                  ]
                : []),
            ]}
            onResetAll={() => {
              reset();
              setFrom('');
              setTo('');
            }}
          />
        </>
      ) : (
        <div className="inventoryToolbar">
          <div className="toolbarLeftGroup">
            <AreaFilter
              value={area}
              onChange={(value) => {
                onAreaChange(value);
                setPage(1);
              }}
            />
            <DateRangePicker
              from={from}
              to={to}
              maxDate={today()}
              maxSpanDays={366}
              label="Semua tanggal"
              allowClear
              onClear={() => {
                setFrom('');
                setTo('');
                setPage(1);
              }}
              onApply={({ from: nextFrom, to: nextTo }) => {
                setFrom(nextFrom);
                setTo(nextTo);
                setPage(1);
              }}
            />
            <label className="inventoryFilter">
              <span className="srOnly">Jenis aktivitas</span>
              <SelectControl
                aria-label="Jenis aktivitas"
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">Semua aktivitas</option>
                {Object.entries(types).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectControl>
            </label>
          </div>
          <div className="toolbarRightGroup">
            <ExpandableSearch
              value={search}
              onChange={setSearch}
              label="Cari riwayat bahan"
              placeholder="Cari bahan atau pesanan…"
            />
            {isFiltered && (
              <button type="button" className="toolbarResetBtn" onClick={reset}>
                Reset filter
              </button>
            )}
          </div>
        </div>
      )}
      <ErrorLine error={error} />
      {error && <button onClick={() => void reload()}>Coba lagi</button>}
      {!data && !error ? (
        <p role="status">Memuat riwayat…</p>
      ) : !rows.length ? (
        <>
          <Empty
            title={
              isFiltered
                ? 'Riwayat belum ditemukan'
                : 'Belum ada aktivitas stok'
            }
            illustration="search"
          >
            {area
              ? `Belum ada pergerakan stok ${area === 'bar' ? 'Bar' : area === 'kitchen' ? 'Dapur' : 'Belum diatur'} pada periode ini.`
              : 'Coba rentang tanggal lain atau reset filter yang aktif.'}
          </Empty>
          <div className="inventoryEmptyActions">
            <button onClick={reset}>Reset filter</button>
            <button
              onClick={() => {
                setFrom('');
                setTo('');
                setPage(1);
              }}
            >
              Lihat semua tanggal
            </button>
          </div>
        </>
      ) : isPhone ? (
        <div className="mobileConsumerCards" role="region" aria-label="Riwayat pergerakan stok">
          {rows.map((r) => (
            <article className="mobileConsumerCard" key={r.id}>
              <div className="mobileCardTopRow">
                <div className="mobileCardMain">
                  <strong className="mobileCardTitle">{r.name}</strong>
                  <span className="mobileCardSub">
                    {date(r.occurred_at)} ·{' '}
                    {r.display_name || 'Petugas tidak tercatat'}
                  </span>
                </div>
                <div className="mobileCardPriceCol">
                  <strong
                    className={`mobileCardPrice ${Number(r.quantity) < 0 ? 'inventoryWarning' : ''}`}
                  >
                    {Number(r.quantity) > 0 ? '+' : ''}
                    {number(r.quantity)} {r.base_unit}
                  </strong>
                  <span className="mobileCardSub">
                    Saldo {number(r.balance_after)} {r.base_unit}
                  </span>
                </div>
              </div>
              <div className="mobileCardFooterRow">
                <div className="mobileCardBadges">
                  <span className="badge neutral">
                    {types[r.type] ?? r.type}
                  </span>
                  {r.order_number && (
                    <span className="badge">{r.order_number}</span>
                  )}
                </div>
                <div className="mobileCardActionRow">
                  <button
                    type="button"
                    className="actionBtn"
                    aria-label={`Rincian riwayat ${r.name}`}
                    onClick={() => setDetail(r)}
                  >
                    Rincian
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <InventoryTable
          label="Riwayat pergerakan stok"
          head={
            <tr>
              <th>
                <span className="thPill">Waktu</span>
              </th>
              <th>
                <span className="thPill">Bahan</span>
              </th>
              <th>
                <span className="thPill">Aktivitas</span>
              </th>
              <th className="inventoryNumeric">
                <span className="thPill">Perubahan</span>
              </th>
              <th className="inventoryNumeric">
                <span className="thPill">Saldo akhir</span>
              </th>
              <th className="inventoryAction">
                <span className="thPill">Rincian</span>
              </th>
            </tr>
          }
        >
          {rows.map((r) => (
            <tr key={r.id}>
              <td data-label="Waktu">
                <time dateTime={r.occurred_at}>
                  {new Date(r.occurred_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  <small className="cellSub">
                    {new Date(r.occurred_at).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </small>
                </time>
              </td>
              <td data-label="Bahan">
                <strong>{r.name}</strong>
              </td>
              <td data-label="Aktivitas">{types[r.type] ?? r.type}</td>
              <td className="inventoryNumeric" data-label="Perubahan">
                <span
                  className={Number(r.quantity) < 0 ? 'inventoryWarning' : ''}
                >
                  {Number(r.quantity) > 0 ? '+' : ''}
                  {number(r.quantity)} {r.base_unit}
                </span>
              </td>
              <td className="inventoryNumeric" data-label="Saldo akhir">
                {number(r.balance_after)} {r.base_unit}
              </td>
              <td className="inventoryAction" data-label="Rincian">
                <button
                  aria-label={`Rincian riwayat ${r.name}`}
                  onClick={() => setDetail(r)}
                >
                  Rincian
                </button>
              </td>
            </tr>
          ))}
        </InventoryTable>
      )}
      {pagination && (
        <div className="inventoryPagination">
          <span>
            {number(pagination.total)} catatan · halaman {pagination.page} dari{' '}
            {pagination.totalPages}
          </span>
          <div>
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Sebelumnya
            </button>
            <button
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
      {detail && (
        <Modal
          title={`Riwayat ${detail.name}`}
          subtitle={date(detail.occurred_at)}
          headerVariant="detail"
          mobileMode="fullscreen"
          onClose={() => setDetail(null)}
        >
          <dl className="inventoryDetails">
            <div>
              <dt>Aktivitas</dt>
              <dd>{types[detail.type] ?? detail.type}</dd>
            </div>
            <div>
              <dt>Waktu pencatatan</dt>
              <dd>{date(detail.occurred_at)}</dd>
            </div>
            <div>
              <dt>Petugas</dt>
              <dd>{detail.display_name || 'Tidak tercatat'}</dd>
            </div>
            <div>
              <dt>Perubahan</dt>
              <dd>
                {Number(detail.quantity) > 0 ? '+' : ''}
                {number(detail.quantity)} {detail.base_unit}
              </dd>
            </div>
            <div>
              <dt>Saldo sebelumnya</dt>
              <dd>
                {number(detail.balance_before)} {detail.base_unit}
              </dd>
            </div>
            <div>
              <dt>Saldo sesudahnya</dt>
              <dd>
                {number(detail.balance_after)} {detail.base_unit}
              </dd>
            </div>
            {detail.type === 'receiving' && (
              <div>
                <dt>Tanggal masuk</dt>
                <dd>{stockDate(detail.entry_date)}</dd>
              </div>
            )}
            {detail.order_number && (
              <div>
                <dt>Nomor pesanan</dt>
                <dd>{detail.order_number}</dd>
              </div>
            )}
            {detail.lot_code && (
              <div>
                <dt>Batch pemasok</dt>
                <dd>{detail.lot_code}</dd>
              </div>
            )}
            {detail.expires_at && (
              <div>
                <dt>Kedaluwarsa</dt>
                <dd>{stockDate(detail.expires_at)}</dd>
              </div>
            )}
          </dl>
          {detail.menu_names && (
            <p>
              Isi pesanan: {detail.menu_names}. Rincian bahan per menu tersedia
              di Laporan → Menu terjual.
            </p>
          )}
          <p className="muted">
            {detail.reason || 'Tidak ada catatan tambahan.'}
          </p>
        </Modal>
      )}
      {isPhone && (
        <>
          <MobileSearchSheet
            open={searchSheetOpen}
            onClose={() => setSearchSheetOpen(false)}
            value={search}
            onChange={(next) => {
              setSearch(next);
              setPage(1);
            }}
            storageKey="inventory-history"
            label="Cari riwayat bahan"
            placeholder="Ketik nama bahan atau nomor pesanan…"
            suggestions={['Stok masuk', 'Pemakaian pesanan', 'Stok opname', 'Bahan terbuang']}
            loading={!data && !error}
            error={error}
            emptyText={
              search.trim() && rows.length === 0
                ? 'Riwayat bahan tidak ditemukan.'
                : undefined
            }
            resultSummary={
              search.trim()
                ? `${rows.length} riwayat cocok dengan "${search.trim()}"`
                : undefined
            }
          >
            <div className="mobileSearchResultList">
              {rows.slice(0, 8).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="mobileSearchResultItem"
                  onClick={() => {
                    setSearchSheetOpen(false);
                    setDetail(r);
                  }}
                >
                  <div>
                    <strong>{r.name}</strong>
                    <small>
                      {types[r.type] ?? r.type} · {date(r.occurred_at)}
                    </small>
                  </div>
                  <span className="mobileSearchResultAmount">
                    {Number(r.quantity) > 0 ? '+' : ''}
                    {number(r.quantity)} {r.base_unit}
                  </span>
                </button>
              ))}
            </div>
          </MobileSearchSheet>
          <MobileBottomSheet
            open={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            title="Filter Riwayat Stok"
            subtitle="Pilih area, jenis aktivitas, dan periode tanggal"
            footer={
            <>
              <button
                type="button"
                className="mbsBtnSecondary"
                disabled={
                  !draftArea &&
                  draftType === 'all' &&
                  !draftRange.from &&
                  !draftRange.to
                }
                onClick={() => {
                  setDraftArea('');
                  setDraftType('all');
                  setDraftRange({ from: '', to: '' });
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="mbsBtnPrimary"
                onClick={() => {
                  onAreaChange(draftArea);
                  setType(draftType);
                  setFrom(draftRange.from);
                  setTo(draftRange.to);
                  setPage(1);
                  setFilterSheetOpen(false);
                }}
              >
                Terapkan
              </button>
            </>
          }
        >
          <MobileRadioFilterGroup
            title="Area persiapan"
            name="history-area"
            value={draftArea}
            onChange={setDraftArea}
            options={[
              { value: '', label: 'Semua area' },
              { value: 'bar', label: 'Bar' },
              { value: 'kitchen', label: 'Dapur' },
              { value: 'unassigned', label: 'Belum diatur' },
            ]}
          />
          <MobileRadioFilterGroup
            title="Jenis aktivitas"
            name="history-type"
            value={draftType}
            onChange={setDraftType}
            options={[
              { value: 'all', label: 'Semua aktivitas' },
              ...Object.entries(types).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
          <MobileDateFilterGroup
            title="Periode aktivitas"
            from={draftRange.from}
            to={draftRange.to}
            maxDate={today()}
            presets={buildDateRangePresets(today(), {
              includeAll: true,
              includeNinety: true,
            })}
            onChange={setDraftRange}
          />
        </MobileBottomSheet>
        </>
      )}
    </section>
  );
}
