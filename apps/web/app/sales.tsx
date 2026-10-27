'use client';
import { useEffect, useRef, useState } from 'react';
import {
  canAdvanceFulfillment,
  nextFulfillmentStatus,
  type FulfillmentStatus,
} from '@pos/contracts';
import { api, date, Row, rupiah } from './lib';
import { badge, CurrencyField, Empty, Field, Modal, Table } from './components';
import { ErrorLine, Form, Heading, useApp, useData } from './page';
import { SummaryCard } from './summary-card';
import { Notice, StatusIcon, useFeedback } from './feedback';
import { DineInPicker } from './dine-in-picker';
import {
  calculateDiscount,
  DiscountControl,
  type DiscountPreset,
  type DiscountType,
  evaluateCartDiscountPreset,
  selectAutomaticCartDiscount,
  validateDiscount,
} from './discount-control';
import { defaultTableCount } from '@pos/contracts';
import { restoreDiscountDraft } from './cashier-draft';
import { PaymentForm } from './payment-form';
import { paymentLabels, paymentSourceLabel } from './payment-options';
import { buildPrintUrl, type PrintTarget } from './print-flow';
import {
  offlineQueueKey,
  queueOpenOrder,
  readOfflineOrders,
  removeOfflineOrder,
  retryOfflineOrder,
} from './offline-queue';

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
  const {
    me,
    has,
    can,
    changed,
    online,
    offlineQueue,
    refreshOfflineQueue,
    syncOfflineQueue,
  } = useApp();
  const isWaiter = me.user.role === 'waiter';
  const storage = `pos-cart-${me.user.sub}-${me.user.outletId}`,
    pendingStorage = `pos-pending-${me.user.sub}-${me.user.outletId}`;
  const draftStorage = `pos-draft-${me.user.sub}-${me.user.outletId}`;
  const offlineKey = offlineQueueKey(me.user.sub, me.user.outletId);
  const queuedOrders = readOfflineOrders(offlineKey);
  const [cart, setCart] = useState<Row[]>([]),
    [ready, setReady] = useState(false),
    [category, setCategory] = useState(''),
    [search, setSearch] = useState(''),
    [optionProduct, setOptionProduct] = useState<Row | null>(null),
    [noteItem, setNoteItem] = useState<Row | null>(null),
    [orderDetailsOpen, setOrderDetailsOpen] = useState(false),
    [discountOpen, setDiscountOpen] = useState(false),
    [checkout, setCheckout] = useState(false),
    [quote, setQuote] = useState<Row | null>(null),
    [discountType, setDiscountType] = useState<DiscountType>('fixed'),
    [fixedDiscount, setFixedDiscount] = useState(0),
    [percentInput, setPercentInput] = useState(''),
    [discountPresetId, setDiscountPresetId] = useState(''),
    [manualDiscountOverride, setManualDiscountOverride] = useState(false),
    [fixedDiscountError, setFixedDiscountError] = useState(''),
    [orderType, setOrderType] = useState(
      me.user.role === 'waiter' ? 'dine_in' : 'takeaway',
    ),
    [tableNumber, setTableNumber] = useState(''),
    [guestCount, setGuestCount] = useState(1),
    [customerName, setCustomerName] = useState(''),
    [note, setNote] = useState(''),
    [message, setMessage] = useState(''),
    [receipt, setReceipt] = useState<Row | null>(null),
    [pending, setPending] = useState<Row | null>(null),
    [tablePayment, setTablePayment] = useState<Row | null>(null),
    [payError, setPayError] = useState(''),
    [autoPrintNotice, setAutoPrintNotice] = useState(''),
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
        setCustomerName(draft.customerName ?? '');
        setDiscountPresetId(draft.discountPresetId ?? '');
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
          customerName,
          discountPresetId,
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
    customerName,
    discountPresetId,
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
  const cartDiscountLines = cart.map((c) => ({
    categoryId: (c.product.category_id as string | null) ?? null,
    lineTotal:
      (Number(c.product.price) +
        c.options.reduce((n: number, o: Row) => n + Number(o.price), 0)) *
      c.quantity,
  }));
  const subtotal = cartDiscountLines.reduce((s, c) => s + c.lineTotal, 0);
  const discountPresets: DiscountPreset[] =
    me.organization.settings.discountPresets ?? [];
  const printSettings = me.organization.settings ?? {};
  const autoPresetMatch =
    !manualDiscountOverride && can('sales.discount') && cart.length > 0
      ? selectAutomaticCartDiscount(discountPresets, cartDiscountLines)
      : null;
  const activePresetId = autoPresetMatch
    ? autoPresetMatch.preset.id
    : discountPresetId;
  const selectedDiscountPreset = discountPresets.find(
    (preset) => preset.id === activePresetId,
  );
  const selectedPresetEval = selectedDiscountPreset
    ? evaluateCartDiscountPreset(selectedDiscountPreset, cartDiscountLines)
    : null;
  const discount = !can('sales.discount')
    ? 0
    : selectedPresetEval
      ? selectedPresetEval.discountTotal
      : calculateDiscount(discountType, fixedDiscount, percentInput, subtotal);
  const discountError =
    can('sales.discount') && !selectedDiscountPreset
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
    setDiscountPresetId('');
    setManualDiscountOverride(false);
  }

  function clearDiscount() {
    setDiscountType('fixed');
    setFixedDiscount(0);
    setPercentInput('');
    setFixedDiscountError('');
    setDiscountPresetId('');
    setManualDiscountOverride(true);
  }

  function handleDiscountTypeChange(nextType: DiscountType) {
    setManualDiscountOverride(true);
    setDiscountPresetId('');
    setDiscountType(nextType);
    if (nextType === 'fixed') {
      setPercentInput('');
    } else {
      setFixedDiscount(0);
      setFixedDiscountError('');
    }
  }
  const discountSnapshot = {
    ...(selectedDiscountPreset && discount > 0
      ? { discountPresetId: selectedDiscountPreset.id }
      : {}),
    discountLabel:
      selectedDiscountPreset && discount > 0
        ? selectedDiscountPreset.label
        : '',
    discountType:
      discount > 0 ? (selectedDiscountPreset?.type ?? discountType) : '',
    discountValue:
      discount > 0
        ? selectedDiscountPreset
          ? Number(selectedDiscountPreset.value)
          : discountType === 'percent'
            ? Number(percentInput || 0)
            : fixedDiscount
        : 0,
  };

  function selectDiscountPreset(id: string) {
    const preset = discountPresets.find((item) => item.id === id);
    if (!preset) return;
    setManualDiscountOverride(true);
    setDiscountPresetId(id);
    setDiscountType(preset.type);
    if (preset.type === 'percent') {
      setPercentInput(String(preset.value));
      setFixedDiscount(0);
      setFixedDiscountError('');
    } else {
      setFixedDiscount(Number(preset.value));
      setPercentInput('');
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
    const deviceId = localDeviceId();
    await api('/devices', 'POST', {
      id: deviceId,
      name: 'Kasir web',
      platform: 'web',
    });
    return deviceId;
  }
  function localDeviceId() {
    const deviceStorage = `pos-device-${me.user.outletId}`;
    let deviceId = localStorage.getItem(deviceStorage);
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem(deviceStorage, deviceId);
    }
    return deviceId;
  }
  function clearOpenOrderDraft() {
    setCart([]);
    resetDiscount();
    setCustomerName('');
    setNote('');
  }
  function retryQueuedOrder(id: string) {
    retryOfflineOrder(offlineKey, id);
    refreshOfflineQueue();
    void syncOfflineQueue();
  }
  function discardQueuedOrder(id: string) {
    confirm({
      title: 'Hapus pesanan lokal?',
      description:
        'Pesanan ini belum terkirim ke server dan tidak dapat dipulihkan setelah dihapus.',
      actionLabel: 'Hapus pesanan',
      successMessage: 'Pesanan lokal dihapus.',
      action: async () => {
        removeOfflineOrder(offlineKey, id);
        refreshOfflineQueue();
      },
    });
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
          ...discountSnapshot,
          orderType,
          tableNumber,
          customerName,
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
  async function saveOpenOrder() {
    if (!cart.length || busy || discountError) return;
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setMessage('Isi nomor meja untuk menyimpan tagihan.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const orderBody = {
        items,
        discount,
        ...discountSnapshot,
        orderType,
        tableNumber,
        guestCount,
        customerName,
        note,
        deviceId: localDeviceId(),
      };
      if (!navigator.onLine) {
        queueOpenOrder(offlineKey, orderBody);
        refreshOfflineQueue();
        clearOpenOrderDraft();
        notify(
          'Pesanan disimpan di tablet dan akan dikirim saat koneksi kembali. Pembayaran tetap ditahan.',
          'info',
        );
        return;
      }
      await registerDevice();
      const order = await api('/table-orders', 'POST', orderBody);
      clearOpenOrderDraft();
      notify(
        printSettings.staffAutoPrint
          ? `${order.table_number ? `Pesanan Meja ${order.table_number}` : 'Pesanan bawa pulang'} tersimpan; tiket staf masuk antrean printer.`
          : `${order.table_number ? `Pesanan masuk ke tagihan Meja ${order.table_number}` : 'Pesanan bawa pulang tersimpan'}. Belum ada pembayaran yang dicatat.`,
      );
      changed();
    } catch (e) {
      if (!(e as Row).status) {
        queueOpenOrder(offlineKey, {
          items,
          discount,
          ...discountSnapshot,
          orderType,
          tableNumber,
          guestCount,
          customerName,
          note,
          deviceId: localDeviceId(),
        });
        refreshOfflineQueue();
        clearOpenOrderDraft();
        notify(
          'Pesanan disimpan di tablet dan akan dikirim saat koneksi kembali. Pembayaran tetap ditahan.',
          'info',
        );
      } else setMessage((e as Error).message);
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
    setAutoPrintNotice('');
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
            payments: d.payments,
            tendered: Number(d.tendered || d.splitAmount || quote!.grandTotal),
            confirmed: d.confirmed === 'on',
            reference: d.reference ?? '',
            expectedTotal: quote!.grandTotal,
            ...(d.splitMode ? { splitMode: d.splitMode } : {}),
            ...(d.splitAmount !== undefined
              ? { splitAmount: Number(d.splitAmount) }
              : {}),
            ...(d.splitCount !== undefined
              ? { splitCount: Number(d.splitCount) }
              : {}),
            ...(d.splitNote ? { splitNote: d.splitNote } : {}),
            ...(d.splitItems ? { splitItems: d.splitItems } : {}),
          },
        );
        if (result.status === 'open') {
          const refreshed = await api('/table-orders');
          reloadTables();
          const updatedOrder = refreshed?.orders?.find(
            (row: Row) => row.id === tablePayment.id,
          ) ?? {
            ...tablePayment,
            paid_total: result.paidTotal,
            remaining_total: result.remainingTotal,
          };
          setTablePayment(updatedOrder);
          notify(
            `Pembayaran sebagian ${rupiah(result.paidAmount)} tercatat.${
              result.change ? ` Kembalian ${rupiah(result.change)}.` : ''
            } Sisa tagihan ${rupiah(result.remainingTotal)}.`,
          );
          changed();
          return;
        }
        if (printSettings.customerAutoPrint)
          setAutoPrintNotice('Struk pelanggan masuk antrean printer.');
        setReceipt(result);
        setTablePayment(null);
        setQuote(null);
        setCheckout(false);
        changed();
        return;
      }
      const isDirectSplitPartial =
        Boolean(d.splitMode) &&
        d.splitMode !== 'full' &&
        Number(d.splitAmount || 0) > 0 &&
        Number(d.splitAmount) < quote!.grandTotal;
      if (isDirectSplitPartial) {
        const deviceId = await registerDevice();
        const opened = await api('/table-orders', 'POST', {
          items,
          discount,
          ...discountSnapshot,
          orderType,
          tableNumber,
          guestCount,
          customerName,
          note,
          deviceId,
        });
        const mappedSplitItems = Array.isArray(d.splitItems)
          ? d.splitItems
              .map((reqItem: Row) => {
                const match = /^cart-(\d+)$/.exec(String(reqItem.orderItemId));
                const resolvedId = match
                  ? opened.ticketItemIds?.[Number(match[1])]
                  : reqItem.orderItemId;
                return resolvedId
                  ? {
                      orderItemId: resolvedId,
                      quantity: Number(reqItem.quantity),
                    }
                  : null;
              })
              .filter(Boolean)
          : undefined;
        const result = await api(`/table-orders/${opened.id}/pay`, 'POST', {
          deviceId,
          method: d.method,
          payments: d.payments,
          tendered: Number(d.tendered || d.splitAmount),
          confirmed: d.confirmed === 'on',
          reference: d.reference ?? '',
          expectedTotal: Number(opened.grand_total),
          splitMode: d.splitMode,
          splitAmount: Number(d.splitAmount),
          ...(d.splitCount !== undefined
            ? { splitCount: Number(d.splitCount) }
            : {}),
          ...(d.splitNote ? { splitNote: d.splitNote } : {}),
          ...(mappedSplitItems?.length ? { splitItems: mappedSplitItems } : {}),
        });
        setCart([]);
        resetDiscount();
        setCustomerName('');
        setNote('');
        const refreshed = await api('/table-orders');
        reloadTables();
        const updatedOrder = refreshed?.orders?.find(
          (row: Row) => row.id === opened.id,
        ) ?? {
          ...opened,
          paid_total: result.paidTotal,
          remaining_total: result.remainingTotal,
        };
        setTablePayment(updatedOrder);
        notify(
          `Pembayaran sebagian ${rupiah(result.paidAmount)} tercatat.${
            result.change ? ` Kembalian ${rupiah(result.change)}.` : ''
          } Sisa tagihan ${rupiah(result.remainingTotal)}.`,
        );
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
            ...discountSnapshot,
            orderType,
            tableNumber,
            customerName,
            note,
            deviceId,
            transactionId: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            method: d.method,
            payments: d.payments,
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
      const queued: string[] = [];
      if (printSettings.customerAutoPrint) queued.push('struk pelanggan');
      if (printSettings.staffAutoPrint) queued.push('tiket staf');
      if (queued.length)
        setAutoPrintNotice(`${queued.join(' dan ')} masuk antrean printer.`);
      setReceipt(result);
      setCart([]);
      resetDiscount();
      setTableNumber('');
      setCustomerName('');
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
      <h1 className="srOnly">
        {isWaiter ? 'Pesanan baru' : 'Kasir: pesanan baru'}
      </h1>
      <ErrorLine error={error || message} />
      <ErrorLine error={tableError} />
      {offlineQueue.total > 0 && (
        <Notice
          tone={offlineQueue.conflict || offlineQueue.failed ? 'error' : 'info'}
        >
          <strong>
            {offlineQueue.conflict || offlineQueue.failed
              ? 'Ada pesanan yang perlu ditinjau sebelum dikirim.'
              : `${offlineQueue.pending} pesanan disimpan di tablet.`}
          </strong>
          <p>
            {offlineQueue.conflict
              ? 'Nomor meja atau kondisi pesanan berubah di perangkat lain. Periksa kembali sebelum mengirim ulang.'
              : offlineQueue.failed
                ? 'Data pesanan perlu diperiksa sebelum dikirim ulang.'
                : 'Pesanan akan dikirim otomatis saat koneksi kembali. Pembayaran tetap ditahan.'}
          </p>
          <div className="offlineQueueItems">
            {queuedOrders.map((item) => {
              const body = item.body as {
                items?: unknown[];
                orderType?: string;
                tableNumber?: string;
              };
              const destination =
                body.orderType === 'dine_in'
                  ? `Meja ${body.tableNumber || 'belum dipilih'}`
                  : 'Bawa pulang';
              const itemCount = body.items?.length ?? 0;
              const needsReview = item.syncStatus !== 'pending';
              return (
                <div className="offlineQueueItem" key={item.id}>
                  <div>
                    <strong>{destination}</strong>
                    <p>
                      {itemCount} menu · {date(item.createdAt)}
                    </p>
                    {needsReview && <p>{item.lastError}</p>}
                  </div>
                  <div className="offlineQueueActions">
                    {online && item.syncStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void syncOfflineQueue()}
                      >
                        Kirim
                      </button>
                    )}
                    {online && needsReview && (
                      <button
                        type="button"
                        onClick={() => retryQueuedOrder(item.id)}
                      >
                        Coba lagi
                      </button>
                    )}
                    {needsReview && (
                      <button
                        type="button"
                        onClick={() => discardQueuedOrder(item.id)}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {online && offlineQueue.pending > 1 && (
            <button type="button" onClick={() => void syncOfflineQueue()}>
              Kirim semua pesanan menunggu
            </button>
          )}
        </Notice>
      )}
      {receipt && (
        <div className="success" role="status">
          <StatusIcon tone="success" />
          <div>
            <strong>{receipt.orderNumber} · Pembayaran tercatat</strong>
            <p>Kembalian {rupiah(receipt.change)}</p>
            {autoPrintNotice && <p>{autoPrintNotice}</p>}
          </div>
          {has('receipts') && (
            <div className="rowActions printFallbackActions">
              <a
                className="button primary"
                href={buildPrintUrl(receipt.id, 'customer')}
                target="_blank"
              >
                Cetak struk
              </a>
              <a
                className="button"
                href={buildPrintUrl(receipt.id, 'staff')}
                target="_blank"
              >
                Cetak tiket staf
              </a>
            </div>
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
              onTableChange={(table, existingGuests, existingCustomerName) => {
                setTableNumber(table);
                if (existingGuests !== undefined) {
                  setGuestCount(Number(existingGuests));
                  setCustomerName(existingCustomerName ?? '');
                }
                setMessage('');
              }}
              onGuestChange={setGuestCount}
            />
          )}
          <div
            className="cartLines"
            role="region"
            aria-label="Daftar menu dalam pesanan"
            tabIndex={0}
          >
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
                      loading="lazy"
                      decoding="async"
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
              <div className="cartUtilityActions">
                <button
                  type="button"
                  className="orderDetailsTrigger"
                  aria-haspopup="dialog"
                  onClick={() => setOrderDetailsOpen(true)}
                >
                  Pelanggan & catatan
                  {customerName || note ? ' · terisi' : ''}
                </button>
                {can('sales.discount') && (
                  <button
                    type="button"
                    className="orderDetailsTrigger"
                    aria-haspopup="dialog"
                    onClick={() => setDiscountOpen(true)}
                  >
                    {discount
                      ? `${
                          selectedDiscountPreset
                            ? selectedDiscountPreset.label
                            : 'Diskon'
                        } · −${rupiah(discount)}`
                      : 'Diskon'}
                  </button>
                )}
              </div>
              {orderDetailsOpen && (
                <Modal
                  title="Detail pesanan"
                  onClose={() => setOrderDetailsOpen(false)}
                >
                  <label className="field">
                    <span>Nama pelanggan (opsional)</span>
                    <input
                      value={customerName}
                      disabled={!!pending}
                      onChange={(event) => setCustomerName(event.target.value)}
                      placeholder="Contoh: Rina"
                      maxLength={120}
                      autoComplete="off"
                    />
                  </label>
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
                  <div className="formFooter">
                    <button
                      type="button"
                      className="primary"
                      onClick={() => setOrderDetailsOpen(false)}
                    >
                      Selesai
                    </button>
                  </div>
                </Modal>
              )}
              {discountOpen && can('sales.discount') && (
                <Modal
                  title="Diskon pesanan"
                  onClose={() => setDiscountOpen(false)}
                >
                  <DiscountControl
                    subtotal={subtotal}
                    discountType={discountType}
                    fixedDiscount={fixedDiscount}
                    percentInput={percentInput}
                    disabled={!!pending}
                    onDiscountTypeChange={handleDiscountTypeChange}
                    onFixedDiscountChange={(value) => {
                      setManualDiscountOverride(true);
                      setDiscountPresetId('');
                      setFixedDiscount(value);
                    }}
                    onPercentInputChange={(value) => {
                      setManualDiscountOverride(true);
                      setDiscountPresetId('');
                      setPercentInput(value);
                    }}
                    onFixedErrorChange={setFixedDiscountError}
                    percentError={
                      discountType === 'percent' ? discountError : ''
                    }
                    presets={discountPresets}
                    categories={data?.categories ?? []}
                    cartLines={cartDiscountLines}
                    selectedPresetId={activePresetId}
                    isAutoApplied={Boolean(autoPresetMatch)}
                    onPresetSelect={selectDiscountPreset}
                    onClearDiscount={clearDiscount}
                  />
                  <div className="formFooter">
                    <button
                      type="button"
                      className="primary"
                      onClick={() => setDiscountOpen(false)}
                    >
                      Terapkan diskon
                    </button>
                  </div>
                </Modal>
              )}
              {discount > 0 && (
                <div className="totalLine discountLine">
                  <span className="subtotalCaption">
                    <span>
                      {selectedDiscountPreset
                        ? `${autoPresetMatch ? 'Otomatis · ' : ''}${selectedDiscountPreset.label}`
                        : 'Diskon'}
                    </span>
                  </span>
                  <strong>− {rupiah(discount)}</strong>
                </div>
              )}
              <div className="totalLine">
                <span className="subtotalCaption">
                  <span>{discount > 0 ? 'Subtotal bersih' : 'Subtotal'}</span>
                  <small>Sebelum pajak & layanan</small>
                </span>
                <strong>{rupiah(Math.max(0, subtotal - discount))}</strong>
              </div>
              <button
                className="primary full"
                disabled={busy || !cart.length || !!discountError}
                onClick={() =>
                  pending
                    ? setCheckout(true)
                    : isWaiter || orderType === 'dine_in'
                      ? void saveOpenOrder()
                      : void prepare()
                }
              >
                {pending
                  ? 'Lanjutkan pembayaran tertunda'
                  : busy
                    ? 'Menghitung…'
                    : isWaiter
                      ? 'Kirim pesanan'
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
            tableData.orders.map((order: Row) => {
              const paidAmt = Number(order.paid_total ?? 0);
              const remAmt = Math.max(0, Number(order.grand_total) - paidAmt);
              return (
                <div className="tableTab" key={order.id}>
                  <div>
                    <strong>
                      {order.order_type === 'dine_in' && order.table_number
                        ? `Meja ${order.table_number}`
                        : `Pesanan ${order.order_number}`}
                    </strong>
                    <small>
                      {order.customer_name ? `${order.customer_name} · ` : ''}
                      {order.order_type === 'dine_in'
                        ? `${order.guest_count} tamu · `
                        : 'Bawa pulang · '}
                      {order.item_count} item ·{' '}
                      {paidAmt > 0
                        ? `dibayar sebagian (${rupiah(paidAmt)})`
                        : 'belum dibayar'}
                    </small>
                    <small>
                      {paidAmt > 0
                        ? `Sisa tagihan ${rupiah(remAmt)} dari ${rupiah(order.grand_total)}`
                        : rupiah(order.grand_total)}
                    </small>
                  </div>
                  <div className="rowActions">
                    {order.order_type === 'dine_in' && (
                      <button
                        disabled={busy || !!pending}
                        onClick={() => {
                          setOrderType('dine_in');
                          setTableNumber(order.table_number);
                          setGuestCount(Number(order.guest_count));
                          setCustomerName(order.customer_name ?? '');
                          notify(
                            `Menambah pesanan untuk Meja ${order.table_number}.`,
                            'info',
                          );
                        }}
                      >
                        Tambah pesanan
                      </button>
                    )}
                    {has('receipts') && can('sales.create') && (
                      <select
                        className="printSelect"
                        aria-label={`Pilih dokumen untuk ${
                          order.table_number
                            ? `Meja ${order.table_number}`
                            : order.order_number
                        }`}
                        defaultValue=""
                        onChange={(event) => {
                          const target = event.target.value as PrintTarget;
                          if (target)
                            window.open(
                              buildPrintUrl(order.id, target),
                              '_blank',
                            );
                          event.target.value = '';
                        }}
                      >
                        <option value="" disabled>
                          Cetak
                        </option>
                        <option value="customer">Tagihan pelanggan</option>
                        <option value="staff">Tiket staf</option>
                      </select>
                    )}
                    {can('sales.create') && (
                      <button
                        className="primary"
                        disabled={busy || !!pending}
                        onClick={() => payTable(order)}
                      >
                        {paidAmt > 0 ? 'Lanjutkan bayar' : 'Bayar'}
                      </button>
                    )}
                    {can('sales.create') && paidAmt === 0 && (
                      <button
                        disabled={busy || !!pending}
                        onClick={() =>
                          confirm({
                            title: `Batalkan tagihan ${
                              order.table_number
                                ? `Meja ${order.table_number}`
                                : order.order_number
                            }?`,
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
                    )}
                  </div>
                </div>
              );
            })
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
                {paymentLabels[pending.body.method] ?? pending.body.method}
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
                  key={
                    tablePayment
                      ? `${tablePayment.id}-${tablePayment.paid_total ?? 0}`
                      : 'cart-checkout'
                  }
                  total={quote.grandTotal}
                  paidTotal={
                    tablePayment ? Number(tablePayment.paid_total ?? 0) : 0
                  }
                  allowSplit={!pending}
                  existingPayments={
                    tablePayment ? (tablePayment.payments ?? []) : []
                  }
                  splitItems={
                    tablePayment
                      ? (tablePayment.items ?? []).map((item: Row) => ({
                          id: item.id,
                          name: item.product_name_snapshot,
                          quantity: Number(item.quantity),
                          paidQuantity: Number(item.paid_quantity ?? 0),
                          unitPrice: Number(item.unit_price),
                          note: item.note ?? '',
                        }))
                      : cart.map((c, idx) => ({
                          id: `cart-${idx}`,
                          name: c.product.name,
                          quantity: c.quantity,
                          paidQuantity: 0,
                          unitPrice:
                            Number(c.product.price) +
                            c.options.reduce(
                              (sum: number, o: Row) => sum + Number(o.price),
                              0,
                            ),
                          note: c.note ?? '',
                        }))
                  }
                  qrisLabel={me.organization.settings.qrisLabel}
                  qrisUrl={me.organization.settings.qrisImageUrl}
                  accounts={me.organization.settings.paymentAccounts ?? []}
                  hasCash={has('payments.cash')}
                  hasQris={has('payments.qris_static')}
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
export function Orders() {
  const { data, error } = useData('/sales', 10000);
  const { can, has, changed, me } = useApp();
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
      <p className="footnote orderWorkflowHint">
        {me.user.role === 'waiter'
          ? 'Staf menyiapkan pesanan. Konfirmasikan Selesai setelah pesanan diterima pelanggan.'
          : 'Staf mengonfirmasi pesanan disiapkan dan siap diambil. Kasir atau pelayan menyelesaikan penyerahan. Pemilik dan manajer dapat membantu keduanya.'}
      </p>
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
                    ? `Makan di sini · Meja ${o.table_number}`
                    : 'Bawa pulang'}
                </small>
                {o.note && <small className="cellSub">{o.note}</small>}
              </>
            ),
          },
          {
            label: 'Atas nama',
            render: (o) => o.customer_name || 'Tanpa nama',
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
                {has('receipts') && can('sales.create') && (
                  <a
                    className="button"
                    target="_blank"
                    href={`/receipt/${o.id}`}
                  >
                    Struk
                  </a>
                )}
                {o.status === 'paid' &&
                  o.fulfillment !== 'served' &&
                  canAdvanceFulfillment(
                    me.user.role,
                    o.fulfillment as FulfillmentStatus,
                  ) && (
                    <button
                      onClick={async () => {
                        try {
                          await api(`/sales/${o.id}/fulfillment`, 'POST', {
                            status:
                              nextFulfillmentStatus[
                                o.fulfillment as Exclude<
                                  FulfillmentStatus,
                                  'served'
                                >
                              ],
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
                {detailData.order.customer_name && (
                  <p>
                    <strong>Pelanggan:</strong> {detailData.order.customer_name}
                  </p>
                )}
                {detailData.order.discount_label && (
                  <p>
                    <strong>Diskon:</strong> {detailData.order.discount_label}
                  </p>
                )}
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
                {detailData.payments?.length > 0 && (
                  <>
                    <h3>Rincian pembayaran</h3>
                    <div className="detailList">
                      {detailData.payments.map((payment: Row, idx: number) => (
                        <div key={payment.id || idx}>
                          <div>
                            <strong>
                              {paymentSourceLabel(
                                payment.method,
                                payment.provider_name,
                              )}
                            </strong>
                            {payment.split_note && (
                              <small>{payment.split_note}</small>
                            )}
                          </div>
                          <strong>{rupiah(payment.amount)}</strong>
                        </div>
                      ))}
                    </div>
                  </>
                )}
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
const shiftPaymentSource = (payment: Row) =>
  paymentSourceLabel(payment.method, payment.provider_name || '');

function ShiftDetail({
  shiftId,
  onClose,
}: {
  shiftId: string;
  onClose: () => void;
}) {
  const { data, error } = useData(`/shifts/${shiftId}`);
  const print = () => {
    const cleanup = () => document.body.classList.remove('printShiftDetail');
    document.body.classList.add('printShiftDetail');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
  };
  const summary = data?.summary;
  const shift = data?.shift;
  const variance = Number(summary?.variance ?? 0);
  return (
    <Modal title="Detail shift" className="shiftDetailModal" onClose={onClose}>
      <ErrorLine error={error} />
      {!data && !error && <p role="status">Memuat rekap shift…</p>}
      {data && (
        <div className="shiftPrintArea">
          <div className="shiftPrintHeading">
            <div>
              <span className="eyebrow">Rekap shift</span>
              <h2>{shift.display_name}</h2>
              <p className="muted">
                {shift.outlet_name} · {date(shift.opened_at)}
                {shift.closed_at
                  ? ` sampai ${date(shift.closed_at)}`
                  : ' · Aktif'}
              </p>
            </div>
            <button className="printActions" onClick={print}>
              Cetak rekap
            </button>
          </div>

          <div className="shiftSummaryGrid">
            <SummaryCard
              title="Total penerimaan"
              icon="revenue"
              value={rupiah(summary.paidTotal)}
              detail={`${summary.paidOrders} transaksi dibayar`}
            />
            <SummaryCard
              title="Menu terjual"
              icon="orders"
              value={`${summary.soldQuantity}`}
              detail={`${summary.refundedQuantity} item direfund`}
            />
            <SummaryCard
              title="Selisih kas"
              icon="cash"
              value={shift.closed_at ? rupiah(variance) : 'Shift aktif'}
              detail={
                shift.closed_at
                  ? variance === 0
                    ? 'Kas sesuai'
                    : variance > 0
                      ? 'Kas lebih'
                      : 'Kas kurang'
                  : `Kas seharusnya ${rupiah(summary.expectedCash)}`
              }
            />
          </div>

          <div className="shiftDetailGrid">
            <section className="shiftDetailSection">
              <h3>Detail shift</h3>
              <dl className="valueList">
                <div>
                  <dt>Petugas</dt>
                  <dd>{shift.display_name}</dd>
                </div>
                <div>
                  <dt>Outlet</dt>
                  <dd>{shift.outlet_name}</dd>
                </div>
                <div>
                  <dt>Mulai</dt>
                  <dd>{date(shift.opened_at)}</dd>
                </div>
                <div>
                  <dt>Selesai</dt>
                  <dd>
                    {shift.closed_at ? date(shift.closed_at) : 'Masih aktif'}
                  </dd>
                </div>
                <div>
                  <dt>Transaksi refund / batal</dt>
                  <dd>
                    {summary.refundedOrders} / {summary.voidedOrders}
                  </dd>
                </div>
              </dl>
            </section>
            <section className="shiftDetailSection">
              <h3>Rekonsiliasi tunai</h3>
              <dl className="valueList">
                <div>
                  <dt>Kas awal</dt>
                  <dd>{rupiah(shift.opening_cash)}</dd>
                </div>
                <div>
                  <dt>Pembayaran tunai</dt>
                  <dd>{rupiah(summary.cashSales)}</dd>
                </div>
                <div>
                  <dt>Refund tunai</dt>
                  <dd>{rupiah(summary.cashRefunds)}</dd>
                </div>
                <div>
                  <dt>Kas masuk / keluar</dt>
                  <dd>{rupiah(summary.movementTotal)}</dd>
                </div>
                <div className="valueTotal">
                  <dt>Kas seharusnya</dt>
                  <dd>{rupiah(summary.expectedCash)}</dd>
                </div>
                <div>
                  <dt>Kas aktual</dt>
                  <dd>
                    {summary.actualCash === null
                      ? 'Belum dihitung'
                      : rupiah(summary.actualCash)}
                  </dd>
                </div>
                <div
                  className={variance === 0 ? 'valueTotal' : 'valueVariance'}
                >
                  <dt>Selisih</dt>
                  <dd>
                    {summary.variance === null ? '—' : rupiah(summary.variance)}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          <section className="shiftDetailSection spaced">
            <div className="sectionTitle">
              <div>
                <h3>Sumber pembayaran</h3>
                <p className="muted">
                  Dana dipisahkan per akun tujuan, termasuk QRIS dan EDC.
                </p>
              </div>
            </div>
            <Table
              rows={data.payments}
              empty="Belum ada pembayaran pada shift ini"
              columns={[
                { label: 'Kanal', render: (p) => badge(p.method) },
                { label: 'Sumber dana', render: shiftPaymentSource },
                { label: 'Transaksi', render: (p) => p.count },
                { label: 'Penerimaan', render: (p) => rupiah(p.total) },
                { label: 'Refund', render: (p) => rupiah(p.refunded_total) },
              ]}
            />
          </section>

          <section className="shiftDetailSection spaced">
            <h3>Produk terjual</h3>
            <Table
              rows={data.products}
              empty="Belum ada produk terjual pada shift ini"
              columns={[
                { label: 'Menu', render: (p) => p.name },
                {
                  label: 'Terjual',
                  render: (p) => Number(p.sold_quantity),
                },
                {
                  label: 'Direfund',
                  render: (p) => Number(p.refunded_quantity),
                },
                { label: 'Nilai', render: (p) => rupiah(p.total) },
              ]}
            />
          </section>

          <section className="shiftDetailSection spaced">
            <h3>Kas masuk / keluar</h3>
            <Table
              rows={data.cashMovements}
              empty="Tidak ada kas masuk atau keluar"
              columns={[
                { label: 'Waktu', render: (m) => date(m.created_at) },
                { label: 'Petugas', render: (m) => m.display_name },
                { label: 'Alasan', render: (m) => m.reason },
                { label: 'Nominal', render: (m) => rupiah(m.amount) },
              ]}
            />
          </section>
          {shift.note && <p className="shiftNote">Catatan: {shift.note}</p>}
        </div>
      )}
    </Modal>
  );
}

export function Shifts() {
  const { data, error } = useData('/shifts', 10000);
  const { has, changed } = useApp();
  const [modal, setModal] = useState('');
  const [view, setView] = useState<'current' | 'history'>('current');
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const active = data?.shifts.find((s: Row) => !s.closed_at);
  const history = data?.shifts.filter((s: Row) => s.closed_at) ?? [];
  const done = () => {
    setModal('');
    changed();
  };
  return (
    <>
      <Heading
        title="Shift & kas"
        description="Satu shift aktif dipakai bersama oleh kasir di outlet ini. Saat selesai, hitung uang di laci lalu tutup shift."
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
      <div
        className="tabs shiftTabs"
        role="tablist"
        aria-label="Tampilan shift"
      >
        <button
          role="tab"
          aria-selected={view === 'current'}
          className={view === 'current' ? 'selected' : ''}
          onClick={() => setView('current')}
        >
          Shift saat ini
        </button>
        <button
          role="tab"
          aria-selected={view === 'history'}
          className={view === 'history' ? 'selected' : ''}
          onClick={() => setView('history')}
        >
          Riwayat shift
        </button>
      </div>
      {view === 'current' ? (
        active ? (
          <section className="shiftCurrentPanel">
            <div className="sectionTitle">
              <div>
                <h2>Shift aktif</h2>
                <p className="muted">
                  Dibuka {active.display_name} · {date(active.opened_at)}
                </p>
              </div>
              <button onClick={() => setSelectedShiftId(active.id)}>
                Lihat rekap sementara
              </button>
            </div>
            <div className="metrics">
              <SummaryCard
                title="Kas awal"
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
          </section>
        ) : (
          <Empty
            title="Belum ada shift aktif"
            illustration="sales"
            action={
              has('shifts') ? (
                <button className="primary" onClick={() => setModal('open')}>
                  Buka shift
                </button>
              ) : undefined
            }
          >
            Buka shift untuk mulai mencatat penjualan dan saldo kas.
          </Empty>
        )
      ) : (
        <section className="shiftHistoryPanel">
          <div className="sectionTitle">
            <div>
              <h2>Riwayat shift</h2>
              <p className="muted">
                Pilih shift untuk melihat kas, produk, dan sumber dana.
              </p>
            </div>
          </div>
          <Table
            rows={history}
            loading={!data && !error}
            empty="Belum ada shift yang ditutup"
            emptyDescription="Shift yang selesai akan muncul di sini."
            columns={[
              { label: 'Petugas', render: (s) => s.display_name },
              { label: 'Mulai', render: (s) => date(s.opened_at) },
              { label: 'Selesai', render: (s) => date(s.closed_at) },
              { label: 'Kas aktual', render: (s) => rupiah(s.closing_cash) },
              {
                label: 'Selisih',
                render: (s) =>
                  rupiah(Number(s.closing_cash) - Number(s.expected_cash)),
              },
              {
                label: 'Tindakan',
                render: (s) => (
                  <button onClick={() => setSelectedShiftId(s.id)}>
                    Lihat detail
                  </button>
                ),
              },
            ]}
          />
        </section>
      )}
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
      {selectedShiftId && (
        <ShiftDetail
          shiftId={selectedShiftId}
          onClose={() => setSelectedShiftId('')}
        />
      )}
    </>
  );
}
