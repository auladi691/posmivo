'use client';
import { SelectControl } from './select-control';
import { useEffect, useState, type ReactNode } from 'react';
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
import { CurrencyField, Empty, Field, Modal } from './components';
import { ErrorLine, Form, Heading, useApp, useData } from './page';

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
  const { data, error, reload } = useData('/inventory?view=stock', 20000);
  const { me, can, changed } = useApp();
  const [view, setView] = useState('stock'),
    [area, setArea] = useState(''),
    [search, setSearch] = useState(''),
    [condition, setCondition] = useState('all');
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
  const rows = ingredients.filter(
    (i) =>
      matchesPreparationArea(i.preparation_area, area) &&
      `${i.name} ${i.sku}`.toLowerCase().includes(search.toLowerCase()) &&
      (condition === 'all' ||
        (condition === 'expired'
          ? Number(i.expired_balance) > 0
          : stockCondition(i).value === condition)),
  );
  const filtered = Boolean(search || area || condition !== 'all');
  function reset() {
    setArea('');
    setSearch('');
    setCondition('all');
  }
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
      <Heading
        title="Persediaan"
        description="Pantau stok dan catat bahan yang masuk."
      >
        <a
          className="button"
          href="/templates/Template-Persediaan-Halmit.xlsx"
          download
        >
          Template Excel
        </a>
        {manage && (
          <>
            <button onClick={() => open('ingredient')}>Tambah bahan</button>
            <button className="primary" onClick={() => open('receiving')}>
              Stok masuk
            </button>
          </>
        )}
      </Heading>
      <div className="tabs inventoryTabs" aria-label="Tampilan persediaan">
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
      <ErrorLine error={error} />
      {!data && !error && <p role="status">Memuat persediaan…</p>}
      {error && <button onClick={() => void reload()}>Coba lagi</button>}
      {view === 'stock' && data && (
        <>
          <div className="inventoryToolbar">
            <input
              aria-label="Cari bahan"
              placeholder="Cari bahan atau SKU…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <AreaFilter value={area} onChange={setArea} />
            <label className="inventoryFilter">
              <span className="srOnly">Kondisi stok</span>
              <SelectControl
                aria-label="Kondisi stok"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                <option value="all">Semua kondisi</option>
                <option value="low">Menipis</option>
                <option value="empty">Habis</option>
                <option value="expired">Kedaluwarsa</option>
                <option value="archived">Diarsipkan</option>
              </SelectControl>
            </label>
            {filtered && <button onClick={reset}>Reset filter</button>}
          </div>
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
              <button onClick={() => setSelectedIds([])}>
                Batalkan pilihan
              </button>
            </div>
          )}
          {!rows.length ? (
            <Empty
              title={
                filtered
                  ? 'Tidak ada bahan sesuai filter'
                  : 'Belum ada bahan baku'
              }
              illustration={filtered ? 'search' : 'inventory'}
            >
              {filtered
                ? 'Coba nama lain atau reset filter.'
                : 'Tambahkan bahan untuk mulai mencatat stok.'}
            </Empty>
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
                  <th>Bahan</th>
                  <th className="inventoryNumeric">Stok siap pakai</th>
                  <th>Kondisi</th>
                  <th className="inventoryAction">Tindakan</th>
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
        <InventoryHistory area={area} onAreaChange={setArea} />
      )}
      {modal === 'detail' && ingredient && (
        <Modal title={ingredient.name} onClose={() => setModal('')}>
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
        <Modal title="Catat stok masuk" onClose={() => setModal('')}>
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
        <Modal title="Koreksi stok" onClose={() => setModal('')}>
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
    <Modal title={ingredient ? 'Ubah bahan' : 'Tambah bahan'} onClose={onClose}>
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
}: {
  area: string;
  onAreaChange: (area: string) => void;
}) {
  const [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [type, setType] = useState('all'),
    [from, setFrom] = useState(daysAgo(30, today())),
    [to, setTo] = useState(today()),
    [page, setPage] = useState(1),
    [detail, setDetail] = useState<Row | null>(null);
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
  function reset() {
    setSearch('');
    setQuery('');
    setType('all');
    onAreaChange('');
    setPage(1);
  }
  return (
    <section className="inventoryHistory" aria-label="Riwayat bahan baku">
      <div className="inventoryToolbar">
        <input
          aria-label="Cari riwayat bahan"
          placeholder="Cari bahan, menu, atau pesanan…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <AreaFilter
          value={area}
          onChange={(value) => {
            onAreaChange(value);
            setPage(1);
          }}
        />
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
        {isFiltered && <button onClick={reset}>Reset filter</button>}
      </div>
      <div className="inventoryPeriod">
        <details>
          <summary>
            Periode:{' '}
            {from && to
              ? `${stockDate(from)} – ${stockDate(to)}`
              : 'Semua tanggal'}
          </summary>
          <div className="inventoryPeriodOptions">
            <button
              type="button"
              onClick={() => {
                setFrom(daysAgo(7, today()));
                setTo(today());
                setPage(1);
              }}
            >
              7 hari
            </button>
            <button
              type="button"
              onClick={() => {
                setFrom(daysAgo(30, today()));
                setTo(today());
                setPage(1);
              }}
            >
              30 hari
            </button>
            <button
              type="button"
              onClick={() => {
                setFrom('');
                setTo('');
                setPage(1);
              }}
            >
              Semua tanggal
            </button>
          </div>
          <div className="formGrid">
            <label className="field">
              <span>Dari tanggal</span>
              <input
                aria-label="Riwayat dari tanggal"
                type="date"
                value={from}
                max={to || today()}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label className="field">
              <span>Sampai tanggal</span>
              <input
                aria-label="Riwayat sampai tanggal"
                type="date"
                value={to}
                min={from}
                max={today()}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>
        </details>
        <span>Stok masuk, pemakaian, dan koreksi.</span>
      </div>
      <ErrorLine error={error} />
      {error && <button onClick={() => void reload()}>Coba lagi</button>}
      {!data && !error ? (
        <p role="status">Memuat riwayat…</p>
      ) : !rows.length ? (
        <>
          <Empty
            title={
              isFiltered
                ? 'Tidak ada riwayat sesuai filter'
                : 'Tidak ada aktivitas pada periode ini'
            }
            illustration="search"
          >
            {area
              ? `Tidak ada hasil untuk area ${area === 'bar' ? 'Bar' : area === 'kitchen' ? 'Dapur' : 'Belum diatur'} pada periode yang dipilih.`
              : 'Pilih periode lain atau reset filter.'}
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
      ) : (
        <InventoryTable
          label="Riwayat pergerakan stok"
          head={
            <tr>
              <th>Waktu</th>
              <th>Bahan</th>
              <th>Aktivitas</th>
              <th className="inventoryNumeric">Perubahan</th>
              <th className="inventoryNumeric">Saldo akhir</th>
              <th className="inventoryAction">Rincian</th>
            </tr>
          }
        >
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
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
              <td>
                <strong>{r.name}</strong>
              </td>
              <td>{types[r.type] ?? r.type}</td>
              <td className="inventoryNumeric">
                <span
                  className={Number(r.quantity) < 0 ? 'inventoryWarning' : ''}
                >
                  {Number(r.quantity) > 0 ? '+' : ''}
                  {number(r.quantity)} {r.base_unit}
                </span>
              </td>
              <td className="inventoryNumeric">
                {number(r.balance_after)} {r.base_unit}
              </td>
              <td className="inventoryAction">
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
        <Modal title={`Riwayat ${detail.name}`} onClose={() => setDetail(null)}>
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
    </section>
  );
}
