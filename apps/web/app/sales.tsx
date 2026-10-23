'use client';
import { useEffect, useRef, useState } from 'react';
import { api, date, Row, rupiah } from './lib';
import { badge, CurrencyField, Empty, Field, Modal, Table } from './components';
import { ErrorLine, Form, Heading, useApp, useData } from './page';
import { SummaryCard } from './summary-card';
import { Notice, StatusIcon, useFeedback } from './feedback';
import { DineInPicker } from './dine-in-picker';
import {
  calculateDiscount,
  DiscountControl,
  type DiscountType,
  validateDiscount,
} from './discount-control';
import { defaultTableCount } from '@pos/contracts';
import { restoreDiscountDraft } from './cashier-draft';

function CategoryIcon({ name = '' }: { name?: string }) {
  const label = name.toLowerCase();
  const path = !name
    ? 'M4 17h16M6 15a6 6 0 0 1 12 0M12 7V5m-2 0h4M3 20h18'
    : label.includes('non-coffee') || label.includes('cold')
      ? 'M7 8h10l-1 13H8L7 8Zm6 0 2-5h4M6 8h12M9 13h6'
      : label.includes('coffee')
        ? 'M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V9Zm12 1h2a3 3 0 0 1 0 6h-2M8 3v3m4-3v3'
        : label.includes('tea')
          ? 'M4 11h13v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-5Zm13 1h2a2 2 0 0 1 0 4h-2M8 7c5 0 7-2 7-5-4 0-7 1-7 5Z'
          : label.includes('snack')
            ? 'M6 10h12l-2 11H8L6 10Zm2 0V4h3v6m2 0V2h3v8M4 10h16'
            : 'M8 4v5a3 3 0 0 1-6 0V4m3 0v17m12 0V4c-4 3-4 9 0 9M11 6a7 7 0 0 1 0 12';
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export function Cashier() {
  const { confirm, notify } = useFeedback();
  const { data, error } = useData('/catalog?sellable=true', 15000);
  const {
    data: tableData,
    error: tableError,
    reload: reloadTables,
  } = useData('/table-orders', 10000);
  const { me, has, can, changed } = useApp();
  const storage = `pos-cart-${me.user.sub}-${me.user.outletId}`,
    pendingStorage = `pos-pending-${me.user.sub}-${me.user.outletId}`;
  const draftStorage = `pos-draft-${me.user.sub}-${me.user.outletId}`;
  const [cart, setCart] = useState<Row[]>([]),
    [ready, setReady] = useState(false),
    [category, setCategory] = useState(''),
    [search, setSearch] = useState(''),
    [optionProduct, setOptionProduct] = useState<Row | null>(null),
    [noteItem, setNoteItem] = useState<Row | null>(null),
    [checkout, setCheckout] = useState(false),
    [quote, setQuote] = useState<Row | null>(null),
    [discountType, setDiscountType] = useState<DiscountType>('fixed'),
    [fixedDiscount, setFixedDiscount] = useState(0),
    [percentInput, setPercentInput] = useState(''),
    [fixedDiscountError, setFixedDiscountError] = useState(''),
    [orderType, setOrderType] = useState('takeaway'),
    [tableNumber, setTableNumber] = useState(''),
    [guestCount, setGuestCount] = useState(1),
    [note, setNote] = useState(''),
    [message, setMessage] = useState(''),
    [receipt, setReceipt] = useState<Row | null>(null),
    [pending, setPending] = useState<Row | null>(null),
    [tablePayment, setTablePayment] = useState<Row | null>(null),
    [payError, setPayError] = useState(''),
    [busy, setBusy] = useState(false);
  const paying = useRef(false);
  const categoryList = useRef<HTMLDivElement>(null);
  const cartPanel = useRef<HTMLElement>(null);
  const [categoryEdges, setCategoryEdges] = useState({
    start: true,
    end: true,
  });
  useEffect(() => {
    const list = categoryList.current;
    if (!list) return;
    const update = () => {
      const edges = {
        start: list.scrollLeft <= 1,
        end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1,
      };
      setCategoryEdges((previous) =>
        previous.start === edges.start && previous.end === edges.end
          ? previous
          : edges,
      );
    };
    const observer = new ResizeObserver(() => {
      list.querySelector('[aria-pressed="true"]')?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
      update();
    });
    observer.observe(list);
    list.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', update);
    };
  }, [data?.categories.length]);
  useEffect(() => {
    try {
      const c = JSON.parse(sessionStorage.getItem(storage) ?? '[]');
      setCart(c);
      const draft = JSON.parse(sessionStorage.getItem(draftStorage) ?? 'null');
      if (draft) {
        const restoredDiscount = restoreDiscountDraft(draft);
        setDiscountType(restoredDiscount.discountType);
        setFixedDiscount(restoredDiscount.fixedDiscount);
        setPercentInput(restoredDiscount.percentInput);
        setOrderType(draft.orderType ?? 'takeaway');
        setTableNumber(draft.tableNumber ?? '');
        setGuestCount(draft.guestCount ?? 1);
        setNote(draft.note ?? '');
      }
      const p = JSON.parse(sessionStorage.getItem(pendingStorage) ?? 'null');
      if (p) {
        setPending(p);
        setCheckout(true);
      }
    } catch {}
    setReady(true);
  }, [storage, pendingStorage, draftStorage]);
  useEffect(() => {
    if (ready) sessionStorage.setItem(storage, JSON.stringify(cart));
  }, [cart, ready, storage]);
  useEffect(() => {
    if (ready)
      sessionStorage.setItem(
        draftStorage,
        JSON.stringify({
          discountType,
          fixedDiscount,
          percentInput,
          orderType,
          tableNumber,
          guestCount,
          note,
        }),
      );
  }, [
    discountType,
    fixedDiscount,
    percentInput,
    orderType,
    tableNumber,
    guestCount,
    note,
    ready,
    draftStorage,
  ]);
  const items = cart.map((c) => ({
    productId: c.product.id,
    quantity: c.quantity,
    optionIds: c.options.map((o: Row) => o.id),
    note: c.note ?? '',
  }));
  const subtotal = cart.reduce(
    (s, c) =>
      s +
      (Number(c.product.price) +
        c.options.reduce((n: number, o: Row) => n + Number(o.price), 0)) *
        c.quantity,
    0,
  );
  const discount = calculateDiscount(
    discountType,
    fixedDiscount,
    percentInput,
    subtotal,
  );
  const discountError = can('sales.void')
    ? validateDiscount(
        discountType,
        fixedDiscount,
        percentInput,
        subtotal,
        fixedDiscountError,
      )
    : '';

  function resetDiscount() {
    setDiscountType('fixed');
    setFixedDiscount(0);
    setPercentInput('');
    setFixedDiscountError('');
  }

  function handleDiscountTypeChange(nextType: DiscountType) {
    setDiscountType(nextType);
    if (nextType === 'fixed') {
      setPercentInput('');
    } else {
      setFixedDiscount(0);
      setFixedDiscountError('');
    }
  }
  const activeProducts: Row[] =
    data?.products.filter((product: Row) => product.active) ?? [];
  const visibleProducts = activeProducts.filter(
    (product) =>
      (!category || product.category_id === category) &&
      product.name.toLowerCase().includes(search.toLowerCase()),
  );
  function add(product: Row, options: Row[] = []) {
    const key = `${product.id}:${options
      .map((o) => o.id)
      .sort()
      .join(',')}`;
    setCart((c) => {
      const exists = c.find(
        (x) =>
          x.product.id === product.id &&
          !x.note &&
          x.options
            .map((o: Row) => o.id)
            .sort()
            .join(',') ===
            options
              .map((o) => o.id)
              .sort()
              .join(','),
      );
      return exists
        ? c.map((x) =>
            x.key === exists.key ? { ...x, quantity: x.quantity + 1 } : x,
          )
        : [
            ...c,
            {
              key: c.some((x) => x.key === key) ? crypto.randomUUID() : key,
              product,
              options,
              quantity: 1,
              note: '',
            },
          ];
    });
    setOptionProduct(null);
    setReceipt(null);
  }
  async function registerDevice() {
    const deviceStorage = `pos-device-${me.user.outletId}`;
    let deviceId = localStorage.getItem(deviceStorage);
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem(deviceStorage, deviceId);
    }
    await api('/devices', 'POST', {
      id: deviceId,
      name: 'Kasir web',
      platform: 'web',
    });
    return deviceId;
  }
  async function prepare() {
    if (!cart.length || busy || discountError) return;
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setMessage('Isi nomor meja untuk pesanan makan di sini.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      setQuote(
        await api('/sales/quote', 'POST', {
          items,
          discount,
          orderType,
          tableNumber,
          note,
        }),
      );
      setCheckout(true);
      setPayError('');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function addToTable() {
    if (!cart.length || busy || discountError) return;
    if (!tableNumber.trim()) {
      setMessage('Isi nomor meja untuk menyimpan tagihan.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const deviceId = await registerDevice();
      const order = await api('/table-orders', 'POST', {
        items,
        discount,
        orderType: 'dine_in',
        tableNumber,
        guestCount,
        note,
        deviceId,
      });
      setCart([]);
      resetDiscount();
      setNote('');
      notify(
        `Pesanan masuk ke tagihan Meja ${order.table_number}. Belum ada pembayaran yang dicatat.`,
      );
      changed();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function payTable(order: Row) {
    setTablePayment(order);
    setQuote({
      subtotal: Number(order.subtotal),
      discountTotal: Number(order.discount_total),
      serviceTotal: Number(order.service_total),
      taxTotal: Number(order.tax_total),
      grandTotal: Number(order.grand_total),
    });
    setPayError('');
    setCheckout(true);
  }
  async function pay(d: Row) {
    if (paying.current) return;
    paying.current = true;
    setBusy(true);
    setPayError('');
    try {
      if (!navigator.onLine)
        throw new Error(
          'Koneksi terputus. Hubungkan kembali untuk menyelesaikan pembayaran.',
        );
      if (tablePayment) {
        const deviceId = await registerDevice();
        const result = await api(
          `/table-orders/${tablePayment.id}/pay`,
          'POST',
          {
            deviceId,
            method: d.method,
            tendered: Number(d.tendered || quote!.grandTotal),
            confirmed: d.confirmed === 'on',
            reference: d.reference ?? '',
            expectedTotal: quote!.grandTotal,
          },
        );
        setReceipt(result);
        setTablePayment(null);
        setQuote(null);
        setCheckout(false);
        changed();
        return;
      }
      let current = pending;
      if (!current) {
        const deviceId = await registerDevice();
        current = {
          key: crypto.randomUUID(),
          body: {
            items,
            discount,
            orderType,
            tableNumber,
            note,
            deviceId,
            transactionId: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            method: d.method,
            tendered: Number(d.tendered || quote!.grandTotal),
            confirmed: d.confirmed === 'on',
            reference: d.reference ?? '',
            expectedTotal: quote!.grandTotal,
          },
        };
        sessionStorage.setItem(pendingStorage, JSON.stringify(current));
        setPending(current);
      }
      const result = await api('/sales', 'POST', current.body, current.key);
      setReceipt(result);
      setCart([]);
      resetDiscount();
      setTableNumber('');
      setNote('');
      setQuote(null);
      setCheckout(false);
      setPending(null);
      sessionStorage.removeItem(pendingStorage);
      changed();
    } catch (e) {
      setPayError((e as Error).message);
      if ([400, 403, 404, 409, 422].includes((e as Row).status)) {
        setPending(null);
        sessionStorage.removeItem(pendingStorage);
      }
    } finally {
      paying.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <h1 className="srOnly">Kasir: pesanan baru</h1>
      <ErrorLine error={error || message} />
      <ErrorLine error={tableError} />
      {receipt && (
        <div className="success" role="status">
          <StatusIcon tone="success" />
          <div>
            <strong>{receipt.orderNumber} · Pembayaran tercatat</strong>
            <p>Kembalian {rupiah(receipt.change)}</p>
          </div>
          {has('receipts') && (
            <a
              className="button primary"
              href={`/receipt/${receipt.id}`}
              target="_blank"
            >
              Buka & cetak struk ↗
            </a>
          )}
        </div>
      )}
      <div className="posLayout">
        <section className="catalogPane" aria-label="Katalog kasir">
          <div className="categoryToolbar">
            <span>Kategori menu</span>
            <div>
              <button
                type="button"
                aria-label="Kategori sebelumnya"
                disabled={categoryEdges.start}
                onClick={() => categoryList.current?.scrollBy({ left: -240 })}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Kategori berikutnya"
                disabled={categoryEdges.end}
                onClick={() => categoryList.current?.scrollBy({ left: 240 })}
              >
                ›
              </button>
            </div>
          </div>
          <div
            ref={categoryList}
            className="categoryTiles"
            aria-label="Kategori menu"
          >
            <button
              className={!category ? 'selected' : ''}
              aria-pressed={!category}
              onClick={(event) => {
                setCategory('');
                event.currentTarget.scrollIntoView({
                  block: 'nearest',
                  inline: 'nearest',
                });
              }}
            >
              <span className="categoryIcon">
                <CategoryIcon />
              </span>
              <span>Semua menu</span>
              <small>
                {data ? `${activeProducts.length} menu` : 'Memuat…'}
              </small>
            </button>
            {data?.categories.map((c: Row) => (
              <button
                key={c.id}
                className={category === c.id ? 'selected' : ''}
                aria-pressed={category === c.id}
                onClick={(event) => {
                  setCategory(c.id);
                  event.currentTarget.scrollIntoView({
                    block: 'nearest',
                    inline: 'nearest',
                  });
                }}
              >
                <span className="categoryIcon">
                  <CategoryIcon name={c.name} />
                </span>
                <span>{c.name}</span>
                <small>
                  {
                    activeProducts.filter(
                      (product) => product.category_id === c.id,
                    ).length
                  }{' '}
                  menu
                </small>
              </button>
            ))}
          </div>
          <div className="catalogSearch">
            <input
              aria-label="Cari produk kasir"
              placeholder="Cari menu yang ingin dipesan…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4 4" />
            </svg>
          </div>
          {!data && !error && (
            <p className="loadingState" role="status">
              Memuat menu yang siap dijual…
            </p>
          )}
          <div className="productGrid">
            {visibleProducts.map((p: Row) => (
              <button
                className="product"
                aria-label={`Tambah ${p.name}`}
                disabled={!!pending}
                key={p.id}
                onClick={() =>
                  p.options.length ? setOptionProduct(p) : add(p)
                }
              >
                {p.image_url && (
                  <img
                    className="productImage"
                    src={p.image_url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <strong>{p.name}</strong>
                <span className="productMeta">
                  <small>
                    {data?.categories.find((c: Row) => c.id === p.category_id)
                      ?.name ?? 'Menu'}
                  </small>
                  <span>{rupiah(p.price)}</span>
                </span>
              </button>
            ))}
          </div>
          {data && visibleProducts.length === 0 && (
            <Empty
              illustration={activeProducts.length ? 'search' : 'welcome'}
              action={
                activeProducts.length ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCategory('');
                    }}
                  >
                    Tampilkan semua menu
                  </button>
                ) : undefined
              }
              title={
                activeProducts.length
                  ? 'Menu tidak ditemukan'
                  : 'Belum ada menu siap dijual'
              }
            >
              {activeProducts.length
                ? 'Coba kata pencarian atau kategori lain.'
                : 'Periksa produk dan resep aktif di Menu & resep.'}
            </Empty>
          )}
        </section>
        <aside
          ref={cartPanel}
          id="cashier-cart"
          tabIndex={-1}
          className="cart"
          aria-label="Pesanan saat ini"
        >
          <div className="cartHeader">
            <span className="orderReceiptIcon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6m-6 4h3" />
              </svg>
            </span>
            <h2>Pesanan baru</h2>
            <span>{cart.reduce((n, c) => n + c.quantity, 0)} item</span>
          </div>
          <div className="orderTypes">
            {[
              ['takeaway', 'Bawa pulang'],
              ['dine_in', 'Makan di sini'],
            ].map(([v, t]) => (
              <button
                disabled={!!pending}
                aria-pressed={orderType === v}
                className={orderType === v ? 'selected' : ''}
                key={v}
                onClick={() => {
                  setOrderType(v!);
                  if (v === 'takeaway') setTableNumber('');
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {orderType === 'dine_in' && (
            <DineInPicker
              tableNumber={tableNumber}
              guestCount={guestCount}
              activeTables={tableData?.orders}
              tableError={tableError}
              tableCount={
                me.organization.settings.tableCount ?? defaultTableCount
              }
              onReloadTables={() => {
                void reloadTables();
              }}
              disabled={!!pending || busy}
              onTableChange={(table, existingGuests) => {
                setTableNumber(table);
                if (existingGuests !== undefined)
                  setGuestCount(Number(existingGuests));
                setMessage('');
              }}
              onGuestChange={setGuestCount}
            />
          )}
          <div className="cartLines">
            {!cart.length ? (
              <Empty title="Belum ada menu dipilih" illustration="orders">
                Pilih menu untuk mulai mencatat pesanan.
              </Empty>
            ) : (
              cart.map((c) => (
                <div
                  className={`cartLine${c.product.image_url ? '' : ' cartLineNoImage'}`}
                  key={c.key}
                >
                  {c.product.image_url && (
                    <img
                      className="cartThumbnail"
                      src={c.product.image_url}
                      alt=""
                    />
                  )}
                  <div className="cartLineInfo">
                    <div className="cartLineTitle">
                      <strong>{c.product.name}</strong>
                      <strong>
                        {rupiah(
                          (Number(c.product.price) +
                            c.options.reduce(
                              (sum: number, o: Row) => sum + Number(o.price),
                              0,
                            )) *
                            c.quantity,
                        )}
                      </strong>
                    </div>
                    {c.quantity > 1 && (
                      <small>
                        {rupiah(
                          Number(c.product.price) +
                            c.options.reduce(
                              (s: number, o: Row) => s + Number(o.price),
                              0,
                            ),
                        )}{' '}
                        / porsi
                      </small>
                    )}
                    {c.options.length > 0 && (
                      <small>
                        {c.options.map((o: Row) => o.name).join(', ')}
                      </small>
                    )}
                    {c.note && <small className="cartItemNote">{c.note}</small>}
                    <div className="cartLineActions">
                      <div className="quantity">
                        <button
                          aria-label={`Kurangi ${c.product.name}`}
                          disabled={!!pending}
                          onClick={() =>
                            setCart(
                              cart.flatMap((x) =>
                                x.key === c.key
                                  ? x.quantity > 1
                                    ? [{ ...x, quantity: x.quantity - 1 }]
                                    : []
                                  : [x],
                              ),
                            )
                          }
                        >
                          −
                        </button>
                        <span>{c.quantity}</span>
                        <button
                          aria-label={`Tambah ${c.product.name}`}
                          disabled={!!pending}
                          onClick={() =>
                            setCart(
                              cart.map((x) =>
                                x.key === c.key
                                  ? { ...x, quantity: x.quantity + 1 }
                                  : x,
                              ),
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="itemNoteButton"
                        aria-label={`Catatan ${c.product.name}`}
                        disabled={!!pending || busy}
                        onClick={() => setNoteItem(c)}
                      >
                        {c.note ? 'Edit catatan' : 'Catatan'}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          {cart.length > 0 && (
            <div className="cartCheckout">
              <details className="orderExtras">
                <summary>
                  Catatan{can('sales.void') ? ' & diskon' : ''}
                  {note || discount ? ' · terisi' : ''}
                </summary>
                <label className="field">
                  <span>Catatan seluruh pesanan</span>
                  <input
                    value={note}
                    disabled={!!pending}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: pisahkan kemasan"
                    maxLength={500}
                  />
                </label>
                {can('sales.void') && (
                  <DiscountControl
                    subtotal={subtotal}
                    discountType={discountType}
                    fixedDiscount={fixedDiscount}
                    percentInput={percentInput}
                    disabled={!!pending}
                    onDiscountTypeChange={handleDiscountTypeChange}
                    onFixedDiscountChange={setFixedDiscount}
                    onPercentInputChange={setPercentInput}
                    onFixedErrorChange={setFixedDiscountError}
                    percentError={
                      discountType === 'percent' ? discountError : ''
                    }
                  />
                )}
              </details>
              <div className="totalLine">
                <span className="subtotalCaption">
                  <span>Subtotal</span>
                  <small>Sebelum pajak & layanan</small>
                </span>
                <strong>{rupiah(subtotal)}</strong>
              </div>
              <button
                className="primary full"
                disabled={busy || !cart.length || !!discountError}
                onClick={() =>
                  pending
                    ? setCheckout(true)
                    : orderType === 'dine_in'
                      ? void addToTable()
                      : void prepare()
                }
              >
                {pending
                  ? 'Lanjutkan pembayaran tertunda'
                  : busy
                    ? 'Menghitung…'
                    : orderType === 'dine_in'
                      ? 'Simpan ke tagihan meja'
                      : 'Periksa & bayar'}
              </button>
            </div>
          )}
          {!cart.length && (
            <div className="cartCheckout">
              <div className="totalLine">
                <span className="subtotalCaption">
                  <span>Subtotal</span>
                  <small>Sebelum pajak & layanan</small>
                </span>
                <strong>{rupiah(0)}</strong>
              </div>
              <button className="primary full" disabled>
                Pilih menu terlebih dahulu
              </button>
            </div>
          )}
        </aside>
        {cart.length > 0 && (
          <div className="mobileCartBar">
            <span>
              <strong>{rupiah(subtotal)}</strong>
              <small>
                {cart.reduce((n, c) => n + c.quantity, 0)} item · sebelum pajak
                & layanan
              </small>
            </span>
            <button
              type="button"
              className="primary"
              onClick={() => {
                cartPanel.current?.scrollIntoView({ block: 'start' });
                cartPanel.current?.focus({ preventScroll: true });
              }}
            >
              Lihat pesanan
            </button>
          </div>
        )}
        <details className="tableTabs">
          <summary>
            Tagihan meja aktif{' '}
            <span>
              {tableData ? `${tableData.orders.length} meja` : 'Memuat…'}
            </span>
          </summary>
          {!tableData?.orders.length ? (
            <p className="muted">Belum ada pesanan yang menunggu pembayaran.</p>
          ) : (
            tableData.orders.map((order: Row) => (
              <div className="tableTab" key={order.id}>
                <div>
                  <strong>Meja {order.table_number}</strong>
                  <small>
                    {order.guest_count} tamu · {order.item_count} item · belum
                    dibayar
                  </small>
                  <small>{rupiah(order.grand_total)}</small>
                </div>
                <div className="rowActions">
                  <button
                    disabled={busy || !!pending}
                    onClick={() => {
                      setOrderType('dine_in');
                      setTableNumber(order.table_number);
                      setGuestCount(Number(order.guest_count));
                      notify(
                        `Menambah pesanan untuk Meja ${order.table_number}.`,
                        'info',
                      );
                    }}
                  >
                    Tambah pesanan
                  </button>
                  <button
                    className="primary"
                    disabled={busy || !!pending}
                    onClick={() => payTable(order)}
                  >
                    Bayar
                  </button>
                  <button
                    disabled={busy || !!pending}
                    onClick={() =>
                      confirm({
                        title: `Batalkan tagihan Meja ${order.table_number}?`,
                        description:
                          'Seluruh pesanan dalam tagihan ini akan dibatalkan. Pastikan pelanggan memang membatalkan pesanan.',
                        actionLabel: 'Batalkan tagihan',
                        successMessage: 'Tagihan meja dibatalkan.',
                        action: async () => {
                          try {
                            setBusy(true);
                            await api(
                              `/table-orders/${order.id}/cancel`,
                              'POST',
                              {},
                            );
                            changed();
                          } finally {
                            setBusy(false);
                          }
                        },
                      })
                    }
                  >
                    Batalkan
                  </button>
                </div>
              </div>
            ))
          )}
        </details>
      </div>
      {optionProduct && (
        <Modal
          title={optionProduct.name}
          onClose={() => setOptionProduct(null)}
        >
          <Form
            label="Tambah ke pesanan"
            submit={async (d) => {
              add(
                optionProduct,
                optionProduct.options.filter((o: Row) => d[o.id] === 'on'),
              );
            }}
          >
            {optionProduct.options.map((o: Row) => (
              <label className="checkRow" key={o.id}>
                <input name={o.id} type="checkbox" />
                <span>{o.name}</span>
                <strong>+ {rupiah(o.price)}</strong>
              </label>
            ))}
          </Form>
        </Modal>
      )}
      {noteItem && (
        <Modal
          title={`Catatan · ${noteItem.product.name}`}
          onClose={() => setNoteItem(null)}
        >
          <p className="muted">
            Berlaku untuk {noteItem.quantity} porsi pada baris menu ini.
          </p>
          <Form
            label="Simpan catatan"
            successMessage={null}
            submit={async (d) => {
              setCart((current) =>
                current.map((item) =>
                  item.key === noteItem.key
                    ? { ...item, note: String(d.note ?? '').trim() }
                    : item,
                ),
              );
            }}
            onDone={() => setNoteItem(null)}
          >
            <Field
              label="Catatan menu"
              name="note"
              type="textarea"
              value={noteItem.note ?? ''}
              maxLength={300}
              required={false}
            />
          </Form>
        </Modal>
      )}
      {checkout && (
        <Modal
          title={
            pending
              ? 'Pembayaran belum terkonfirmasi'
              : tablePayment
                ? `Bayar Meja ${tablePayment.table_number}`
                : 'Terima pembayaran'
          }
          onClose={() => {
            if (!busy) {
              setCheckout(false);
              setTablePayment(null);
            }
          }}
        >
          {payError && (
            <Notice>
              {pending || tablePayment
                ? `Hasil pembayaran perlu diperiksa. ${payError} Periksa daftar pesanan sebelum menerima pembayaran lagi.`
                : payError}
            </Notice>
          )}
          {pending ? (
            <>
              <p>
                Permintaan disimpan. Coba ulang untuk memastikan hasilnya;
                sistem memakai nomor transaksi yang sama.
              </p>
              <p>
                Total {rupiah(pending.body.expectedTotal)} ·{' '}
                {pending.body.method === 'cash' ? 'Tunai' : 'QRIS'}
              </p>
              <button
                className="primary full"
                disabled={busy}
                onClick={() => void pay({})}
              >
                {busy
                  ? 'Memastikan pembayaran…'
                  : 'Periksa / kirim ulang pembayaran'}
              </button>
            </>
          ) : (
            quote && (
              <>
                <div className="receiptTotals">
                  <div>
                    <span>Subtotal</span>
                    <span>{rupiah(quote.subtotal)}</span>
                  </div>
                  <div>
                    <span>Diskon</span>
                    <span>− {rupiah(quote.discountTotal)}</span>
                  </div>
                  <div>
                    <span>Layanan</span>
                    <span>{rupiah(quote.serviceTotal)}</span>
                  </div>
                  <div>
                    <span>Pajak</span>
                    <span>{rupiah(quote.taxTotal)}</span>
                  </div>
                  <div className="grandTotal">
                    <span>Total pembayaran</span>
                    <strong>{rupiah(quote.grandTotal)}</strong>
                  </div>
                </div>
                <PaymentForm
                  total={quote.grandTotal}
                  qrisUrl={me.organization.settings.qrisImageUrl}
                  hasCash={has('payments.cash')}
                  hasQris={
                    has('payments.qris_static') &&
                    Boolean(me.organization.settings.qrisImageUrl)
                  }
                  pay={pay}
                  busy={busy}
                />
              </>
            )
          )}
        </Modal>
      )}
    </>
  );
}
function PaymentForm({
  total,
  qrisUrl,
  hasCash,
  hasQris,
  pay,
  busy,
}: {
  total: number;
  qrisUrl: string;
  hasCash: boolean;
  hasQris: boolean;
  pay: (d: Row) => Promise<void>;
  busy: boolean;
}) {
  const [method, setMethod] = useState(hasCash ? 'cash' : 'qris_static'),
    [tendered, setTendered] = useState(total),
    [failedQrisUrl, setFailedQrisUrl] = useState('');
  const qrisImageFailed = method === 'qris_static' && failedQrisUrl === qrisUrl;
  if (!hasCash && !hasQris)
    return (
      <Notice>
        Tidak ada metode pembayaran yang siap digunakan. Minta owner memeriksa
        fitur pembayaran dan konfigurasi QRIS di Pengaturan.
      </Notice>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void pay(Object.fromEntries(new FormData(e.currentTarget)));
      }}
    >
      <Field
        label="Metode pembayaran"
        name="method"
        value={method}
        onChange={setMethod}
        options={[
          ...(hasCash ? [{ value: 'cash', label: 'Tunai' }] : []),
          ...(hasQris
            ? [
                {
                  value: 'qris_static',
                  label: 'QRIS statis · verifikasi manual',
                },
              ]
            : []),
        ]}
      />
      {method === 'cash' ? (
        <>
          <CurrencyField
            label="Uang diterima (Rp)"
            name="tendered"
            min={total}
            value={tendered}
            onChange={(v) => setTendered(Number(v))}
          />
          <p className="totalLine">
            <span>Kembalian</span>
            <strong>{rupiah(Math.max(0, tendered - total))}</strong>
          </p>
        </>
      ) : (
        <>
          <div className="qrisPaymentPanel">
            {qrisImageFailed ? (
              <Notice>
                Gambar QRIS tidak dapat dimuat. Pilih pembayaran tunai atau
                minta owner memperbaiki tautan QRIS di Pengaturan.
              </Notice>
            ) : (
              <img
                className="qris"
                src={qrisUrl}
                alt="Kode QRIS merchant Halmit"
                referrerPolicy="no-referrer"
                onError={() => setFailedQrisUrl(qrisUrl)}
              />
            )}
            <div className="qrisAmount">
              <span>Nominal yang dimasukkan pelanggan</span>
              <strong>{rupiah(total)}</strong>
              <small>
                QRIS statis tidak mengisi nominal otomatis. Cocokkan total
                sebelum pelanggan mengirim pembayaran.
              </small>
            </div>
          </div>
          <Field
            label="Referensi dari aplikasi merchant (opsional)"
            name="reference"
            required={false}
            autoComplete="off"
          />
          <label className="checkRow">
            <input type="checkbox" name="confirmed" required />
            <span>
              Dana dengan nominal yang sesuai sudah masuk di aplikasi merchant.
            </span>
          </label>
        </>
      )}
      <button
        className="primary full"
        disabled={busy || (!hasCash && !hasQris) || qrisImageFailed}
      >
        {busy
          ? 'Mencatat pembayaran…'
          : method === 'qris_static'
            ? 'Dana masuk, catat pembayaran'
            : 'Konfirmasi pembayaran tunai'}
      </button>
    </form>
  );
}
export function Orders() {
  const { data, error } = useData('/sales', 10000);
  const { can, has, changed } = useApp();
  const [selected, setSelected] = useState<Row | null>(null),
    [detail, setDetail] = useState<Row | null>(null),
    [detailData, setDetailData] = useState<Row | null>(null),
    [detailError, setDetailError] = useState(''),
    [message, setMessage] = useState(''),
    [filter, setFilter] = useState('all');
  async function openDetail(order: Row) {
    setDetail(order);
    setDetailData(null);
    setDetailError('');
    try {
      setDetailData(await api(`/sales/${order.id}`));
    } catch (e) {
      setDetailError((e as Error).message);
    }
  }
  return (
    <>
      <Heading
        title="Pesanan"
        description="Lihat detail pesanan, status pembayaran, dan bahan yang digunakan."
      />
      <ErrorLine error={error || message} />
      <div className="tabs">
        {[
          ['all', 'Semua'],
          ['queued', 'Menunggu'],
          ['preparing', 'Disiapkan'],
          ['ready', 'Siap diambil'],
        ].map(([v, t]) => (
          <button
            className={filter === v ? 'selected' : ''}
            key={v}
            onClick={() => setFilter(v!)}
          >
            {t}
          </button>
        ))}
      </div>
      <Table
        loading={!data && !error}
        illustration={filter === 'all' ? 'orders' : 'search'}
        rows={
          data?.orders.filter(
            (o: Row) =>
              filter === 'all' ||
              (o.status === 'paid' && o.fulfillment === filter),
          ) ?? []
        }
        empty={
          filter === 'all'
            ? 'Belum ada pesanan'
            : 'Tidak ada pesanan dengan status ini'
        }
        emptyDescription={
          filter === 'all'
            ? 'Pesanan muncul setelah transaksi di kasir.'
            : 'Pilih Semua untuk melihat pesanan lainnya.'
        }
        columns={[
          {
            label: 'Pesanan',
            render: (o) => (
              <>
                <strong>{o.order_number}</strong>
                <small className="cellSub">
                  {date(o.created_at)} ·{' '}
                  {o.order_type === 'dine_in'
                    ? `Di sini · Meja ${o.table_number}`
                    : 'Bawa pulang'}
                </small>
                {o.note && <small className="cellSub">{o.note}</small>}
              </>
            ),
          },
          { label: 'Kasir', render: (o) => o.display_name },
          {
            label: 'Pembayaran',
            render: (o) => (
              <>
                {badge(o.status)} {badge(o.method)}
              </>
            ),
          },
          { label: 'Total', render: (o) => rupiah(o.grand_total) },
          { label: 'Produksi', render: (o) => badge(o.fulfillment) },
          {
            label: 'Tindakan',
            render: (o) => (
              <div className="rowActions">
                <button onClick={() => void openDetail(o)}>Detail</button>
                {has('receipts') && (
                  <a
                    className="button"
                    target="_blank"
                    href={`/receipt/${o.id}`}
                  >
                    Struk
                  </a>
                )}
                {o.status === 'paid' && o.fulfillment !== 'served' && (
                  <button
                    onClick={async () => {
                      try {
                        await api(`/sales/${o.id}/fulfillment`, 'POST', {
                          status: (
                            {
                              queued: 'preparing',
                              preparing: 'ready',
                              ready: 'served',
                            } as Row
                          )[o.fulfillment],
                        });
                        changed();
                      } catch (e) {
                        setMessage((e as Error).message);
                      }
                    }}
                  >
                    {
                      (
                        {
                          queued: 'Siapkan',
                          preparing: 'Tandai siap',
                          ready: 'Selesai',
                        } as Row
                      )[o.fulfillment]
                    }
                  </button>
                )}
                {o.status === 'paid' &&
                  (can('sales.void') || can('sales.refund')) && (
                    <button onClick={() => setSelected(o)}>
                      Batalkan / kembalikan uang
                    </button>
                  )}
              </div>
            ),
          },
        ]}
      />
      {detail && (
        <Modal
          title={`Detail ${detail.order_number}`}
          onClose={() => {
            setDetail(null);
            setDetailData(null);
          }}
        >
          <ErrorLine error={detailError} />
          {!detailData && !detailError ? (
            <p className="muted">Memuat detail pesanan…</p>
          ) : (
            detailData && (
              <div className="orderDetail">
                <p className="muted">
                  {detailData.order.order_type === 'dine_in'
                    ? `Makan di sini · Meja ${detailData.order.table_number} · ${detailData.order.guest_count} tamu`
                    : 'Bawa pulang'}
                  {detailData.order.note && ` · ${detailData.order.note}`}
                </p>
                <h3>Menu yang dipesan</h3>
                <div className="detailList">
                  {detailData.items.map((item: Row) => (
                    <div key={item.id}>
                      <div>
                        <strong>
                          {Number(item.quantity)} × {item.product_name_snapshot}
                        </strong>
                        {!!item.modifiers?.length && (
                          <small>
                            {item.modifiers.map((m: Row) => m.name).join(', ')}
                          </small>
                        )}
                        {item.note && <small>Catatan: {item.note}</small>}
                      </div>
                      <strong>{rupiah(item.line_total)}</strong>
                    </div>
                  ))}
                </div>
                {detailData.materialStatus === 'hidden' ? (
                  <p className="muted">
                    Anda tidak memiliki izin untuk melihat penggunaan bahan.
                  </p>
                ) : (
                  <>
                    <h3>
                      {detailData.materialStatus === 'planned'
                        ? 'Rencana penggunaan bahan'
                        : 'Bahan yang tercatat dipakai'}
                    </h3>
                    {detailData.materialStatus === 'planned' && (
                      <p className="footnote">
                        Tagihan belum dibayar. Stok belum berkurang dan akan
                        diperiksa lagi saat pembayaran.
                      </p>
                    )}
                    <div className="detailList">
                      {detailData.materials.length ? (
                        detailData.materials.map((material: Row) => (
                          <div key={material.ingredient_id}>
                            <strong>{material.name}</strong>
                            <span>
                              {new Intl.NumberFormat('id-ID', {
                                maximumFractionDigits: 4,
                              }).format(Number(material.quantity))}{' '}
                              {material.base_unit}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="muted">
                          Belum ada bahan tercatat untuk pesanan ini.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            )
          )}
        </Modal>
      )}
      {selected && (
        <Modal
          title={`Koreksi ${selected.order_number}`}
          onClose={() => setSelected(null)}
        >
          <p className="muted">
            Tindakan ini hanya mencatat koreksi transaksi. Kasir harus
            mengembalikan uang kepada pelanggan secara terpisah, termasuk QRIS.
          </p>
          <Form
            label="Catat koreksi transaksi"
            onDone={() => {
              setSelected(null);
              changed();
            }}
            submit={(d) =>
              api(`/sales/${selected.id}/reverse`, 'POST', {
                ...d,
                restock: d.restock === 'true',
              })
            }
          >
            <Field
              label="Tindakan"
              name="type"
              options={[
                ...(can('sales.void') && selected.fulfillment === 'queued'
                  ? [
                      {
                        value: 'void',
                        label: 'Batalkan transaksi yang belum diproses',
                      },
                    ]
                  : []),
                ...(can('sales.refund')
                  ? [
                      {
                        value: 'refund',
                        label: 'Catat pengembalian uang penuh',
                      },
                    ]
                  : []),
              ]}
            />
            <Field
              label="Pemulihan stok"
              name="restock"
              value="false"
              options={[
                { value: 'false', label: 'Tidak · bahan sudah digunakan' },
                {
                  value: 'true',
                  label: 'Ya · seluruh bahan dapat digunakan kembali',
                },
              ]}
            />
            <Field label="Alasan koreksi" name="reason" type="textarea" />
          </Form>
        </Modal>
      )}
    </>
  );
}
export function Shifts() {
  const { data, error } = useData('/shifts', 10000);
  const { me, has, changed } = useApp();
  const [modal, setModal] = useState('');
  const active = data?.shifts.find(
    (s: Row) => s.user_id === me.user.sub && !s.closed_at,
  );
  const done = () => {
    setModal('');
    changed();
  };
  return (
    <>
      <Heading
        title="Shift & kas"
        description="Buka shift sebelum berjualan. Saat selesai, hitung uang di laci dan tutup shift."
      >
        {active ? (
          <>
            <button onClick={() => setModal('cash')}>Kas masuk / keluar</button>
            <button className="primary" onClick={() => setModal('close')}>
              Tutup shift
            </button>
          </>
        ) : (
          has('shifts') && (
            <button className="primary" onClick={() => setModal('open')}>
              Buka shift
            </button>
          )
        )}
      </Heading>
      <ErrorLine error={error} />
      {active && (
        <div className="metrics">
          <SummaryCard
            title="Kas awal Anda"
            icon="cash"
            value={rupiah(active.opening_cash)}
          />
          <SummaryCard
            title="Penjualan tunai"
            icon="revenue"
            value={rupiah(active.cash_sales)}
          />
          <SummaryCard
            title="Kas seharusnya"
            icon="cash"
            value={rupiah(
              Number(active.opening_cash) +
                Number(active.cash_sales) +
                Number(active.cash_movements),
            )}
            detail="Kas awal + penjualan tunai + kas masuk/keluar"
          />
        </div>
      )}
      <Table
        rows={data?.shifts ?? []}
        loading={!data && !error}
        empty="Belum ada shift"
        emptyDescription="Buka shift dan masukkan kas awal untuk mulai berjualan."
        columns={[
          { label: 'Petugas', render: (s) => s.display_name },
          { label: 'Dibuka', render: (s) => date(s.opened_at) },
          {
            label: 'Ditutup',
            render: (s) =>
              s.closed_at ? (
                date(s.closed_at)
              ) : (
                <span className="badge paid">Aktif</span>
              ),
          },
          { label: 'Kas awal', render: (s) => rupiah(s.opening_cash) },
          {
            label: 'Kas aktual',
            render: (s) =>
              s.closed_at ? rupiah(s.closing_cash) : 'Belum ditutup',
          },
          {
            label: 'Selisih',
            render: (s) =>
              s.closed_at
                ? rupiah(Number(s.closing_cash) - Number(s.expected_cash))
                : 'Belum ditutup',
          },
          { label: 'Catatan', render: (s) => s.note || 'Tidak ada catatan' },
        ]}
      />
      {modal && (
        <Modal
          title={
            modal === 'open'
              ? 'Buka shift'
              : modal === 'cash'
                ? 'Catat kas masuk atau keluar'
                : 'Tutup shift'
          }
          onClose={() => setModal('')}
        >
          <Form
            onDone={done}
            label={
              modal === 'close'
                ? 'Tutup shift'
                : modal === 'open'
                  ? 'Buka shift'
                  : 'Simpan pergerakan kas'
            }
            submit={(d) =>
              api(
                modal === 'open'
                  ? '/shifts'
                  : `/shifts/${active.id}/${modal === 'close' ? 'close' : 'cash'}`,
                'POST',
                Object.fromEntries(
                  Object.entries(d).map(([k, v]) => [
                    k,
                    ['openingCash', 'closingCash', 'amount'].includes(k)
                      ? Number(v) *
                        (k === 'amount' && d.direction === 'out' ? -1 : 1)
                      : v,
                  ]),
                ),
              )
            }
          >
            {modal === 'open' ? (
              <CurrencyField
                label="Kas awal laci (Rp)"
                name="openingCash"
                min={0}
              />
            ) : modal === 'cash' ? (
              <>
                <Field
                  label="Jenis pergerakan kas"
                  name="direction"
                  value="in"
                  options={[
                    { value: 'in', label: 'Kas masuk' },
                    { value: 'out', label: 'Kas keluar' },
                  ]}
                />
                <CurrencyField label="Nominal (Rp)" name="amount" min={1} />
                <Field label="Alasan" name="reason" />
              </>
            ) : (
              <>
                <p className="muted">
                  Hitung uang di laci. Saldo seharusnya{' '}
                  {rupiah(
                    Number(active.opening_cash) +
                      Number(active.cash_sales) +
                      Number(active.cash_movements),
                  )}
                  .
                </p>
                <CurrencyField
                  label="Kas aktual di laci (Rp)"
                  name="closingCash"
                  min={0}
                />
                <Field
                  label="Catatan penutupan"
                  name="note"
                  type="textarea"
                  required={false}
                />
              </>
            )}
          </Form>
        </Modal>
      )}
    </>
  );
}
