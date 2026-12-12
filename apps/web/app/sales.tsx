'use client';
import { nativeOfflineReady, useNativeOffline } from './native-offline';
import { useOptionalI18n } from '../lib/design-system/i18n';
import {
  TemperatureChoices,
  temperatureProduct,
  type Temperature,
} from './product-temperature';
import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  Download,
  LayoutGrid,
  Menu,
  Minus,
  Pencil,
  Plus,
  Power,
  Printer,
  Receipt,
  ReceiptText,
  Rows3,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tag,
  Wifi,
  WifiOff,
  X,
  MessageCircle,
} from 'lucide-react';
import {
  SegmentedTabs,
  Button,
  SurfaceCard,
} from '../components/design-system';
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
import { useOverlayBack } from '../lib/overlay-back';
import { AnimatePresence, motion } from 'motion/react';
import {
  canAdvanceFulfillment,
  nextFulfillmentStatus,
  type FulfillmentStatus,
  isDeliveryOrder,
  hasBasicSales,
  orderTypeLabel,
  printTargetLabels,
  type PrintTarget,
} from '@pos/contracts';
import {
  api,
  date,
  formatLocalDayKey,
  number,
  resolveProductImage,
  Row,
  rupiah,
  today,
} from './lib';
import { DateRangePicker } from './date-range-picker';
import { ProductImage } from './product-image';
import productCardStyles from './cashier-product-card.module.css';
import { ActionMenu } from './action-menu';
import {
  badge,
  CurrencyField,
  ExpandableSearch,
  Field,
  Modal,
} from './components';
import { EmptyBlock as Empty, DataTable as Table } from '../components/design-system/data-table';
import { ErrorLine, Form, useApp, useData } from './page';
import {
  ConnectionStatus,
  TopbarClock,
  TopbarDownloadButton,
  downloadCsvFile,
} from './workspace-header';
import { ShiftActionModal, type ShiftModalMode } from './shift-control';
import { Notice, useFeedback } from './feedback';
import { DineInPicker } from './dine-in-picker';
import { OrderTypePicker } from './order-type-picker';
import { OpenBills, useOpenBillClock } from './open-bills';
import { openBillDuration } from './open-bill-duration';
import billStyles from './open-bills.module.css';
import { shiftOpenedOnEarlierDay } from './shift-status';
import {
  calculateDiscount,
  DiscountControl,
  type DiscountPreset,
  type DiscountType,
  evaluateCartDiscountPreset,
  isPresetActiveOnDate,
  selectAutomaticCartDiscount,
  validateDiscount,
} from './discount-control';
import { defaultTableCount, salesAccessEnded, salesAccessEndedMessage } from '@pos/contracts';
import {
  cashierDraftKey,
  readCashierDraft,
  restoreDiscountDraft,
  saveCashierDraft,
} from './cashier-draft';
import { PaymentForm } from './payment-form';
import { shiftWhatsappText, whatsappUrl } from './whatsapp-share';
import { SELF_ORDER_OPEN_EVENT, SELF_ORDER_OPEN_KEY } from './self-order-alert';
import { paymentLabels, paymentSourceLabel } from './payment-options';
import { buildPrintUrl } from './print-flow';
import {
  DirectPrintControl,
  PaymentReceiptActions,
  useDirectPrint,
} from './direct-print';
import { paymentGroups } from './payment-receipts';
import {
  offlineQueueKey,
  queueOpenOrder,
  readOfflineOrders,
  removeOfflineOrder,
  retryOfflineOrder,
  retryOfflineOrders,
} from './offline-queue';
import { setPwaUpdateDeferReason } from './pwa-lifecycle';
import { serverSnapshot } from './server-connection';

function TableDiscount({
  order,
  presets,
  categories = [],
  onClose,
  onDone,
}: {
  order: Row;
  presets: DiscountPreset[];
  categories?: Row[];
  onClose: () => void;
  onDone: (updated?: Row) => void;
}) {
  const activePresets = presets.filter(
    (p) => p.active !== false && isPresetActiveOnDate(p),
  );
  const initialPreset =
    activePresets.find((p) => p.label === order.discount_label)?.id ?? '';
  const [preset, setPreset] = useState(initialPreset);
  const selectedPreset = activePresets.find((p) => p.id === preset);
  const [type, setType] = useState<'fixed' | 'percent'>(
    selectedPreset?.type ??
      (order.discount_type === 'percent' ? 'percent' : 'fixed'),
  );
  const savedResult = useRef<Row | null>(null);

  return (
    <Modal
      title={
        order.table_number
          ? `Diskon Meja ${order.table_number}`
          : 'Diskon tagihan'
      }
      onClose={onClose}
    >
      <p className="muted">
        Subtotal {rupiah(order.subtotal)}. Pajak & layanan ikut dihitung ulang.
      </p>
      <Form
        submit={async (data) => {
          const res = (await api(`/table-orders/${order.id}/discount`, 'POST', {
            type: selectedPreset ? selectedPreset.type : type,
            value: selectedPreset
              ? Number(selectedPreset.value)
              : Number(data.value || 0),
            ...(preset ? { presetId: preset } : {}),
            expectedTotal: Number(order.grand_total),
          })) as Row;
          savedResult.current = res;
          return res;
        }}
        onDone={() => onDone(savedResult.current ?? undefined)}
        label="Simpan diskon"
      >
        <Field
          label="Pilihan diskon"
          name="preset"
          required={false}
          value={preset}
          onChange={(val) => {
            setPreset(val);
            const found = activePresets.find((p) => p.id === val);
            if (found) {
              setType(found.type);
            }
          }}
          options={[
            { value: '', label: 'Diskon manual' },
            ...activePresets.map((p) => {
              const categoryNames = p.categoryIds?.length
                ? p.categoryIds
                    .map((cid) => categories.find((c) => c.id === cid)?.name)
                    .filter(Boolean)
                    .join(', ')
                : '';
              const categorySuffix = categoryNames
                ? ` · Khusus ${categoryNames}`
                : '';
              return {
                value: p.id,
                label: `${p.label} (${p.type === 'percent' ? `${p.value}%` : rupiah(p.value)})${categorySuffix}`,
              };
            }),
          ]}
        />
        {selectedPreset ? (
          <div className="tableDiscountPresetInfo">
            <div className="tableDiscountPresetBadge">
              <strong>{selectedPreset.label}</strong>
              <span>
                {selectedPreset.type === 'percent'
                  ? `Potongan ${selectedPreset.value}%`
                  : `Potongan ${rupiah(selectedPreset.value)}`}
              </span>
            </div>
            {selectedPreset.categoryIds?.length ? (
              <small className="muted">
                Berlaku khusus menu pada kategori:{' '}
                {selectedPreset.categoryIds
                  .map((cid) => categories.find((c) => c.id === cid)?.name)
                  .filter(Boolean)
                  .join(', ')}
              </small>
            ) : (
              <small className="muted">
                Berlaku untuk seluruh menu pada tagihan ini.
              </small>
            )}
          </div>
        ) : (
          <>
            <Field
              label="Jenis diskon"
              name="type"
              value={type}
              onChange={(v) => setType(v as 'fixed' | 'percent')}
              options={[
                { value: 'fixed', label: 'Nominal rupiah' },
                { value: 'percent', label: 'Persen (%)' },
              ]}
            />
            {type === 'fixed' ? (
              <CurrencyField
                label="Nominal diskon (Rp)"
                name="value"
                min={0}
                value={Number(order.discount_total)}
              />
            ) : (
              <Field
                label="Diskon (%)"
                name="value"
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={
                  order.discount_type === 'percent' ? order.discount_value : 0
                }
              />
            )}
          </>
        )}
        <p className="footnote">
          Pilih diskon preset atau isi 0 pada diskon manual untuk menghapus
          diskon. Total tagihan tidak boleh lebih rendah dari nominal yang
          sudah dibayar.
        </p>
      </Form>
    </Modal>
  );
}

function CashierActiveBills({
  orders,
  onOpen,
  onViewAll,
}: {
  orders: Row[];
  onOpen: (order: Row) => void;
  onViewAll: () => void;
}) {
  const titleId = useId();
  const now = useOpenBillClock(orders.length > 0);
  if (!orders.length) return null;

  const featured = [...orders]
    .sort((a, b) => Number(b.grand_total ?? 0) - Number(a.grand_total ?? 0))
    .slice(0, 5);

  return (
    <section className="cashierOrderCarousel" aria-labelledby={titleId}>
      <div className="trackOrderHeader">
        <h2 id={titleId}>Tagihan aktif</h2>
        <span className="trackOrderCount">{orders.length}</span>
        <button
          type="button"
          className="trackOrderViewAll"
          aria-label="Lihat semua tagihan aktif"
          onClick={onViewAll}
        >
          Lihat semua
        </button>
      </div>
      <ul
        className="trackOrderStrip"
        aria-label="Tagihan dengan total terbesar"
      >
        {featured.map((order) => (
          <li key={order.id}>
            <button
              type="button"
              className="trackOrderMiniCard"
              aria-haspopup="dialog"
              onClick={() => onOpen(order)}
            >
              <span className="trackOrderMiniHead">
                <strong>
                  {order.customer_name ||
                    (order.table_number
                      ? `Meja ${order.table_number}`
                      : order.order_number)}
                </strong>
                <span className="badge trackOrderMiniTotal">
                  <span className="srOnly">Total tagihan: </span>
                  {rupiah(order.grand_total)}
                </span>
              </span>
              <span className="trackOrderMiniMeta">
                <span>
                  {order.customer_name
                    ? order.table_number
                      ? `Meja ${order.table_number}`
                      : orderTypeLabel(order.order_type)
                    : `${order.order_type === 'dine_in' && order.guest_count ? `${order.guest_count} tamu · ` : ''}${number(order.item_count ?? (Array.isArray(order.items) ? order.items.length : 0))} item`}
                </span>
                <span className="trackOrderMiniDuration">
                  {openBillDuration(order.created_at, now)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FAVORITES_CATEGORY = '__favorites__';

type CashierIntent = { area: 'menu' | 'bills'; payOrderId?: string };
const CASHIER_INTENT_EVENT = 'posmivo:cashier-intent';
let pendingCashierIntent: CashierIntent | null = null;

const webDeviceKey = (outletId: string) => `pos-device-${outletId}`;

function DeviceLink({
  outletId,
  canRegister,
  onClose,
}: {
  outletId: string;
  canRegister: boolean;
  onClose: () => void;
}) {
  const { data, error } = useData('/devices/web');
  const devices: Row[] = data?.devices ?? [];
  const [choice, setChoice] = useState('');
  const creating = choice === 'new' || (!devices.length && canRegister);
  return (
    <Modal title="Hubungkan perangkat" onClose={onClose}>
      <ErrorLine error={error} />
      <Form
        label="Hubungkan"
        successMessage="Perangkat terhubung."
        submit={async (d) => {
          const id = creating ? crypto.randomUUID() : String(d.device || '');
          if (!id) throw new Error('Pilih perangkat.');
          await api('/devices', 'POST', {
            id,
            name: creating ? String(d.name ?? '').trim() : 'Kasir web',
            platform: 'web',
            register: creating,
          });
          localStorage.setItem(webDeviceKey(outletId), id);
        }}
        onDone={onClose}
      >
        <p className="muted">
          Satu perangkat kasir memakai satu ID. Pilih perangkat ini jika sudah
          pernah didaftarkan agar tidak tercatat dua kali.
        </p>
        {(devices.length > 0 || canRegister) && (
          <Field
            label="Perangkat"
            name="device"
            value={choice}
            onChange={setChoice}
            options={[
              ...(devices.length ? [{ value: '', label: 'Pilih perangkat' }] : []),
              ...devices.map((x) => ({ value: x.id, label: x.name })),
              ...(canRegister ? [{ value: 'new', label: 'Daftarkan perangkat baru' }] : []),
            ]}
          />
        )}
        {creating && (
          <Field label="Nama perangkat" name="name" maxLength={100} placeholder="Contoh: Kasir depan" />
        )}
        {!devices.length && !canRegister && (
          <p className="muted">
            Belum ada perangkat terdaftar. Minta Owner atau Manager
            mendaftarkan perangkat ini.
          </p>
        )}
      </Form>
    </Modal>
  );
}

function dispatchCashierIntent(intent: CashierIntent) {
  pendingCashierIntent = intent;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<CashierIntent>(CASHIER_INTENT_EVENT, { detail: intent }),
    );
  }
}

export function Cashier({ isActive = true }: { isActive?: boolean } = {}) {
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const { confirm, notify } = useFeedback();
  const { send: sendDirectPrint, busy: directPrintBusy } = useDirectPrint();
  const { data, error } = useData('/catalog?sellable=true', isActive ? 15000 : 0);
  const {
    me,
    has,
    can,
    changed,
    online,
    offlineQueue,
    refreshOfflineQueue,
    syncOfflineQueue,
    openNavigation,
    openOutletPicker,
    navigationExpanded,
    shiftControl,
    openShiftModal,
    notificationsControl,
    themeControl,
    goTo,
  } = useApp();
  const starter = hasBasicSales(me.user.subscription?.package);
  const { data: tableData, error: tableError, reload: reloadTables } = useData(starter ? '' : '/table-orders', isActive ? 10000 : 0);
  const currentOutletName =
    me.outlets.find((o: Row) => o.id === me.user.outletId)?.name ??
    me.organization.name;
  const isWaiter = me.user.role === 'waiter';
  const { data: shiftData } = useData(isActive && has('shifts') && can('sales.create') ? '/shifts' : '');
  const webOffline = !online || serverSnapshot().state === 'unavailable';
  const nativeOffline = useNativeOffline();
  const storage = `pos-cart-${me.user.sub}-${me.user.outletId}`,
    pendingStorage = `pos-pending-${me.user.sub}-${me.user.outletId}`;
  const draftStorage = cashierDraftKey(me.user.sub, me.user.outletId);
  const offlineKey = offlineQueueKey(me.user.sub, me.user.outletId);
  const queuedOrders = readOfflineOrders(offlineKey);
  const [cart, setCart] = useState<Row[]>([]),
    [category, setCategory] = useState(''),
    [search, setSearch] = useState(''),
    [optionProduct, setOptionProduct] = useState<Row | null>(null),
    [optionTemperature, setOptionTemperature] = useState<Temperature | ''>(''),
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
    [orderType, setOrderType] = useState(''),
    // Open takeaway bill that new items are added to (dine-in bills match by table instead).
    [appendBill, setAppendBill] = useState<{ id: string; label: string } | null>(null),
    [discountOrder, setDiscountOrder] = useState<Row | null>(null),
    [tableNumber, setTableNumber] = useState(''),
    [guestCount, setGuestCount] = useState(1),
    [customerName, setCustomerName] = useState(''),
    [note, setNote] = useState(''),
    [message, setMessage] = useState(''),
    [deviceLinkOpen, setDeviceLinkOpen] = useState(false),
    [pending, setPending] = useState<Row | null>(null),
    [tablePayment, setTablePayment] = useState<Row | null>(null),
    [payError, setPayError] = useState(''),
    [busy, setBusy] = useState(false);
  const [draftError, setDraftError] = useState('');
  const [browseArea, setBrowseArea] = useState<'menu' | 'bills'>('menu');
  const [isWideCashier, setIsWideCashier] = useState(true);
  const [cartSheetOpen, setCartSheetOpen] = useState(false);
  const isPhone = useIsPhoneViewport();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileCategorySheetOpen, setMobileCategorySheetOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<'default' | 'price_asc' | 'price_desc'>('default');
  const [draftCategory, setDraftCategory] = useState('');
  const [draftSortOrder, setDraftSortOrder] = useState<'default' | 'price_asc' | 'price_desc'>('default');
  const favoritesStorage = `posmivo:favorites:v1:${me.user.outletId}`;
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const cashierSearchRef = useRef<HTMLInputElement>(null);
  const paying = useRef(false);
  const savingOrder = useRef(false);
  const prevCartLen = useRef(0);
  const categoryList = useRef<HTMLDivElement>(null);
  const cartPanel = useRef<HTMLElement>(null);
  const catalogPanel = useRef<HTMLElement>(null);
  const cartCheckoutRef = useRef<HTMLDivElement>(null);
  const menuTab = useRef<HTMLButtonElement>(null);
  const [trackDetailOrder, setTrackDetailOrder] = useState<Row | null>(null);
  useOverlayBack(!isWideCashier && cartSheetOpen, () =>
    setCartSheetOpen(false),
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(min-width: 960px)');
    const syncWide = () => setIsWideCashier(media.matches);
    syncWide();
    media.addEventListener('change', syncWide);
    return () => media.removeEventListener('change', syncWide);
  }, []);
  useEffect(() => {
    if (!isActive || isWideCashier) setCartSheetOpen(false);
  }, [isActive, isWideCashier]);
  const tableOrdersRef = useRef<Row[]>([]);
  tableOrdersRef.current = tableData?.orders ?? [];
  useEffect(() => {
    const applyIntent = (intent: CashierIntent | null) => {
      if (!intent) return;
      pendingCashierIntent = null;
      setBrowseArea(intent.area);
      if (intent.payOrderId && can('sales.create')) {
        const orderId = intent.payOrderId;
        const cached = tableOrdersRef.current.find((row) => row.id === orderId);
        if (cached) {
          setTablePayment(cached);
          setQuote({
            subtotal: Number(cached.subtotal),
            discountTotal: Number(cached.discount_total),
            serviceTotal: Number(cached.service_total),
            taxTotal: Number(cached.tax_total),
            grandTotal: Number(cached.grand_total),
          });
          setPayError('');
          setCheckout(true);
          return;
        }
        if (starter) return;
        void api('/table-orders')
          .then((res) => {
            reloadTables();
            const found = (res?.orders ?? []).find(
              (row: Row) => row.id === orderId,
            );
            if (!found) return;
            setTablePayment(found);
            setQuote({
              subtotal: Number(found.subtotal),
              discountTotal: Number(found.discount_total),
              serviceTotal: Number(found.service_total),
              taxTotal: Number(found.tax_total),
              grandTotal: Number(found.grand_total),
            });
            setPayError('');
            setCheckout(true);
          })
          .catch(() => {});
      }
    };
    if (isActive && pendingCashierIntent) {
      applyIntent(pendingCashierIntent);
    }
    const onIntent = (event: Event) => {
      const detail = (event as CustomEvent<CashierIntent>).detail;
      applyIntent(detail ?? pendingCashierIntent);
    };
    window.addEventListener(CASHIER_INTENT_EVENT, onIntent);
    return () => window.removeEventListener(CASHIER_INTENT_EVENT, onIntent);
  }, [isActive, can, reloadTables]);
  useEffect(() => {
    if (prevCartLen.current > 0 && cart.length === 0) {
      setCartSheetOpen(false);
    }
    prevCartLen.current = cart.length;
  }, [cart.length]);
  useEffect(() => {
    const reason = pending
      ? 'Periksa transaksi yang belum terkonfirmasi terlebih dahulu.'
      : checkout
        ? 'Selesaikan proses pembayaran terlebih dahulu.'
        : cart.length > 0
          ? 'Ada pesanan aktif di keranjang kasir.'
          : null;
    setPwaUpdateDeferReason('cashier', reason);
    return () => setPwaUpdateDeferReason('cashier', null);
  }, [pending, checkout, cart.length]);
  useEffect(() => {
    if (isWideCashier || !cartSheetOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault();
        setCartSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWideCashier, cartSheetOpen]);
  useEffect(() => {
    const list = categoryList.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      list.querySelector('[aria-pressed="true"]')?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
    });
    observer.observe(list);
    return () => {
      observer.disconnect();
    };
  }, [data?.categories.length]);
  const draftReady = useRef(false);
  useEffect(() => {
    try {
      let draft = readCashierDraft(localStorage, draftStorage);
      if (!draft) {
        const legacyCart = JSON.parse(sessionStorage.getItem(storage) ?? '[]');
        const legacyDraft = JSON.parse(
          sessionStorage.getItem(draftStorage) ?? 'null',
        );
        draft = readCashierDraft(
          {
            getItem: () => JSON.stringify({ ...legacyDraft, cart: legacyCart }),
          },
          draftStorage,
        );
      }
      if (draft) {
        setCart(draft.cart);
        const restoredDiscount = restoreDiscountDraft(draft);
        setDiscountType(restoredDiscount.discountType);
        setFixedDiscount(restoredDiscount.fixedDiscount);
        setPercentInput(restoredDiscount.percentInput);
        setOrderType(draft.orderType ?? '');
        setTableNumber(draft.tableNumber ?? '');
        setGuestCount(draft.guestCount ?? 1);
        setCustomerName(draft.customerName ?? '');
        setDiscountPresetId(draft.discountPresetId ?? '');
        setManualDiscountOverride(Boolean(draft.manualDiscountOverride));
        setNote(draft.note ?? '');
        setAppendBill(draft.appendBill ?? null);
      }
      const p = JSON.parse(
        localStorage.getItem(pendingStorage) ??
          sessionStorage.getItem(pendingStorage) ??
          'null',
      );
      if (p) {
        localStorage.setItem(pendingStorage, JSON.stringify(p));
        setPending(p);
        setCheckout(true);
      }
      sessionStorage.removeItem(storage);
      sessionStorage.removeItem(draftStorage);
      sessionStorage.removeItem(pendingStorage);
    } catch {
      setDraftError(
        'Draft belum dapat dipulihkan. Periksa pesanan sebelum membuat pembayaran baru.',
      );
    }
    draftReady.current = true;
  }, [storage, pendingStorage, draftStorage]);
  useEffect(() => {
    if (!draftReady.current) return;
    try {
      saveCashierDraft(localStorage, draftStorage, {
        cart,
        discountType,
        fixedDiscount,
        percentInput,
        orderType,
        tableNumber,
        guestCount,
        customerName,
        discountPresetId,
        manualDiscountOverride,
        note,
        appendBill,
      });
      setDraftError('');
    } catch {
      setDraftError(
        'Penyimpanan tablet penuh atau tidak tersedia. Jangan tutup aplikasi sebelum pesanan disimpan.',
      );
    }
  }, [
    cart,
    discountType,
    fixedDiscount,
    percentInput,
    orderType,
    tableNumber,
    guestCount,
    customerName,
    discountPresetId,
    manualDiscountOverride,
    note,
    appendBill,
    draftStorage,
  ]);
  const items = cart.map((c) => ({
    productId: c.product.id,
    quantity: c.quantity,
    optionIds: c.options.map((o: Row) => o.id),
    ...(c.product.temperature ? { temperature: c.product.temperature } : {}),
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
  useEffect(() => {
    try {
      const raw = localStorage.getItem(favoritesStorage);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      setFavoriteIds(
        Array.isArray(parsed)
          ? parsed.filter((id): id is string => typeof id === 'string')
          : [],
      );
    } catch {
      setFavoriteIds([]);
    }
  }, [favoritesStorage]);
  const toggleFavorite = (productId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      try {
        localStorage.setItem(favoritesStorage, JSON.stringify(next));
      } catch {}
      return next;
    });
  };
  const favoriteSet = new Set(favoriteIds);
  const activeProducts: Row[] =
    data?.products.filter((product: Row) => product.active) ?? [];
  const favoriteCount = activeProducts.filter((product) =>
    favoriteSet.has(String(product.id)),
  ).length;
  const effectiveProductPrice = (p: Row) =>
    p.temperature_variants
      ? Math.min(
          Number(p.temperature_variants.hot.price),
          Number(p.temperature_variants.ice.price),
        )
      : Number(p.price ?? 0);
  const filteredProducts = activeProducts.filter((product) => {
    const matchesCategory =
      !category
        ? true
        : category === FAVORITES_CATEGORY
          ? favoriteSet.has(String(product.id))
          : product.category_id === category;
    return (
      matchesCategory &&
      product.name.toLowerCase().includes(search.toLowerCase())
    );
  });
  const visibleProducts =
    sortOrder === 'default'
      ? filteredProducts
      : [...filteredProducts].sort((a, b) =>
          sortOrder === 'price_asc'
            ? effectiveProductPrice(a) - effectiveProductPrice(b)
            : effectiveProductPrice(b) - effectiveProductPrice(a),
        );
  const categoryIndexById = new Map<string, number>(
    (data?.categories ?? []).map((c: Row, index: number) => [
      String(c.id),
      index,
    ]),
  );
  const tagFor = (categoryId: unknown) => {
    const index = categoryIndexById.get(String(categoryId ?? ''));
    return `tag-${((index ?? 0) % 5) + 1}`;
  };

  function add(product: Row, options: Row[] = [], temperature?: Temperature) {
    const selectedProduct = temperatureProduct(product, temperature);
    const key = `${product.id}:${selectedProduct.temperature ?? 'standard'}:${options
      .map((o) => o.id)
      .sort()
      .join(',')}`;
    setCart((c) => {
      const exists = c.find(
        (x) =>
          x.product.id === product.id &&
          x.product.temperature === selectedProduct.temperature &&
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
              product: selectedProduct,
              options,
              quantity: 1,
              note: '',
            },
          ];
    });
    setOptionProduct(null);
  }
  async function registerDevice() {
    if (window.__posmivoNative?.offline)
      return (await api('/devices', 'POST', {})).id as string;
    const deviceId = localDeviceId();
    try {
      await api('/devices', 'POST', { id: deviceId, name: 'Kasir web', platform: 'web' });
    } catch (e) {
      if (Number((e as Row).status) === 404) {
        localStorage.removeItem(webDeviceKey(me.user.outletId));
        setDeviceLinkOpen(true);
        // The link dialog explains the next step; avoid a second error popup.
        throw Object.assign(new Error(''), { status: 404 });
      }
      if (Number((e as Row).status) === 409) {
        localStorage.removeItem(webDeviceKey(me.user.outletId));
        setDeviceLinkOpen(true);
      }
      throw e;
    }
    return deviceId;
  }
  function localDeviceId() {
    const deviceId = localStorage.getItem(webDeviceKey(me.user.outletId));
    if (!deviceId) {
      setDeviceLinkOpen(true);
      throw Object.assign(new Error(''), { status: 404 });
    }
    return deviceId;
  }
  function clearOpenOrderDraft() {
    setCart([]);
    setOrderType('');
    resetDiscount();
    setTableNumber('');
    setGuestCount(1);
    setCustomerName('');
    setNote('');
    setAppendBill(null);
  }
  function retryQueuedOrders() {
    retryOfflineOrders(offlineKey);
    refreshOfflineQueue();
    void syncOfflineQueue();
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
    if (pending) {
      setCheckout(true);
      return;
    }
    if (!cart.length || busy || discountError) return;
    if (appendBill && orderType === 'takeaway') {
      await saveOpenOrder(true);
      return;
    }
    if (isDeliveryOrder(orderType) && !navigator.onLine) {
      setMessage('Sambungkan internet untuk mencatat pesanan GrabFood/GoFood.');
      return;
    }
    if (!orderType) {
      setMessage('Pilih jenis pesanan terlebih dahulu.');
      return;
    }
    if (!starter && orderType === 'dine_in' && !tableNumber.trim()) {
      setMessage('Pilih meja untuk pesanan makan di sini.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      if (!window.__posmivoNative?.offline && webOffline) {
        if ((!starter && orderType !== 'takeaway') || !has('offline_sales'))
          throw new Error('Sambungkan internet untuk memeriksa pesanan ini.');
        if (has('shifts') && !shiftData?.shifts?.some((shift: Row) => !shift.closed_at))
          throw new Error('Tidak ada shift aktif yang tersimpan. Sambungkan internet dan buka shift.');
        const settings = me.organization.settings;
        const net = subtotal - discount;
        const serviceTotal = Math.round(net * Number(settings.servicePercent ?? 0) / 100);
        const taxTotal = Math.round((net + serviceTotal) * Number(settings.taxPercent ?? 0) / 100);
        setQuote({ subtotal, discountTotal: discount, serviceTotal, taxTotal, grandTotal: net + serviceTotal + taxTotal });
        setPayError('');
        setCheckout(true);
        return;
      }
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
  function startAddingTo(order: Row) {
    const label =
      order.order_type === 'dine_in'
        ? `Meja ${order.table_number}`
        : order.customer_name || `Bawa pulang ${String(order.order_number ?? '').slice(-4)}`;
    if (cart.length && appendBill?.id !== order.id && tableNumber !== order.table_number)
      notify('Keranjang berisi menu lain. Menu itu ikut masuk ke tagihan ini.', 'info');
    setOrderType(order.order_type);
    setTableNumber(order.order_type === 'dine_in' ? String(order.table_number) : '');
    setGuestCount(Number(order.guest_count ?? 1));
    setCustomerName(order.customer_name ?? '');
    setAppendBill(order.order_type === 'takeaway' ? { id: String(order.id), label } : null);
    notify(`Menambah pesanan untuk ${label}.`, 'info');
  }
  async function saveOpenOrder(openPayment = false) {
    if (pending) {
      setCheckout(true);
      return;
    }
    if (!cart.length || busy || savingOrder.current || discountError) return;
    if (!orderType) {
      setMessage('Pilih jenis pesanan terlebih dahulu.');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setMessage('Pilih meja sebelum menyimpan tagihan.');
      return;
    }
    savingOrder.current = true;
    setBusy(true);
    setMessage('');
    const orderBody = {
      items,
      discount,
      ...discountSnapshot,
      orderType,
      tableNumber,
      guestCount,
      customerName,
      note,
      ...(appendBill && orderType === 'takeaway' ? { orderId: appendBill.id } : {}),
    };
    let queueKey: string | undefined;
    const queueDraft = (deviceId: string) => {
      if (salesAccessEnded(me.user.subscription?.activeUntil, Date.now())) {
        setMessage(salesAccessEndedMessage);
        return;
      }
      queueKey ??= crypto.randomUUID();
      queueOpenOrder(offlineKey, { ...orderBody, deviceId }, queueKey);
      refreshOfflineQueue();
      clearOpenOrderDraft();
      notify(
        'Pesanan tersimpan di perangkat dan akan dikirim saat koneksi pulih. Pembayaran menunggu koneksi.',
        'info',
        undefined,
        { title: 'Tersimpan di perangkat', illustration: 'offline-saved' },
      );
    };
    let webDeviceId: string | undefined;
    try {
      if (!window.__posmivoNative?.offline) webDeviceId = localDeviceId();
      if (
        webDeviceId &&
        (!navigator.onLine || serverSnapshot().state === 'unavailable')
      ) {
        queueDraft(webDeviceId);
        return;
      }
      const deviceId = await registerDevice();
      const order = await submitDurableAttempt(
        '/table-orders',
        { ...orderBody, deviceId },
        true,
        'order',
        openPayment,
      );
      clearOpenOrderDraft();
      if (openPayment) {
        await openAppendedBillPayment(order.id);
        changed();
        return;
      }
      notify(
        printSettings.productionPrintMode === 'stations'
          ? `${order.table_number ? `Pesanan Meja ${order.table_number}` : 'Pesanan bawa pulang'} tersimpan. Tiket mengikuti pengaturan printer bar dan dapur.`
          : printSettings.staffAutoPrint
            ? `${order.table_number ? `Pesanan Meja ${order.table_number}` : 'Pesanan bawa pulang'} tersimpan. Tiket staf masuk antrean cetak.`
            : `${order.table_number ? `Pesanan masuk ke tagihan Meja ${order.table_number}` : appendBill ? `Menu ditambahkan ke tagihan ${appendBill.label}` : 'Pesanan bawa pulang tersimpan'}. Belum dibayar.`,
      );
      changed();
    } catch (e) {
      const status = Number((e as Row).status);
      const isDeterministicRejection = [400, 403, 404, 409, 422].includes(
        status,
      );
      if (isDeterministicRejection) {
        setPending(null);
        try {
          localStorage.removeItem(pendingStorage);
        } catch {}
        setMessage((e as Error).message);
        return;
      }
      let hasSubmittedOrderAttempt = false;
      try {
        hasSubmittedOrderAttempt = Boolean(
          localStorage.getItem(pendingStorage),
        );
      } catch {}
      if (hasSubmittedOrderAttempt) {
        // Request left the client with an Idempotency-Key and failed with an
        // uncertain outcome (timeout/503/drop). Never assign a second key.
        setCheckout(true);
        setPayError((e as Error).message);
        setMessage((e as Error).message);
        return;
      }
      if (webDeviceId && (!status || status >= 500)) {
        queueDraft(webDeviceId);
      } else {
        setMessage((e as Error).message);
      }
    } finally {
      savingOrder.current = false;
      setBusy(false);
    }
  }
  async function openAppendedBillPayment(orderId: string) {
    const activeBills = starter
      ? null
      : await api('/table-orders').catch(() => null);
    const order = activeBills?.orders?.find((bill: Row) => bill.id === orderId);
    if (order) {
      payTable(order);
    } else {
      setCheckout(false);
      notify('Menu sudah tersimpan. Buka tagihan aktif untuk memeriksa pembayaran.', 'info');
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
  function paymentFeedback(result: Row, method?: string) {
    const channel =
      tablePayment?.order_type ?? pending?.body.orderType ?? orderType;
    const paidMethod = method ?? pending?.body.method;
    const syncText = result.syncPending
      ? `${paymentLabels[paidMethod] ?? 'Pembayaran'} tersimpan di perangkat. Menunggu sinkronisasi. `
      : '';
    const printText = printSettings.customerAutoPrint && !result.webSyncPending
      ? ' Struk masuk antrean cetak.'
      : '';
    notify(
      isDeliveryOrder(channel)
        ? `Pesanan ${orderTypeLabel(channel)} tercatat. Pembayaran melalui mitra.${printText}`
        : `${syncText}${tablePayment?.table_number ? `Pembayaran Meja ${tablePayment.table_number}` : 'Pembayaran'} tercatat. Kembalian ${rupiah(result.change)}.${printText}`,
      'success',
      has('receipts') && !result.webSyncPending
        ? {
            label: 'Lihat struk',
            href: buildPrintUrl(result.id, 'customer', {
              paymentId: result.paymentId,
            }),
          }
        : undefined,
      result.syncPending
        ? { title: 'Tersimpan di perangkat', illustration: 'offline-saved' }
        : undefined,
    );
  }
  async function submitDurableAttempt(
    path: string,
    body: Row,
    clearDraft = false,
    kind = 'payment',
    openPayment = false,
  ) {
    const attempt = {
      key: crypto.randomUUID(), path, body, clearDraft, kind, openPayment,
    };
    localStorage.setItem(pendingStorage, JSON.stringify(attempt));
    setPending(attempt);
    const result = await api(path, 'POST', body, attempt.key);
    if (clearDraft) localStorage.removeItem(draftStorage);
    localStorage.removeItem(pendingStorage);
    setPending(null);
    return result;
  }
  async function refreshAfterPartial(order: Row, result: Row, selections: Row[] = []) {
    const updatedOrder = {
      ...order,
      paid_total: result.paidTotal,
      remaining_total: result.remainingTotal,
      items: order.items?.map((item: Row) => ({
        ...item,
        paid_quantity: Number(item.paid_quantity ?? 0) +
          (Number(order.paid_total ?? 0) < Number(result.paidTotal)
            ? Number(selections.find((selection) => selection.orderItemId === item.id)?.quantity ?? 0)
            : 0),
      })),
    };
    setTablePayment(updatedOrder);
    const refreshed = starter
      ? null
      : await api('/table-orders').catch(() => null);
    const matching = refreshed?.orders?.find((row: Row) => row.id === result.id);
    if (matching) setTablePayment(matching);
    void reloadTables();
  }
  async function pay(d: Row) {
    if (paying.current) return;
    paying.current = true;
    setBusy(true);
    setPayError('');
    try {
      const queuePayment = !window.__posmivoNative?.offline && webOffline;
      if (queuePayment && (tablePayment || pending || (!starter && orderType !== 'takeaway') || !has('offline_sales') ||
        !['cash', 'qris_static', 'edc'].includes(d.method) || (d.splitMode && d.splitMode !== 'full')))
        throw new Error('Pembayaran ini memerlukan koneksi. Saat offline, web hanya dapat mencatat pembayaran penuh untuk pesanan bawa pulang baru.');
      if (!navigator.onLine && window.__posmivoNative?.offline && !nativeOfflineReady())
        throw new Error('Sambungkan internet untuk menyiapkan pembayaran offline.');
      if (pending?.path) {
        // Resume the exact split-payment request after a lost response/restart.
        const attempt = pending;
        const result = await api(
          attempt.path,
          'POST',
          attempt.body,
          attempt.key,
        );
        if (attempt.clearDraft) localStorage.removeItem(draftStorage);
        localStorage.removeItem(pendingStorage);
        setPending(null);
        if (attempt.clearDraft) clearOpenOrderDraft();
        if (attempt.kind === 'order') {
          setTablePayment(null);
          setQuote(null);
          if (attempt.openPayment) {
            await openAppendedBillPayment(result.id);
          } else {
            setCheckout(false);
            notify(
              'Pesanan tersimpan. Buka tagihan aktif untuk membayar.',
              'success',
            );
          }
          changed();
          return;
        }
        if (result.status === 'open') {
          const order = tablePayment ?? tableOrdersRef.current.find((row) => row.id === result.id);
          if (order) {
            setQuote({
              subtotal: Number(order.subtotal),
              discountTotal: Number(order.discount_total),
              serviceTotal: Number(order.service_total),
              taxTotal: Number(order.tax_total),
              grandTotal: Number(order.grand_total),
            });
            await refreshAfterPartial(order, result, attempt.body.splitItems);
          } else {
            setCheckout(false);
            void reloadTables();
          }
          notify(
            `Pembayaran ${rupiah(result.paidAmount)} tercatat. Sisa tagihan ${rupiah(result.remainingTotal)}.`,
            'success',
          );
        } else {
          paymentFeedback(result);
          setTablePayment(null);
          setQuote(null);
          setCheckout(false);
        }
        changed();
        return;
      }
      if (!tablePayment && !pending && appendBill && orderType === 'takeaway')
        throw new Error('Buka kembali Periksa & bayar untuk memuat total tagihan yang dipilih.');
      if (tablePayment) {
        const deviceId = await registerDevice();
        const result = await submitDurableAttempt(
          `/table-orders/${tablePayment.id}/pay`,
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
          await refreshAfterPartial(tablePayment, result, d.splitItems);
          notify(
            `Pembayaran sebagian ${rupiah(result.paidAmount)} tercatat.${result.syncPending ? ' Disimpan di tablet; menunggu sinkronisasi.' : ''}${
              result.change ? ` Kembalian ${rupiah(result.change)}.` : ''
            } Sisa tagihan ${rupiah(result.remainingTotal)}.`,
            'success',
            has('receipts')
              ? {
                  label: 'Lihat struk pembayaran',
                  href: buildPrintUrl(result.id, 'customer', {
                    paymentId: result.paymentId,
                  }),
                }
              : undefined,
          );
          changed();
          return;
        }
        paymentFeedback(result, d.method);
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
        const opened = await submitDurableAttempt(
          '/table-orders',
          {
            items,
            discount,
            ...discountSnapshot,
            orderType,
            tableNumber,
            guestCount,
            customerName,
            note,
            deviceId,
          },
          true,
          'order',
        );
        clearOpenOrderDraft();
        setTablePayment(opened);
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
              .filter((selection) => selection !== null)
          : undefined;
        const result = await submitDurableAttempt(
          `/table-orders/${opened.id}/pay`,
          {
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
            ...(mappedSplitItems?.length
              ? { splitItems: mappedSplitItems }
              : {}),
          },
          true,
        );
        clearOpenOrderDraft();
        await refreshAfterPartial(opened, result, mappedSplitItems);
        notify(
          `Pembayaran sebagian ${rupiah(result.paidAmount)} tercatat.${result.syncPending ? ' Disimpan di tablet; menunggu sinkronisasi.' : ''}${
            result.change ? ` Kembalian ${rupiah(result.change)}.` : ''
          } Sisa tagihan ${rupiah(result.remainingTotal)}.`,
          'success',
          has('receipts')
            ? {
                label: 'Lihat struk pembayaran',
                href: buildPrintUrl(result.id, 'customer', {
                  paymentId: result.paymentId,
                }),
              }
            : undefined,
        );
        changed();
        return;
      }
      let current = pending;
      if (!current) {
        if (queuePayment && salesAccessEnded(me.user.subscription?.activeUntil, Date.now()))
          throw new Error(salesAccessEndedMessage);
        const shiftId = queuePayment && has('shifts')
          ? shiftData?.shifts?.find((shift: Row) => !shift.closed_at)?.id
          : undefined;
        if (queuePayment && has('shifts') && !shiftId)
          throw new Error('Tidak ada shift aktif yang tersimpan. Sambungkan internet dan buka shift.');
        if (queuePayment && d.method === 'edc' && !String(d.reference ?? '').trim())
          throw new Error('Masukkan nomor referensi dari mesin EDC untuk pembayaran offline.');
        const deviceId = queuePayment ? localDeviceId() : await registerDevice();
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
            ...(queuePayment ? { offlineShiftId: shiftId ?? null } : {}),
          },
        };
        if (queuePayment) {
          queueOpenOrder(offlineKey, current.body, current.key, 'paid_sale');
          localStorage.removeItem(draftStorage);
          refreshOfflineQueue();
        } else {
          localStorage.setItem(pendingStorage, JSON.stringify(current));
          setPending(current);
        }
      }
      const result = queuePayment
        ? {
            syncPending: true,
            webSyncPending: true,
            change: d.method === 'cash' ? current.body.tendered - current.body.expectedTotal : 0,
          }
        : await api('/sales', 'POST', current.body, current.key);
      paymentFeedback(result, current.body.method);
      clearOpenOrderDraft();
      setQuote(null);
      setCheckout(false);
      setPending(null);
      localStorage.removeItem(pendingStorage);
      changed();
    } catch (e) {
      setPayError((e as Error).message);
      if ([400, 403, 404, 409, 422].includes((e as Row).status)) {
        setPending(null);
        localStorage.removeItem(pendingStorage);
      }
    } finally {
      paying.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      {!isPhone && (
        <h1 className="srOnly">
          {isWaiter ? 'Pesanan baru' : 'Kasir: pesanan baru'}
        </h1>
      )}
      <ErrorLine error={error || message} />
      <ErrorLine error={draftError} />
      <ErrorLine error={tableError} />
      {offlineQueue.total > 0 && (
        <Notice
          tone={offlineQueue.conflict || offlineQueue.failed ? 'error' : 'info'}
        >
          <strong>
            {offlineQueue.conflict || offlineQueue.failed
              ? 'Ada transaksi yang perlu ditinjau'
              : `${offlineQueue.pending} transaksi tersimpan di perangkat`}
          </strong>
          <p>
            {offlineQueue.conflict || offlineQueue.failed
              ? 'Periksa alasan di bawah sebelum mencoba lagi. Jangan catat ulang pembayaran yang sudah diterima.'
              : 'Transaksi dikirim otomatis saat koneksi kembali.'}
          </p>
          <div className="offlineQueueItems">
            {queuedOrders.map((item) => {
              const body = item.body as {
                items?: unknown[];
                orderType?: string;
                tableNumber?: string;
                expectedTotal?: number;
                method?: string;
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
                      {item.kind === 'paid_sale'
                        ? `${paymentLabels[body.method ?? ''] ?? 'Pembayaran'} · ${rupiah(body.expectedTotal ?? 0)}`
                        : `${itemCount} menu`} · {date(item.createdAt)}
                    </p>
                    {item.lastError && <p>{item.lastError}</p>}
                  </div>
                  <div className="offlineQueueActions">
                    {online && item.syncStatus === 'pending' && (
                      <Button
                        variant="outline"
                        type="button"
                        onClick={() => void syncOfflineQueue()}
                      >
                        Kirim
                      </Button>
                    )}
                    {online && needsReview && (
                      <Button
                        variant="outline"
                        type="button"
                        onClick={() => retryQueuedOrder(item.id)}
                      >
                        Coba lagi
                      </Button>
                    )}
                    {needsReview && item.kind === 'open_order' && (
                      <Button
                        variant="outline"
                        type="button"
                        onClick={() => discardQueuedOrder(item.id)}
                      >
                        Hapus
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {online && offlineQueue.failed + offlineQueue.conflict > 1 && (
            <Button variant="outline" type="button" onClick={retryQueuedOrders}>
              Coba ulang semua yang ditinjau
            </Button>
          )}
          {online && offlineQueue.pending > 1 && (
            <Button variant="outline" type="button" onClick={() => void syncOfflineQueue()}>
              Kirim semua pesanan menunggu
            </Button>
          )}
        </Notice>
      )}
      <div className={`posLayout ${billStyles.workspace}`}>
        <div
          className={billStyles.browse}
          inert={!isWideCashier && cartSheetOpen ? true : undefined}
        >
          <header className="topbar cashierTopbar desktopTabletTopbar">
            <div className="topbarStart">
              {openNavigation && (
                <button
                  type="button"
                  className="navigationToggle"
                  aria-label="Buka menu"
                  aria-controls="drawer-navigation"
                  aria-expanded={Boolean(navigationExpanded)}
                  onClick={openNavigation}
                >
                  <Menu aria-hidden="true" />
                </button>
              )}
              <span className="mobileCashierTitle cashierTopbarTitle">
                {isWaiter ? 'Pesanan baru' : 'Kasir'}
              </span>
              {me.outlets.length > 1 && (
                <Button variant="outline" leadingIcon={<ArrowLeftRight size={16} />} onClick={openOutletPicker}
                  aria-label={`${tx('shell.switchOutlet', 'Ganti outlet')}: ${currentOutletName}`}>
                  {currentOutletName}
                </Button>
              )}
              <div className="cashierClockGroup">
                <TopbarClock showTime withSeparator iconPosition="left" />
              </div>
            </div>
            <div className="topbarMeta">
              <ConnectionStatus
                online={online}
                queue={offlineQueue}
              />
              {themeControl}
              {notificationsControl}
              {shiftControl}
            </div>
          </header>
          {browseArea === 'bills' && (
            <div className="cashierControlBar">
              <button
                type="button"
                ref={!isPhone ? menuTab : undefined}
                className="cashierBackToMenuBtn"
                onClick={() => setBrowseArea('menu')}
              >
                <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
                <span>Kembali ke daftar menu</span>
              </button>
            </div>
          )}
          {isPhone && isActive && (
            <MobileTopBarPortal active>
              <MobileTopAppBar
                variant="main"
                title={
                  isWaiter
                    ? tx('shell.navWaiterOrder', 'Pesanan baru')
                    : tx('shell.navCashier', 'Kasir')
                }
                subtitle={
                  browseArea === 'menu' ? (
                    <>
                      {visibleProducts.length} menu
                      <span className="mtaSubtitleOutlet">
                        {' '}
                        · {currentOutletName}
                      </span>
                    </>
                  ) : (
                    <>
                      {tableData
                        ? `${tableData.orders.length} tagihan aktif`
                        : 'Memuat tagihan'}
                      <span className="mtaSubtitleOutlet">
                        {' '}
                        · {currentOutletName}
                      </span>
                    </>
                  )
                }
                trailing={
                  browseArea === 'menu' ? (
                    <>
                      {me.outlets.length > 1 && (
                        <MobileTopAppBarAction icon={<ArrowLeftRight size={18} />} label={`${tx('shell.switchOutlet', 'Ganti outlet')}: ${currentOutletName}`} onClick={() => openOutletPicker?.()} />
                      )}
                      <MobileTopAppBarAction
                        icon={
                          <Search size={18} strokeWidth={2.1} aria-hidden="true" />
                        }
                        label="Cari produk kasir"
                        active={Boolean(search.trim())}
                        onClick={() => setMobileSearchOpen(true)}
                      />
                      <MobileTopAppBarAction
                        icon={
                          <SlidersHorizontal
                            size={18}
                            strokeWidth={2.1}
                            aria-hidden="true"
                          />
                        }
                        label="Urutkan & filter produk"
                        badgeCount={sortOrder !== 'default' ? 1 : 0}
                        active={sortOrder !== 'default'}
                        onClick={() => {
                          setDraftCategory(category);
                          setDraftSortOrder(sortOrder);
                          setMobileCategorySheetOpen(true);
                        }}
                      />
                    </>
                  ) : (
                    <>
                      {notificationsControl}
                      {has('shifts') && can('sales.create') && (
                        <MobileTopAppBarAction
                          icon={<Power size={18} strokeWidth={2.1} aria-hidden="true" />}
                          label="Kelola shift kasir"
                          onClick={() => openShiftModal?.('auto')}
                        />
                      )}
                    </>
                  )
                }
                secondaryContent={!starter && (
                  <div
                    className={`mtaSegmentedBar ${billStyles.switcher}`}
                    role="group"
                    aria-label="Tampilan kasir"
                  >
                    <button
                      type="button"
                      ref={isPhone ? menuTab : undefined}
                      aria-pressed={browseArea === 'menu'}
                      onClick={() => setBrowseArea('menu')}
                    >
                      Daftar menu
                    </button>
                    <button
                      type="button"
                      aria-pressed={browseArea === 'bills'}
                      onClick={() => setBrowseArea('bills')}
                    >
                      Tagihan aktif{' '}
                      <span className={billStyles.count}>
                        {tableData ? tableData.orders.length : '…'}
                      </span>
                    </button>
                  </div>
                )}
              />
            </MobileTopBarPortal>
          )}
          {isPhone && browseArea === 'menu' && (
            <MobileActiveFilterStrip
              searchValue={search}
              onClearSearch={() => setSearch('')}
              summaries={[
                ...(sortOrder !== 'default'
                  ? [
                      {
                        id: 'sort',
                        label:
                          sortOrder === 'price_asc'
                            ? 'Termurah dulu'
                            : 'Termahal dulu',
                        onRemove: () => setSortOrder('default'),
                      },
                    ]
                  : []),
              ]}
              onResetAll={() => {
                setSearch('');
                setSortOrder('default');
              }}
            />
          )}
          <section
            ref={catalogPanel}
            tabIndex={-1}
            className="catalogPane"
            aria-label="Katalog kasir"
            hidden={browseArea !== 'menu'}
          >
            {!starter && !isPhone && browseArea === 'menu' && (
              <CashierActiveBills
                orders={tableData?.orders ?? []}
                onOpen={setTrackDetailOrder}
                onViewAll={() => setBrowseArea('bills')}
              />
            )}
            <div className="cashierControlBar cashierSearchRow">
              <div className="catalogSearch cashierTopSearch">
                <Search
                  className="catalogSearchIcon"
                  size={18}
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <input
                  ref={cashierSearchRef}
                  type="search"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                  aria-label="Cari produk kasir"
                  placeholder="Cari menu yang ingin dipesan…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && search) {
                      e.preventDefault();
                      setSearch('');
                    }
                  }}
                />
                {search && (
                  <button
                    type="button"
                    className="catalogSearchClear"
                    aria-label="Hapus pencarian"
                    onClick={() => {
                      setSearch('');
                      cashierSearchRef.current?.focus();
                    }}
                  >
                    <X size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <div className="categoryNavigation">
              <div
                ref={categoryList}
                className="categoryTiles"
                role="group"
                aria-label="Kategori menu"
              >
                <button
                  type="button"
                  className={`categoryCardBtn${!category ? ' selected' : ''}`}
                  aria-pressed={!category}
                  onClick={(event) => {
                    setCategory('');
                    event.currentTarget.scrollIntoView({
                      block: 'nearest',
                      inline: 'nearest',
                    });
                  }}
                >
                  <span className="categoryCardName">Semua menu</span>
                  <small className="categoryCardCount">
                    {number(activeProducts.length)} menu
                  </small>
                </button>
                <button
                  type="button"
                  className={`categoryCardBtn categoryFavBtn${category === FAVORITES_CATEGORY ? ' selected' : ''}`}
                  aria-pressed={category === FAVORITES_CATEGORY}
                  onClick={(event) => {
                    setCategory(FAVORITES_CATEGORY);
                    event.currentTarget.scrollIntoView({
                      block: 'nearest',
                      inline: 'nearest',
                    });
                  }}
                >
                  <span className="categoryCardName categoryFavName">
                    <Star size={14} strokeWidth={2.1} aria-hidden="true" />
                    <span>Favorit</span>
                  </span>
                  <small className="categoryCardCount">
                    {number(favoriteCount)} menu
                  </small>
                </button>
                {data?.categories.map((c: Row) => {
                  const categoryCount = activeProducts.filter(
                    (p: Row) => p.category_id === c.id,
                  ).length;
                  return (
                    <button
                      type="button"
                      key={c.id}
                      className={`categoryCardBtn${category === c.id ? ' selected' : ''}`}
                      aria-pressed={category === c.id}
                      onClick={(event) => {
                        setCategory(c.id);
                        event.currentTarget.scrollIntoView({
                          block: 'nearest',
                          inline: 'nearest',
                        });
                      }}
                    >
                      <span className="categoryCardName">{c.name}</span>
                      <small className="categoryCardCount">
                        {number(categoryCount)} menu
                      </small>
                    </button>
                  );
                })}
              </div>
            </div>
            {!data && !error && (
              <p className="loadingState" role="status">
                Memuat menu yang siap dijual…
              </p>
            )}
            <div className={`productGrid ${productCardStyles.grid}`}>
              {visibleProducts.map((p: Row, index: number) => {
                const inCartQty = cart
                  .filter((line) => line.product.id === p.id)
                  .reduce((sumQty, line) => sumQty + line.quantity, 0);
                const isFav = favoriteSet.has(String(p.id));
                // Habis: tetap bisa dijual bila pemilik mengizinkan stok negatif (server memakai aturan yang sama).
                const soldOut = Boolean(p.sold_out);
                return (
                  <article
                    className={`product ${productCardStyles.card}`}
                    data-card-tone={tagFor(p.category_id)}
                    data-sold-out={soldOut ? 'true' : undefined}
                    data-in-cart={inCartQty > 0 ? 'true' : undefined}
                    data-favorite={isFav ? 'true' : undefined}
                    key={p.id}
                  >
                    <button
                      type="button"
                      className={productCardStyles.cardTrigger}
                      disabled={!!pending || (soldOut && !me.organization.settings.allowNegativeStock)}
                      onClick={() =>
                        p.options.length || p.temperature_variants
                          ? (setOptionTemperature(''), setOptionProduct(p))
                          : add(p)
                      }
                    >
                      <span className="sr-only">Tambah </span>
                      <span className={productCardStyles.cardTopRow}>
                        <span className={productCardStyles.category}>
                          {data?.categories.find((c: Row) => c.id === p.category_id)
                            ?.name ?? 'Menu'}
                        </span>
                        {soldOut && <span className={productCardStyles.soldOutPill}>Habis</span>}
                        {inCartQty > 0 && (
                          <span
                            className={productCardStyles.inCartPill}
                            aria-label={`${inCartQty} di keranjang`}
                          >
                            {inCartQty}×
                          </span>
                        )}
                      </span>
                      <span className={productCardStyles.media} aria-hidden="true">
                        <ProductImage
                          className={productCardStyles.image}
                          name={p.name}
                          imageUrl={resolveProductImage(p.name, p.image_url)}
                          eager={index < 24}
                        />
                      </span>
                      <strong className={productCardStyles.name}>{p.name}</strong>
                      <span className={productCardStyles.footer}>
                        <span className={productCardStyles.price}>
                          {p.temperature_variants
                            ? `Mulai ${rupiah(Math.min(Number(p.temperature_variants.hot.price), Number(p.temperature_variants.ice.price)))}`
                            : rupiah(p.price)}
                        </span>
                        <span className={productCardStyles.add} aria-hidden="true">
                          <Plus size={18} strokeWidth={2.2} />
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className={productCardStyles.favBtn}
                      aria-pressed={isFav}
                      aria-label={
                        isFav
                          ? `Hapus ${p.name} dari favorit`
                          : `Simpan ${p.name} ke favorit`
                      }
                      title={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                      onClick={() => toggleFavorite(String(p.id))}
                    >
                      <Star size={14} strokeWidth={2.1} aria-hidden="true" />
                    </button>
                  </article>
                );
              })}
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
                  !activeProducts.length
                    ? 'Belum ada menu siap dijual'
                    : category === FAVORITES_CATEGORY && !search.trim()
                      ? 'Belum ada menu favorit'
                      : 'Menu tidak ditemukan'
                }
              >
                {!activeProducts.length
                  ? 'Yuk, atur dulu produk dan resepnya di menu Menu & resep!'
                  : category === FAVORITES_CATEGORY && !search.trim()
                    ? 'Ketuk ikon bintang di kartu menu untuk menandai menu andalanmu.'
                    : 'Coba cari pakai kata kunci lain atau cek kategori sebelah, ya.'}
              </Empty>
            )}
          </section>
          {browseArea === 'bills' && (
            <OpenBills
              orders={tableData?.orders ?? []}
              loading={!tableData && !tableError}
              error={tableError}
              editingDisabled={busy || !!pending}
              onRemoveItem={can('sales.create') && online ? (order, item, close) => {
                const name = item.product_name_snapshot ?? item.name;
                confirm({
                  title: `Hapus ${name}?`,
                  description: order.items.length === 1
                    ? 'Ini item terakhir. Jika dihapus, tagihan akan dibatalkan.'
                    : 'Item akan dihapus dan total tagihan dihitung ulang. Jika tiket sudah dicetak, beri tahu bar atau dapur.',
                  actionLabel: 'Hapus item',
                  successMessage: `${name} dihapus dari tagihan.`,
                  action: async () => {
                    await api(`/table-orders/${order.id}/items/${item.id}`, 'DELETE');
                    close();
                    changed();
                    void reloadTables();
                  },
                });
              } : undefined}
              onBrowse={() => {
                setBrowseArea('menu');
                menuTab.current?.focus();
              }}
              renderActions={(order, onOpenDetail) => {
                return (
                  <>
                    <button
                      type="button"
                      className={billStyles.detailAction}
                      onClick={onOpenDetail}
                    >
                      Detail
                    </button>
                    {can('sales.create') && (
                      <Button
                        className={billStyles.payAction}
                        type="button"
                        disabled={busy || !!pending}
                        onClick={() => payTable(order)}
                      >
                        Bayar
                      </Button>
                    )}
                  </>
                );
              }}
              renderDetailActions={(order, onClose) => {
                const paidAmt = Number(order.paid_total ?? 0);
                const billName = order.table_number
                  ? `Meja ${order.table_number}`
                  : order.order_number;
                const canDiscount =
                  can('sales.discount') && can('sales.create');
                const canPrint = has('receipts') && can('sales.create');
                const canCancel = can('sales.create') && paidAmt === 0;
                const printTargets: readonly PrintTarget[] =
                  order.printTargets ?? ['customer'];
                const hasOverflow = canDiscount || canPrint || canCancel;
                return (
                  <>
                    {hasOverflow && (
                      <div className={billStyles.overflowAction}>
                        <ActionMenu label="Lainnya" context={billName}>
                          {canDiscount && (
                            <button
                              type="button"
                              disabled={busy || !!pending}
                              onClick={() => {
                                onClose();
                                setDiscountOrder(order);
                              }}
                            >
                              {Number(order.discount_total) > 0
                                ? 'Ubah diskon'
                                : 'Diskon'}
                            </button>
                          )}
                          {canPrint &&
                            printTargets.map((target) => (
                              <button
                                key={target}
                                type="button"
                                disabled={directPrintBusy}
                                onClick={() =>
                                  void sendDirectPrint(order.id, target)
                                }
                              >
                                Cetak{' '}
                                {target === 'customer'
                                  ? 'struk / tagihan'
                                  : printTargetLabels[target].toLowerCase()}
                              </button>
                            ))}
                          {canCancel && (
                            <Button
                              variant="destructive"
                              type="button"
                              disabled={busy || !!pending}
                              onClick={() => {
                                onClose();
                                confirm({
                                  title: `Batalkan tagihan ${billName}?`,
                                  description:
                                    'Semua pesanan dalam tagihan ini akan dibatalkan.',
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
                                });
                              }}
                            >
                              Batalkan tagihan
                            </Button>
                          )}
                        </ActionMenu>
                      </div>
                    )}
                    <div className={billStyles.primaryActionGroup}>
                      {(order.order_type === 'dine_in' || order.order_type === 'takeaway') && (
                        <button
                          type="button"
                          className={billStyles.addAction}
                          disabled={busy || !!pending}
                          onClick={() => {
                            onClose();
                            setBrowseArea('menu');
                            menuTab.current?.focus();
                            startAddingTo(order);
                          }}
                        >
                          Tambah menu
                        </button>
                      )}
                      {can('sales.create') && (
                        <Button
                          className={billStyles.payAction}
                          type="button"
                          disabled={busy || !!pending}
                          onClick={() => {
                            onClose();
                            payTable(order);
                          }}
                        >
                          Bayar
                        </Button>
                      )}
                    </div>
                  </>
                );
              }}
            />
          )}
        </div>
        {!isWideCashier && cartSheetOpen && (
          <div
            className="cartSheetBackdrop"
            aria-hidden="true"
            onClick={() => setCartSheetOpen(false)}
          />
        )}
        <aside
          ref={cartPanel}
          id="cashier-cart"
          tabIndex={-1}
          className="cart"
          data-cart-open={isWideCashier || cartSheetOpen ? 'true' : 'false'}
          inert={!isWideCashier && !cartSheetOpen ? true : undefined}
          role={!isWideCashier && cartSheetOpen ? 'dialog' : undefined}
          aria-modal={!isWideCashier && cartSheetOpen ? true : undefined}
          aria-label="Pesanan saat ini"
        >
          {!isWideCashier && cartSheetOpen && (
            <button
              type="button"
              className="cartExternalCloseBtn"
              aria-label="Tutup keranjang"
              onClick={() => setCartSheetOpen(false)}
            >
              <X size={20} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
          <div className="cartSheetHandle" aria-hidden="true" />
          <div className="cartHeader">
            <button
              type="button"
              className={`cartReceiptButton${cart.length > 0 ? ' hasItems' : ''}`}
              aria-label="Lihat tagihan aktif"
              title="Tagihan aktif"
              onClick={() => setBrowseArea(browseArea === 'bills' ? 'menu' : 'bills')}
            >
              <ReceiptText size={17} strokeWidth={1.85} aria-hidden="true" />
              {cart.length > 0 && <span className="cartReceiptDot" aria-hidden="true" />}
            </button>
            <div className="cartHeaderIdentity">
              <h2>
                {customerName.trim() ||
                  (tableNumber ? `Meja ${tableNumber}` : appendBill?.label ?? 'Pesanan baru')}
              </h2>
              <small>
                {customerName.trim() && tableNumber
                  ? `Meja ${tableNumber} · ${guestCount} tamu · ${cart.reduce((n, c) => n + c.quantity, 0)} item`
                  : tableNumber
                    ? `${guestCount} tamu · ${cart.reduce((n, c) => n + c.quantity, 0)} item`
                    : `${cart.reduce((n, c) => n + c.quantity, 0)} item`}
                {note.trim() ? ` · ${note.trim()}` : ''}
                {appendBill ? ' · menambah ke tagihan terbuka' : ''}
              </small>
            </div>
            <button
              type="button"
              className={`cartEditCustomer${customerName || note ? ' active' : ''}`}
              aria-label="Pelanggan & catatan"
              title="Pelanggan & catatan"
              aria-haspopup="dialog"
              disabled={!!pending}
              onClick={() => setOrderDetailsOpen(true)}
            >
              <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="cartSheetCloseBtn"
              aria-label="Tutup keranjang"
              onClick={() => setCartSheetOpen(false)}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
          <div
            className={`cartPickers${!starter && orderType === 'dine_in' ? ' isDineIn' : ' singlePicker'}`}
          >
            <OrderTypePicker
              value={orderType}
              disabled={!!pending}
              allowDelivery={!starter && !isWaiter}
              onChange={(value) => {
                setOrderType(value);
                if (value !== 'dine_in') setTableNumber('');
                if (value !== 'takeaway') setAppendBill(null);
              }}
            />
            {!starter && orderType === 'dine_in' && (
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
          </div>
          <div
            className="cartLines"
            role="region"
            aria-label="Daftar menu dalam pesanan"
            tabIndex={0}
          >
            {!cart.length ? (
              <div className="cartEmptyState">
                <span className="cartEmptyGlyph" aria-hidden="true">
                  <ShoppingBag size={20} strokeWidth={1.75} />
                </span>
                <p>Belum ada menu dipilih</p>
                <small>Ketuk menu di sebelah untuk mulai pesanan.</small>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {cart.map((c) => {
                  const unitPrice =
                    Number(c.product.price) +
                    c.options.reduce(
                      (sum: number, o: Row) => sum + Number(o.price),
                      0,
                    );
                  return (
                    <motion.div
                      className="cartLine"
                      key={c.key}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{
                        duration: 0.18,
                        ease: [0.22, 0.61, 0.36, 1],
                      }}
                    >
                      <span className="cartThumbWell">
                        <ProductImage
                          className="cartThumbnail"
                          name={c.product.name}
                          imageUrl={resolveProductImage(
                            c.product.name,
                            c.product.image_url,
                          )}
                        />
                      </span>
                      <div className="cartLineInfo">
                        <div className="cartLineTitle">
                          <strong>{c.product.name}</strong>
                          <strong>{rupiah(unitPrice * c.quantity)}</strong>
                        </div>
                        <small>{rupiah(unitPrice)}</small>
                        {c.options.length > 0 && (
                          <small>
                            {c.options.map((o: Row) => o.name).join(', ')}
                          </small>
                        )}
                        {c.note && (
                          <small className="cartItemNote">{c.note}</small>
                        )}
                        <div className="cartLineActions">
                          <button
                            className={`itemNoteButton${c.note ? ' hasNote' : ''}`}
                            aria-label={`Catatan ${c.product.name}`}
                            title={c.note ? `Catatan: ${c.note}` : 'Tambah catatan'}
                            disabled={!!pending || busy}
                            onClick={() => setNoteItem(c)}
                          >
                            <Pencil size={14} strokeWidth={1.9} aria-hidden="true" />
                          </button>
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
                              <Minus
                                size={15}
                                strokeWidth={2}
                                aria-hidden="true"
                              />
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
                              <Plus
                                size={15}
                                strokeWidth={2}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
          {cart.length > 0 && (
            <div ref={cartCheckoutRef} className="cartCheckout">
              <div className="totalLine cartSubLine">
                <span>Subtotal</span>
                <span>{rupiah(subtotal)}</span>
              </div>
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
              <div className="totalLine totalSummaryLine">
                <span className="subtotalCaption">
                  <strong>Total</strong>
                  <small>Sebelum pajak &amp; layanan</small>
                </span>
                <strong>{rupiah(Math.max(0, subtotal - discount))}</strong>
              </div>
              <div className="cartUtilityActions">
                {can('sales.discount') && (
                  <button
                    type="button"
                    className={`orderDetailsTrigger promoPill${discount > 0 ? ' active' : ''}`}
                    aria-haspopup="dialog"
                    onClick={() => setDiscountOpen(true)}
                  >
                    <span>
                      {discount > 0 ? 'Promo terpasang' : 'Tambah promo'}
                    </span>
                    <span className="promoPillIcon" aria-hidden="true">
                      <Tag size={14} strokeWidth={1.9} />
                    </span>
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
                    <Button
                      type="button"
                      onClick={() => setOrderDetailsOpen(false)}
                    >
                      Selesai
                    </Button>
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
                    discountError={discountError}
                    presets={discountPresets}
                    categories={data?.categories ?? []}
                    cartLines={cartDiscountLines}
                    selectedPresetId={activePresetId}
                    isAutoApplied={Boolean(autoPresetMatch)}
                    onPresetSelect={selectDiscountPreset}
                    onClearDiscount={clearDiscount}
                  />
                  <div className="formFooter">
                    <Button
                      type="button"
                      onClick={() => setDiscountOpen(false)}
                    >
                      Terapkan diskon
                    </Button>
                  </div>
                </Modal>
              )}
              <div className="cartCheckoutActions">
                {!starter && !pending && !isWaiter && orderType === 'takeaway' && (
                  <Button
                    fullWidth
                    type="button"
                    variant="outline"
                    disabled={busy || !!discountError}
                    onClick={() => void saveOpenOrder()}
                  >
                    {appendBill ? 'Tambahkan ke tagihan' : 'Simpan tagihan bawa pulang'}
                  </Button>
                )}
                <Button
                  fullWidth
                  type="button"
                  disabled={busy || !cart.length || !!discountError}
                  onClick={() =>
                    pending
                      ? setCheckout(true)
                      : !starter && (isWaiter || orderType === 'dine_in')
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
                        : !starter && orderType === 'dine_in'
                          ? 'Simpan ke tagihan meja'
                          : isDeliveryOrder(orderType)
                            ? 'Periksa pesanan online'
                            : 'Periksa & bayar'}
                </Button>
              </div>
            </div>
          )}
          {!cart.length && (
            <div className="cartCheckout">
              <div className="totalLine cartSubLine">
                <span>Subtotal</span>
                <span>{rupiah(0)}</span>
              </div>
              <div className="totalLine totalSummaryLine">
                <span className="subtotalCaption">
                  <strong>Total</strong>
                  <small>Sebelum pajak &amp; layanan</small>
                </span>
                <strong>{rupiah(0)}</strong>
              </div>
              {can('sales.discount') && (
                <div className="cartUtilityActions">
                  <button
                    type="button"
                    className="orderDetailsTrigger promoPill"
                    disabled
                  >
                    <span>Tambah promo</span>
                    <span className="promoPillIcon" aria-hidden="true">
                      <Tag size={14} strokeWidth={1.9} />
                    </span>
                  </button>
                </div>
              )}
              <Button fullWidth type="submit" disabled>
                Proses pesanan
              </Button>
            </div>
          )}
        </aside>
        {isActive && !isWideCashier && !cartSheetOpen && (
          <div
            className="mobileCartBar"
            role="region"
            aria-label="Ringkasan keranjang"
          >
            <div className="mobileCartBarSummary">
              <span className="mobileCartBarBadge" aria-hidden="true">
                {cart.length > 0 ? (
                  cart.reduce((n, c) => n + c.quantity, 0)
                ) : (
                  <ShoppingBag size={16} strokeWidth={2} />
                )}
              </span>
              <span className="mobileCartBarMeta">
                <strong>
                  {cart.length > 0
                    ? rupiah(Math.max(0, subtotal - discount))
                    : 'Keranjang kosong'}
                </strong>
                <small>
                  {cart.length > 0
                    ? `${cart.reduce((n, c) => n + c.quantity, 0)} item${tableNumber ? ` · Meja ${tableNumber}` : ' · Siap diproses'}`
                    : tableNumber
                      ? `Meja ${tableNumber} dipilih · Pilih menu`
                      : 'Pilih menu untuk mulai pesanan'}
                </small>
              </span>
            </div>
            <Button
              aria-expanded={cartSheetOpen}
              aria-controls="cashier-cart"
              onClick={() => {
                setCartSheetOpen(true);
                requestAnimationFrame(() =>
                  cartPanel.current?.focus({ preventScroll: true }),
                );
              }}
            >
              {cart.length > 0 ? 'Lihat keranjang' : 'Keranjang'}
            </Button>
          </div>
        )}
      </div>
      {trackDetailOrder && (() => {
        const order = trackDetailOrder;
        const items = (Array.isArray(order.items) ? order.items : []) as Row[];
        const paidAmt = Number(order.paid_total ?? 0);
        const remainingAmt = Math.max(0, Number(order.grand_total ?? 0) - paidAmt);
        const title = order.table_number
          ? `Meja ${order.table_number}${order.customer_name ? ` · ${order.customer_name}` : ''}`
          : order.customer_name || order.order_number || 'Detail tagihan';
        return (
          <Modal
            title={title}
            onClose={() => setTrackDetailOrder(null)}
          >
            <div className="trackDetailMeta">
              <div className="trackDetailMetaRow">
                <span>Nomor pesanan</span>
                <strong>#{order.order_number}</strong>
              </div>
              <div className="trackDetailMetaRow">
                <span>Tipe pesanan</span>
                <strong>
                  {order.table_number
                    ? `${orderTypeLabel(order.order_type)} · Meja ${order.table_number}${order.guest_count ? ` (${order.guest_count} tamu)` : ''}`
                    : orderTypeLabel(order.order_type)}
                </strong>
              </div>
              <div className="trackDetailMetaRow">
                <span>Status</span>
                <span>{badge(order.fulfillment || order.status)}</span>
              </div>
              <div className="trackDetailMetaRow">
                <span>Waktu</span>
                <span>{date(order.created_at)}</span>
              </div>
            </div>
            <div className="trackDetailItems" role="list" aria-label="Daftar item tagihan">
              {items.length > 0 ? (
                items.map((item, idx) => (
                  <div key={item.id ?? idx} className="trackDetailItemRow" role="listitem">
                    <span className="trackDetailItemQty">{Number(item.quantity)}×</span>
                    <div className="trackDetailItemBody">
                      <strong>{item.product_name_snapshot ?? item.name}</strong>
                      {item.note && <small>{item.note}</small>}
                    </div>
                    <span className="trackDetailItemPrice">
                      {rupiah(
                        Number(
                          item.line_total ??
                            Number(item.unit_price ?? 0) * Number(item.quantity ?? 1),
                        ),
                      )}
                    </span>
                  </div>
                ))
              ) : (
                <p className="muted">Tidak ada rincian item.</p>
              )}
            </div>
            <dl className="detailTotals">
              {Number(order.discount_total ?? 0) > 0 && (
                <div>
                  <dt>Diskon</dt>
                  <dd>− {rupiah(order.discount_total)}</dd>
                </div>
              )}
              <div>
                <dt>Total tagihan</dt>
                <dd><strong>{rupiah(order.grand_total)}</strong></dd>
              </div>
              {paidAmt > 0 && (
                <div>
                  <dt>Sudah dibayar</dt>
                  <dd>{rupiah(paidAmt)}</dd>
                </div>
              )}
              {paidAmt > 0 && (
                <div>
                  <dt>Sisa tagihan</dt>
                  <dd><strong>{rupiah(remainingAmt)}</strong></dd>
                </div>
              )}
            </dl>
            <div className="formFooter">
              {order.status === 'open' &&
                ((order.order_type === 'dine_in' && order.table_number) ||
                  order.order_type === 'takeaway') && (
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    startAddingTo(order);
                    setTrackDetailOrder(null);
                    setBrowseArea('menu');
                  }}
                >
                  Tambah menu
                </Button>
              )}
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setTrackDetailOrder(null);
                  setBrowseArea('bills');
                }}
              >
                Semua tagihan
              </Button>
              {can('sales.create') && (
                <Button
                  type="button"
                  disabled={busy || !!pending}
                  onClick={() => {
                    setTrackDetailOrder(null);
                    payTable(order);
                  }}
                >
                  Bayar
                </Button>
              )}
            </div>
          </Modal>
        );
      })()}
      {optionProduct && (
        <Modal
          title="Detail menu"
          className="detailMenuModal"
          onClose={() => setOptionProduct(null)}
        >
          <div className="detailMenuHero">
            <div className="detailMenuImageWell">
              <ProductImage
                className="detailMenuImage"
                name={optionProduct.name}
                imageUrl={resolveProductImage(
                  optionProduct.name,
                  optionProduct.image_url,
                )}
              />
            </div>
            <div className="detailMenuMeta">
              <div className="detailMenuMetaHead">
                <span
                  className={`detailMenuCategory productTag ${tagFor(optionProduct.category_id)}`}
                >
                  {data?.categories.find((c: Row) => c.id === optionProduct.category_id)
                    ?.name ?? 'Menu'}
                </span>
                <button
                  type="button"
                  className={`detailMenuFavBtn${favoriteSet.has(String(optionProduct.id)) ? ' isFavorite' : ''}`}
                  aria-pressed={favoriteSet.has(String(optionProduct.id))}
                  onClick={() => toggleFavorite(String(optionProduct.id))}
                >
                  <Star size={14} strokeWidth={2.1} aria-hidden="true" />
                  <span>
                    {favoriteSet.has(String(optionProduct.id))
                      ? 'Menu favorit'
                      : 'Favoritkan'}
                  </span>
                </button>
              </div>
              <h3 className="detailMenuTitle">{optionProduct.name}</h3>
              <strong className="detailMenuPrice">
                {optionProduct.temperature_variants
                  ? rupiah(
                      optionTemperature === 'ice'
                        ? Number(optionProduct.temperature_variants.ice.price)
                        : optionTemperature === 'hot'
                          ? Number(optionProduct.temperature_variants.hot.price)
                          : Math.min(
                              Number(optionProduct.temperature_variants.hot.price),
                              Number(optionProduct.temperature_variants.ice.price),
                            ),
                    )
                  : rupiah(optionProduct.price)}
              </strong>
            </div>
          </div>
          <Form
            label="Tambah ke pesanan"
            submit={async (d) => {
              add(
                optionProduct,
                optionProduct.options.filter((o: Row) => d[o.id] === 'on'),
                optionTemperature || undefined,
              );
            }}
          >
            {optionProduct.temperature_variants && (
              <TemperatureChoices
                product={optionProduct}
                value={optionTemperature}
                onChange={setOptionTemperature}
                allowSoldOut={Boolean(me.organization.settings.allowNegativeStock)}
              />
            )}
            {optionProduct.options.length > 0 && (
              <h3>
                Tambahan <small className="muted">· opsional</small>
              </h3>
            )}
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
      {deviceLinkOpen && (
        <DeviceLink
          outletId={me.user.outletId}
          canRegister={can('settings.manage')}
          onClose={() => {
            setDeviceLinkOpen(false);
            setMessage('');
          }}
        />
      )}
      {noteItem && (
        <Modal
          title={`Catatan · ${noteItem.product.name}`}
          onClose={() => setNoteItem(null)}
        >
          <p className="muted">
            Berlaku untuk {noteItem.quantity} porsi pada baris ini.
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
      {discountOrder && (
        <TableDiscount
          order={discountOrder}
          presets={discountPresets}
          categories={data?.categories ?? []}
          onClose={() => setDiscountOrder(null)}
          onDone={(updated) => {
            setDiscountOrder(null);
            changed();
            void reloadTables();
            if (updated && tablePayment?.id === updated.id) {
              if (updated.status === 'paid') {
                setCheckout(false);
                setTablePayment(null);
                setQuote(null);
                return;
              }
              setTablePayment({ ...tablePayment, ...updated });
              setQuote({
                subtotal: Number(updated.subtotal),
                discountTotal: Number(updated.discount_total),
                serviceTotal: Number(updated.service_total),
                taxTotal: Number(updated.tax_total),
                grandTotal: Number(updated.grand_total),
              });
            }
          }}
        />
      )}
      {checkout && (
        <Modal
          title={
            pending
              ? pending.kind === 'order'
                ? 'Pesanan belum terkonfirmasi'
                : 'Pembayaran belum terkonfirmasi'
              : tablePayment
                ? tablePayment.table_number
                  ? `Bayar Meja ${tablePayment.table_number}`
                  : 'Bayar pesanan bawa pulang'
                : isDeliveryOrder(orderType)
                  ? 'Periksa pesanan online'
                  : 'Terima pembayaran'
          }
          subtitle={
            pending
              ? 'Verifikasi status tagihan sebelum mencoba lagi'
              : tablePayment
                ? tablePayment.customer_name || 'Selesaikan pembayaran tagihan aktif'
                : isDeliveryOrder(orderType)
                  ? 'Konfirmasi rincian platform dan total pesanan'
                  : 'Periksa rincian tagihan dan selesaikan transaksi'
          }
          headerVariant="transaction"
          mobileMode="fullscreen"
          dismissibleByBackdrop={false}
          locked={busy}
          className={
            pending
              ? 'paymentDialog pendingDialog'
              : isDeliveryOrder(orderType)
                ? 'paymentDialog onlineOrderDialog'
                : 'paymentDialog'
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
                ? `Hasil ${pending?.kind === 'order' ? 'pesanan' : 'pembayaran'} perlu diperiksa. ${payError} Periksa daftar pesanan sebelum menerima pembayaran lagi.`
                : payError}
            </Notice>
          )}
          {pending ? (
            <>
              <p>
                Permintaan sudah dikirim ke server, tetapi hasilnya belum dapat dipastikan karena gangguan koneksi. Jangan membuat tagihan baru atau menyerahkan kembalian sebelum status dikonfirmasi. Periksa ulang dengan nomor transaksi yang sama.
              </p>
              {pending.kind !== 'order' && (
                <p>
                  Nominal{' '}
                  {rupiah(
                    pending.body.splitAmount ?? pending.body.expectedTotal,
                  )}{' '}
                  · {paymentLabels[pending.body.method] ?? pending.body.method}
                </p>
              )}
              <Button
                fullWidth
                type="submit"
                disabled={busy}
                onClick={() => void pay({})}
              >
                {busy
                  ? 'Memeriksa…'
                  : pending.kind === 'order'
                    ? 'Periksa / kirim ulang pesanan'
                    : 'Periksa / kirim ulang pembayaran'}
              </Button>
            </>
          ) : (
            quote && (
              <div className="checkoutLayout">
                <aside
                  className="checkoutSummary"
                  aria-label="Ringkasan tagihan"
                >
                  <h3>
                    {(tablePayment?.order_type ?? orderType) === 'dine_in'
                      ? `Meja ${tablePayment?.table_number ?? tableNumber}`
                      : orderTypeLabel(tablePayment?.order_type ?? orderType)}
                  </h3>
                  {(tablePayment?.customer_name || customerName) && (
                    <p className="muted">
                      {tablePayment?.customer_name || customerName}
                    </p>
                  )}
                  <ul className="checkoutItems">
                    {(tablePayment?.items ?? cart).filter((item: Row) =>
                      Number(item.quantity) > Number(item.paid_quantity ?? 0),
                    ).map((item: Row) => (
                      <li key={item.id ?? item.key}>
                        <span>
                          {number(Number(item.quantity) - Number(item.paid_quantity ?? 0))} ×{' '}
                          {item.product_name_snapshot ?? item.product.name}
                        </span>
                        {item.note && <small>{item.note}</small>}
                      </li>
                    ))}
                  </ul>
                  <div className="receiptTotals">
                    <div>
                      <span>Subtotal</span>
                      <span>{rupiah(quote.subtotal)}</span>
                    </div>
                    <div className="checkoutDiscountRow">
                      <div className="checkoutDiscountInfo">
                        <span>Diskon</span>
                        {Number(quote.discountTotal) > 0 ? (
                          <span className="checkoutDiscountVal">
                            − {rupiah(quote.discountTotal)}
                            {tablePayment?.discount_label ? (
                              <small className="checkoutDiscountLabel">
                                {' '}
                                ({tablePayment.discount_label})
                              </small>
                            ) : null}
                          </span>
                        ) : (
                          <span className="muted">Rp 0</span>
                        )}
                      </div>
                      {can('sales.discount') && can('sales.create') && (
                          <button
                            type="button"
                            className="checkoutDiscountBtn"
                            onClick={() => {
                              if (tablePayment) {
                                setDiscountOrder(tablePayment);
                                return;
                              }
                              setCheckout(false);
                              setDiscountOpen(true);
                            }}
                          >
                            {Number(quote.discountTotal) > 0
                              ? 'Ubah diskon'
                              : '+ Pasang diskon'}
                          </button>
                        )}
                    </div>
                    {Number(quote.serviceTotal) > 0 && (
                      <div>
                        <span>Layanan</span>
                        <span>{rupiah(quote.serviceTotal)}</span>
                      </div>
                    )}
                    {Number(quote.taxTotal) > 0 && (
                      <div>
                        <span>Pajak</span>
                        <span>{rupiah(quote.taxTotal)}</span>
                      </div>
                    )}
                    <div className="grandTotal">
                      <span>Total tagihan</span>
                      <strong>{rupiah(quote.grandTotal)}</strong>
                    </div>
                    {Number(tablePayment?.paid_total) > 0 && (
                      <>
                        <div>
                          <span>Sudah dibayar</span>
                          <span>{rupiah(tablePayment!.paid_total)}</span>
                        </div>
                        <div>
                          <span>Sisa tagihan</span>
                          <strong>
                            {rupiah(
                              Number(quote.grandTotal) -
                                Number(tablePayment!.paid_total),
                            )}
                          </strong>
                        </div>
                      </>
                    )}
                  </div>
                </aside>
                {isDeliveryOrder(tablePayment?.order_type ?? orderType) ? (
                  <div className="onlineOrderConfirmation">
                    <h3>
                      Catat pesanan{' '}
                      {orderTypeLabel(tablePayment?.order_type ?? orderType)}
                    </h3>
                    <p className="muted">
                      Pastikan pesanan sudah masuk di aplikasi mitra. Harga
                      mengikuti menu biasa.
                    </p>
                    <p>
                      Dana mitra dicatat terpisah dari kas tunai laci.
                    </p>
                    <Button
                      fullWidth
                      type="submit"
                      disabled={busy}
                      onClick={() =>
                        void pay({
                          method: tablePayment?.order_type ?? orderType,
                          tendered: quote.grandTotal,
                          confirmed: 'on',
                        })
                      }
                    >
                      {busy ? 'Menyimpan…' : 'Konfirmasi & simpan pesanan'}
                    </Button>
                  </div>
                ) : (
                  <PaymentForm
                    orderId={tablePayment?.id}
                    key={
                      tablePayment
                        ? `${tablePayment.id}-${tablePayment.paid_total ?? 0}-${quote.grandTotal}`
                        : `cart-checkout-${quote.grandTotal}`
                    }
                    total={quote.grandTotal}
                    paidTotal={
                      tablePayment ? Number(tablePayment.paid_total ?? 0) : 0
                    }
                    allowSplit={!starter && !pending}
                    allowMixed={!starter}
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
                    offline={nativeOffline.ready ? !nativeOffline.online : webOffline}
                    fullOnly={!nativeOffline.ready && webOffline}
                    pay={pay}
                    busy={busy}
                  />
                )}
              </div>
            )
          )}
        </Modal>
      )}
      {isPhone && (
        <>
          <MobileSearchSheet
            open={mobileSearchOpen}
            onClose={() => setMobileSearchOpen(false)}
            value={search}
            onChange={setSearch}
            storageKey="cashier"
            label="Cari produk kasir"
            placeholder="Ketik nama menu…"
            suggestions={(data?.categories ?? [])
              .slice(0, 6)
              .map((c: Row) => String(c.name))}
            loading={!data && !error}
            error={error}
            emptyText={
              search.trim() && visibleProducts.length === 0
                ? 'Menu belum ditemukan. Coba kata kunci lain.'
                : undefined
            }
            resultSummary={
              search.trim()
                ? `${visibleProducts.length} menu cocok dengan "${search.trim()}"`
                : undefined
            }
          >
            <div className="mobileSearchPreviewGrid">
              {visibleProducts.slice(0, 8).map((p: Row) => (
                <button
                  key={p.id}
                  type="button"
                  className="mobileSearchPreviewCard"
                  disabled={!!pending}
                  onClick={() => {
                    setMobileSearchOpen(false);
                    if (p.options.length || p.temperature_variants) {
                      setOptionTemperature('');
                      setOptionProduct(p);
                    } else {
                      add(p);
                    }
                  }}
                >
                  <ProductImage
                    className="mobileSearchPreviewThumb"
                    name={p.name}
                    imageUrl={resolveProductImage(p.name, p.image_url)}
                  />
                  <strong>{p.name}</strong>
                  <span>{rupiah(effectiveProductPrice(p))}</span>
                </button>
              ))}
            </div>
          </MobileSearchSheet>
          <MobileBottomSheet
            open={mobileCategorySheetOpen}
            onClose={() => setMobileCategorySheetOpen(false)}
            title="Kategori & urutkan"
            subtitle="Pilih kategori menu dan urutan tampil di kasir"
            footer={
              <>
                <button
                  type="button"
                  className="mbsBtnSecondary"
                  disabled={!draftCategory && draftSortOrder === 'default'}
                  onClick={() => {
                    setDraftCategory('');
                    setDraftSortOrder('default');
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="mbsBtnPrimary"
                  onClick={() => {
                    setCategory(draftCategory);
                    setSortOrder(draftSortOrder);
                    setMobileCategorySheetOpen(false);
                  }}
                >
                  Terapkan
                </button>
              </>
            }
          >
            <MobileRadioFilterGroup
              title="Kategori menu"
              name="cashier-category"
              value={draftCategory}
              onChange={setDraftCategory}
              options={[
                { value: '', label: 'Semua menu' },
                {
                  value: FAVORITES_CATEGORY,
                  label: `Favorit (${number(favoriteCount)})`,
                },
                ...(data?.categories ?? []).map((c: Row) => ({
                  value: String(c.id),
                  label: String(c.name),
                })),
              ]}
            />
            <MobileRadioFilterGroup
              title="Urutkan menu"
              name="cashier-sort"
              value={draftSortOrder}
              onChange={(next) =>
                setDraftSortOrder(
                  next as 'default' | 'price_asc' | 'price_desc',
                )
              }
              options={[
                { value: 'default', label: 'Bawaan kedai (A–Z)' },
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
type OrdersTab = 'active' | 'unpaid' | 'history';
type ActiveStageFilter = 'all' | 'queued' | 'preparing' | 'ready';
type ChannelFilter = 'all' | 'dine_in' | 'takeaway';
type HistoryFilter = 'all' | 'paid' | 'served' | 'reversed';

const ORDER_PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Tunai',
  qris_static: 'QRIS',
  edc: 'EDC',
  gofood: 'GoFood',
  grabfood: 'GrabFood',
  mixed: 'Gabungan',
};

const orderTimeOnlyFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

const orderShortDayFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Jakarta',
});

function isDineInOrder(order: Row): boolean {
  return Boolean(order.table_number || order.order_type === 'dine_in');
}

function orderCustomerTitle(order: Row): string {
  const customer = String(order.customer_name ?? '').trim();
  if (customer) return customer;
  if (order.table_number) return `Meja ${order.table_number}`;
  return 'Pelanggan walk-in';
}

function orderServiceLabel(order: Row): string {
  if (order.table_number) return `Meja ${order.table_number}`;
  return orderTypeLabel(order.order_type);
}

function summarizeOrderItems(items: unknown): string {
  if (!Array.isArray(items) || items.length === 0) return '';
  const visible = items
    .slice(0, 2)
    .map((item: Row) => `${number(item.quantity ?? 1)}× ${item.name}`)
    .join(', ');
  if (items.length > 2) return `${visible} +${items.length - 2} menu lain`;
  return visible;
}

function formatOrderTime(iso: unknown): string {
  const parsed = new Date(String(iso ?? ''));
  if (Number.isNaN(parsed.getTime())) return '';
  const timeText = orderTimeOnlyFormatter.format(parsed);
  if (formatLocalDayKey(parsed) === today()) return `Hari ini, ${timeText}`;
  return `${orderShortDayFormatter.format(parsed)}, ${timeText}`;
}

function orderPaymentSubtitle(order: Row): string {
  if (order.status === 'open') return 'Belum dibayar';
  const method = ORDER_PAYMENT_METHOD_LABELS[String(order.method ?? '')] ?? '';
  if (order.status === 'paid') return method ? `Lunas · ${method}` : 'Lunas';
  if (order.status === 'refunded') {
    return method ? `Dana kembali · ${method}` : 'Dana kembali';
  }
  if (order.status === 'voided') return 'Transaksi dibatalkan';
  return '';
}

export function Orders() {
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => {
    if (!i18n) return fallback;
    const value = i18n.t(key);
    return value === key ? fallback : value;
  };
  const { notify, confirm } = useFeedback();
  const { data, error } = useData('/sales', 30_000);
  const { can, has, changed, me, goTo } = useApp();
  const canSelfOrders = can('sales.create') || can('orders.create');
  const selfOrderQueue = useData(canSelfOrders ? '/self-orders' : '', 10_000);
  const [selfOrderPay, setSelfOrderPay] = useState<{ order: Row; deviceId: string; collectionShiftId?: string; key: string } | null>(null);
  const [selfOrderReject, setSelfOrderReject] = useState<Row | null>(null);
  const [selfOrderDeviceLink, setSelfOrderDeviceLink] = useState(false);
  const [selfOrderBusy, setSelfOrderBusy] = useState(false);
  const pendingSelfOrders: Row[] = (selfOrderQueue.data?.selfOrders ?? []).filter((row: Row) => row.status === 'pending_confirmation');
  // Detail pesanan mandiri: langkah 1 cek ke pelanggan, langkah 2 bayar sekarang / nanti.
  const [selfOrderDetailId, setSelfOrderDetailId] = useState<string | null>(null);
  const [selfOrderChecked, setSelfOrderChecked] = useState(false);
  const [selfOrderError, setSelfOrderError] = useState('');
  const selfOrderDetail = pendingSelfOrders.find((row) => String(row.id) === selfOrderDetailId) ?? null;
  const canPayLater = !hasBasicSales(me.user.subscription?.package);
  const openSelfOrderDetail = (id: string) => {
    setSelfOrderDetailId(id);
    setSelfOrderChecked(false);
    setSelfOrderError('');
  };
  useEffect(() => {
    const take = () => {
      const id = sessionStorage.getItem(SELF_ORDER_OPEN_KEY);
      if (!id) return;
      sessionStorage.removeItem(SELF_ORDER_OPEN_KEY);
      openSelfOrderDetail(id);
    };
    take();
    window.addEventListener(SELF_ORDER_OPEN_EVENT, take);
    return () => window.removeEventListener(SELF_ORDER_OPEN_EVENT, take);
  }, []);
  const operational = ['staff', 'waiter'].includes(me.user.role);
  const isPhone = useIsPhoneViewport();
  const [selected, setSelected] = useState<Row | null>(null),
    [detail, setDetail] = useState<Row | null>(null),
    [detailData, setDetailData] = useState<Row | null>(null),
    [detailError, setDetailError] = useState(''),
    [message, setMessage] = useState(''),
    [ordersTab, setOrdersTab] = useState<OrdersTab>('active'),
    [stageFilter, setStageFilter] = useState<ActiveStageFilter>('all'),
    [activeChannel, setActiveChannel] = useState<ChannelFilter>('all'),
    [unpaidChannel, setUnpaidChannel] = useState<ChannelFilter>('all'),
    [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all'),
    [dateRange, setDateRange] = useState<{ from: string; to: string }>({
      from: '',
      to: '',
    }),
    [search, setSearch] = useState(''),
    [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>(
      'newest',
    ),
    [filterSheetOpen, setFilterSheetOpen] = useState(false),
    [searchSheetOpen, setSearchSheetOpen] = useState(false),
    [viewMode, setViewMode] = useState<'cards' | 'table'>('table'),
    [draftStageFilter, setDraftStageFilter] =
      useState<ActiveStageFilter>('all'),
    [draftActiveChannel, setDraftActiveChannel] =
      useState<ChannelFilter>('all'),
    [draftUnpaidChannel, setDraftUnpaidChannel] =
      useState<ChannelFilter>('all'),
    [draftHistoryFilter, setDraftHistoryFilter] =
      useState<HistoryFilter>('all'),
    [draftDateRange, setDraftDateRange] = useState(dateRange),
    [draftSortBy, setDraftSortBy] = useState<
      'newest' | 'oldest' | 'highest' | 'lowest'
    >('newest'),
    [updating, setUpdating] = useState('');

  const activeOrder = (order: Row) =>
    order.status === 'paid' ||
    (order.status === 'open' && order.order_type === 'dine_in');

  const allOrders: Row[] = data?.orders ?? [];
  const activeQueueOrders = allOrders.filter(
    (o) => activeOrder(o) && o.fulfillment !== 'served',
  );
  const unpaidOrders = allOrders.filter((o) => o.status === 'open');
  const historyOrders = allOrders.filter((o) => o.status !== 'open');

  const dineInActiveCount = activeQueueOrders.filter(isDineInOrder).length;
  const activeChannelOrders = activeQueueOrders.filter((o) =>
    activeChannel === 'all'
      ? true
      : activeChannel === 'dine_in'
        ? isDineInOrder(o)
        : !isDineInOrder(o),
  );
  const queuedCount = activeChannelOrders.filter(
    (o) => o.fulfillment === 'queued',
  ).length;
  const preparingCount = activeChannelOrders.filter(
    (o) => o.fulfillment === 'preparing',
  ).length;
  const readyCount = activeChannelOrders.filter(
    (o) => o.fulfillment === 'ready',
  ).length;

  const unpaidDineInCount = unpaidOrders.filter(isDineInOrder).length;
  const unpaidTakeawayCount = unpaidOrders.length - unpaidDineInCount;

  const hasDateFilter =
    ordersTab === 'history' &&
    !operational &&
    Boolean(dateRange.from || dateRange.to);

  const historyDateOrders = historyOrders.filter((order) => {
    if (!hasDateFilter) return true;
    const orderDay = formatLocalDayKey(order.created_at);
    if (dateRange.from && orderDay < dateRange.from) return false;
    if (dateRange.to && orderDay > dateRange.to) return false;
    return true;
  });
  const historyPaidCount = historyDateOrders.filter(
    (o) => o.status === 'paid',
  ).length;
  const historyServedCount = historyDateOrders.filter(
    (o) => o.status === 'paid' && o.fulfillment === 'served',
  ).length;
  const historyReversedCount = historyDateOrders.filter(
    (o) => o.status === 'voided' || o.status === 'refunded',
  ).length;

  const q = search.trim().toLowerCase();
  const isTabSubFiltered =
    ordersTab === 'active'
      ? stageFilter !== 'all' || activeChannel !== 'all'
      : ordersTab === 'unpaid'
        ? unpaidChannel !== 'all'
        : historyFilter !== 'all' || hasDateFilter;
  const isFiltered = isTabSubFiltered || Boolean(q) || sortBy !== 'newest';

  const tabBaseOrders: Row[] =
    ordersTab === 'active'
      ? activeChannelOrders.filter((o) =>
          stageFilter === 'all' ? true : o.fulfillment === stageFilter,
        )
      : ordersTab === 'unpaid'
        ? unpaidOrders.filter((o) =>
            unpaidChannel === 'all'
              ? true
              : unpaidChannel === 'dine_in'
                ? isDineInOrder(o)
                : !isDineInOrder(o),
          )
        : historyDateOrders.filter((o) =>
            historyFilter === 'all'
              ? true
              : historyFilter === 'paid'
                ? o.status === 'paid'
                : historyFilter === 'served'
                  ? o.status === 'paid' && o.fulfillment === 'served'
                  : o.status === 'voided' || o.status === 'refunded',
          );

  const filteredOrders: Row[] = tabBaseOrders.filter((order) => {
    if (!q) return true;
    const itemNames = Array.isArray(order.items)
      ? order.items.map((item: Row) => String(item.name ?? '')).join(' ')
      : '';
    const haystack = [
      order.order_number,
      order.customer_name,
      order.table_number ? `Meja ${order.table_number}` : '',
      order.display_name,
      orderTypeLabel(order.order_type),
      itemNames,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const visibleOrders: Row[] =
    sortBy === 'newest'
      ? filteredOrders
      : sortBy === 'oldest'
        ? [...filteredOrders].reverse()
        : [...filteredOrders].sort((a, b) =>
            sortBy === 'highest'
              ? Number(b.grand_total ?? 0) - Number(a.grand_total ?? 0)
              : Number(a.grand_total ?? 0) - Number(b.grand_total ?? 0),
          );

  const visibleUnpaidTotal =
    ordersTab === 'unpaid'
      ? visibleOrders.reduce(
          (sum, o) =>
            sum +
            Math.max(0, Number(o.grand_total ?? 0) - Number(o.paid_total ?? 0)),
          0,
        )
      : 0;

  const openNewOrderInCashier = () => {
    dispatchCashierIntent({ area: 'menu' });
    goTo('cashier');
  };

  const openBillForPayment = (order: Row) => {
    setDetail(null);
    setDetailData(null);
    dispatchCashierIntent({ area: 'bills', payOrderId: order.id });
    goTo('cashier');
  };

  const resetCurrentFilters = () => {
    if (ordersTab === 'active') {
      setStageFilter('all');
      setActiveChannel('all');
    } else if (ordersTab === 'unpaid') {
      setUnpaidChannel('all');
    } else {
      setHistoryFilter('all');
      setDateRange({ from: '', to: '' });
    }
    setSearch('');
    setSortBy('newest');
  };

  async function advanceFulfillment(o: Row) {
    if (updating === o.id) return;
    setUpdating(o.id);
    setMessage('');
    try {
      await api(`/sales/${o.id}/fulfillment`, 'POST', {
        status:
          nextFulfillmentStatus[
            o.fulfillment as Exclude<FulfillmentStatus, 'served'>
          ],
      });
      changed();
      notify(
        `${o.table_number ? `Pesanan Meja ${o.table_number}` : o.customer_name ? `Pesanan ${o.customer_name}` : 'Pesanan'} ${o.fulfillment === 'queued' ? 'sedang disiapkan.' : o.fulfillment === 'preparing' ? 'siap diambil.' : 'sudah diserahkan ke pelanggan.'}`,
      );
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setUpdating('');
    }
  }

  function cancelOpenOrder(o: Row) {
    confirm({
      title: `Batalkan pesanan ${
        o.table_number ? `Meja ${o.table_number}` : o.order_number
      }?`,
      description: 'Pesanan yang belum dibayar ini akan dibatalkan.',
      actionLabel: 'Ya, batalkan',
      successMessage: 'Pesanan berhasil dibatalkan.',
      action: async () => {
        setUpdating(o.id);
        try {
          await api(`/table-orders/${o.id}/cancel`, 'POST', {});
          changed();
          if (detail?.id === o.id) setDetail(null);
        } finally {
          setUpdating('');
        }
      },
    });
  }

  async function selfOrderDevice(payNow: boolean): Promise<{ deviceId: string; collectionShiftId?: string } | null> {
    let deviceId: string;
    let collectionShiftId: string | undefined;
    try {
      deviceId = window.__posmivoNative?.offline
        ? (await api('/devices', 'POST', {})).id
        : localStorage.getItem(webDeviceKey(me.user.outletId));
      if (!deviceId) {
        setSelfOrderDeviceLink(true);
        return null;
      }
      // Bayar nanti: shift dicek server (pelayan tidak punya akses daftar shift).
      if (payNow && has('shifts')) {
        collectionShiftId = (await api('/shifts')).shifts.find((shift: Row) => !shift.closed_at)?.id;
        if (!collectionShiftId) throw new Error('Buka shift dulu sebelum mengonfirmasi pesanan.');
      }
    } catch (error) {
      setSelfOrderError((error as Error).message);
      return null;
    }
    setSelfOrderError('');
    return { deviceId, collectionShiftId };
  }

  async function receiveSelfOrder(order: Row) {
    const ctx = await selfOrderDevice(true);
    if (!ctx) return;
    setSelfOrderDetailId(null);
    setSelfOrderPay({ order, ...ctx, key: crypto.randomUUID() });
  }

  async function payLaterSelfOrder(order: Row) {
    const ctx = await selfOrderDevice(false);
    if (!ctx) return;
    setSelfOrderBusy(true);
    try {
      await api(`/self-orders/${order.id}/confirm`, 'POST', { deviceId: ctx.deviceId, mode: 'pay_later' }, crypto.randomUUID());
      setSelfOrderDetailId(null);
      notify(`Pesanan masuk ke tagihan aktif Meja ${order.tableNumber}. Pembayaran bisa dilakukan nanti.`);
      changed();
    } catch (error) {
      setSelfOrderError((error as Error).message);
    } finally {
      setSelfOrderBusy(false);
    }
  }

  async function paySelfOrder(d: Row) {
    if (!selfOrderPay) return;
    const { order, deviceId, collectionShiftId, key } = selfOrderPay;
    const part = (d.payments as Row[] | undefined)?.[0];
    setSelfOrderBusy(true);
    try {
      const res = await api(`/self-orders/${order.id}/confirm`, 'POST', {
        deviceId,
        collectionShiftId,
        method: d.method,
        paidAmount: Number(d.tendered),
        confirmed: d.confirmed === 'on',
        ...(part?.accountId ? { accountId: part.accountId } : {}),
        ...(d.reference ? { reference: String(d.reference) } : {}),
      }, key);
      setSelfOrderPay(null);
      notify(res.change > 0 ? `Pembayaran tercatat. Kembalian ${rupiah(res.change)}.` : 'Pembayaran tercatat.');
      changed();
    } catch (error) {
      setSelfOrderError((error as Error).message);
    } finally {
      setSelfOrderBusy(false);
      changed(['/self-orders', '/notifications']);
    }
  }

  const renderPrimaryStatus = (o: Row) => {
    const primaryBadge =
      ordersTab === 'active'
        ? badge(o.fulfillment)
        : ordersTab === 'unpaid'
          ? badge('open')
          : badge(
              o.status === 'paid' && o.fulfillment === 'served'
                ? 'served'
                : o.status,
            );
    const secondaryKitchenBadge =
      ordersTab === 'unpaid' &&
      (o.fulfillment === 'preparing' || o.fulfillment === 'ready')
        ? badge(o.fulfillment)
        : null;
    const paymentLine = orderPaymentSubtitle(o);
    return (
      <div className="orderStatusClean">
        <div className="statusBadges">
          {primaryBadge}
          {secondaryKitchenBadge}
          {o.sync_status === 'pending' && (
            <span className="badge pending">Belum sinkron</span>
          )}
        </div>
        {paymentLine && ordersTab !== 'unpaid' && (
          <small
            className={`orderStatusPaymentText${o.status === 'open' ? ' isUnpaid' : ''}`}
          >
            {paymentLine}
          </small>
        )}
      </div>
    );
  };

  const actions = (o: Row, withDetail = true) => {
    const canPayOpen = o.status === 'open' && can('sales.create');
    const canAdvance =
      activeOrder(o) &&
      o.fulfillment !== 'served' &&
      canAdvanceFulfillment(me.user.role, o.fulfillment as FulfillmentStatus);
    const showPayPrimary =
      canPayOpen && (ordersTab === 'unpaid' || !canAdvance);
    return (
      <div className="rowActions compactRowActions">
        {withDetail && (
          <button
            type="button"
            className="actionBtn isSecondaryAction"
            onClick={() => void openDetail(o)}
          >
            Detail
          </button>
        )}
        {showPayPrimary ? (
          <button
            type="button"
            className="actionBtn isPrimaryAction"
            onClick={() => openBillForPayment(o)}
          >
            Bayar
          </button>
        ) : (
          canAdvance && (
            <button
              type="button"
              className="actionBtn isPrimaryAction"
              disabled={updating === o.id}
              onClick={() => void advanceFulfillment(o)}
            >
              {updating === o.id
                ? '…'
                : (
                    {
                      queued: 'Siapkan',
                      preparing: 'Tandai siap',
                      ready: 'Selesai',
                    } as Row
                  )[o.fulfillment]}
            </button>
          )
        )}
      </div>
    );
  };

  const effectiveView: 'cards' | 'table' =
    isPhone || operational ? 'cards' : viewMode;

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

  const exportOrders = () => {
    downloadCsvFile(
      'pesanan.csv',
      ['Nomor', 'Pelanggan', 'Layanan', 'Meja', 'Status', 'Total', 'Waktu'],
      visibleOrders.map((o) => [
        String(o.order_number ?? ''),
        orderCustomerTitle(o),
        String(orderTypeLabel(o.order_type)),
        String(o.table_number || '-'),
        String(o.status ?? ''),
        Number(o.grand_total ?? 0),
        String(o.created_at ?? ''),
      ]),
    );
  };

  const mobileOrderFilterCount =
    (ordersTab === 'active'
      ? (stageFilter !== 'all' ? 1 : 0) + (activeChannel !== 'all' ? 1 : 0)
      : ordersTab === 'unpaid'
        ? unpaidChannel !== 'all'
          ? 1
          : 0
        : (historyFilter !== 'all' ? 1 : 0) + (hasDateFilter ? 1 : 0)) +
    (sortBy !== 'newest' ? 1 : 0);

  const stageLabelMap: Record<ActiveStageFilter, string> = {
    all: 'Semua tahap',
    queued: 'Menunggu',
    preparing: 'Disiapkan',
    ready: 'Siap diambil',
  };
  const channelLabelMap: Record<ChannelFilter, string> = {
    all: 'Semua layanan',
    dine_in: 'Makan di sini',
    takeaway: 'Bawa pulang',
  };
  const historyLabelMap: Record<HistoryFilter, string> = {
    all: 'Semua riwayat',
    paid: 'Lunas',
    served: 'Selesai',
    reversed: 'Dibatalkan',
  };
  const orderSortLabelMap: Record<string, string> = {
    newest: 'Terbaru',
    oldest: 'Terlama',
    highest: 'Total tertinggi',
    lowest: 'Total terendah',
  };

  const emptyStateNode = (
    <Empty
      title={
        isFiltered
          ? 'Pesanan tidak ditemukan'
          : ordersTab === 'active'
            ? 'Semua pesanan sudah beres'
            : ordersTab === 'unpaid'
              ? 'Belum ada tagihan belum dibayar'
              : 'Belum ada riwayat pesanan'
      }
      illustration={isFiltered ? 'search' : 'orders'}
      action={
        isFiltered ? (
          <button
            type="button"
            className="ordersEmptyActionBtn"
            onClick={resetCurrentFilters}
          >
            Reset filter
          </button>
        ) : ordersTab !== 'history' && can('orders.create') ? (
          <button
            type="button"
            className="ordersEmptyActionBtn isPrimary"
            onClick={openNewOrderInCashier}
          >
            <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>Buat pesanan</span>
          </button>
        ) : undefined
      }
    >
      {isFiltered
        ? 'Coba ganti kata kunci atau reset filter untuk melihat pesanan lainnya.'
        : ordersTab === 'active'
          ? 'Pesanan baru yang dicatat di kasir akan langsung muncul di sini.'
          : ordersTab === 'unpaid'
            ? 'Tagihan meja atau pesanan bayar nanti akan tampil di sini.'
            : 'Transaksi yang sudah selesai atau dibatalkan akan tercatat di sini.'}
    </Empty>
  );

  const mobileActiveSummaries = [
    ...(ordersTab === 'active' && stageFilter !== 'all'
      ? [
          {
            id: 'stage',
            label: stageLabelMap[stageFilter],
            onRemove: () => setStageFilter('all'),
          },
        ]
      : []),
    ...(ordersTab === 'active' && activeChannel !== 'all'
      ? [
          {
            id: 'active-channel',
            label: channelLabelMap[activeChannel],
            onRemove: () => setActiveChannel('all'),
          },
        ]
      : []),
    ...(ordersTab === 'unpaid' && unpaidChannel !== 'all'
      ? [
          {
            id: 'unpaid-channel',
            label: channelLabelMap[unpaidChannel],
            onRemove: () => setUnpaidChannel('all'),
          },
        ]
      : []),
    ...(ordersTab === 'history' && historyFilter !== 'all'
      ? [
          {
            id: 'history-status',
            label: historyLabelMap[historyFilter],
            onRemove: () => setHistoryFilter('all'),
          },
        ]
      : []),
    ...(hasDateFilter
      ? [
          {
            id: 'date',
            label:
              dateRange.from && dateRange.to
                ? `${dateRange.from} s.d. ${dateRange.to}`
                : dateRange.from || dateRange.to,
            onRemove: () => setDateRange({ from: '', to: '' }),
          },
        ]
      : []),
    ...(sortBy !== 'newest'
      ? [
          {
            id: 'sort',
            label: orderSortLabelMap[sortBy] ?? sortBy,
            onRemove: () => setSortBy('newest'),
          },
        ]
      : []),
  ];

  const openMobileFilterSheet = () => {
    setDraftStageFilter(stageFilter);
    setDraftActiveChannel(activeChannel);
    setDraftUnpaidChannel(unpaidChannel);
    setDraftHistoryFilter(historyFilter);
    setDraftDateRange(dateRange);
    setDraftSortBy(sortBy);
    setFilterSheetOpen(true);
  };

  return (
    <>
      <ErrorLine error={error || message} />
      {canSelfOrders && selfOrderQueue.error && <ErrorLine error={`Antrean pesanan mandiri: ${selfOrderQueue.error}`} />}
      {canSelfOrders && (
        <SurfaceCard
          title={`Pesanan mandiri masuk${pendingSelfOrders.length ? ` (${pendingSelfOrders.length})` : ''}`}
          subtitle="Dari QR pelanggan. Buka detail, datangi pelanggan untuk konfirmasi, lalu pilih bayar sekarang atau nanti."
        >
          {pendingSelfOrders.length === 0 ? (
            <p className="text-sm text-[var(--vd-ink-2)]">Belum ada pesanan mandiri yang menunggu.</p>
          ) : (
            <ul className="grid gap-3">
              {pendingSelfOrders.map((order) => (
                <li key={order.id} className="grid gap-2 rounded-2xl bg-[var(--vd-subtle)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>{order.orderCode} · {order.customerName}</strong>
                    <span className="v8-tabular font-semibold">{rupiah(order.grandTotal)}</span>
                  </div>
                  <span className="text-sm text-[var(--vd-ink-2)]">
                    {order.tableNumber ? `Meja ${order.tableNumber}` : orderTypeLabel(order.orderType)} · {date(order.createdAt)}
                  </span>
                  <span className="text-sm">{order.items.map((item: Row) => `${item.quantity} × ${item.name}${item.note ? ` (${item.note})` : ''}`).join(', ')}</span>
                  {order.note && <span className="text-sm text-[var(--vd-ink-2)]">Catatan: {order.note}</span>}
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={Boolean(selfOrderQueue.error)} onClick={() => openSelfOrderDetail(String(order.id))}>Lihat detail</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      )}
      {selfOrderDetail && (
        <Modal
          title={`${selfOrderDetail.orderCode} · ${selfOrderDetail.tableNumber ? `Meja ${selfOrderDetail.tableNumber}` : orderTypeLabel(selfOrderDetail.orderType)}`}
          subtitle={`${selfOrderDetail.customerName} · ${date(selfOrderDetail.createdAt)}`}
          onClose={() => !selfOrderBusy && setSelfOrderDetailId(null)}
        >
          <ul className="grid gap-2">
            {selfOrderDetail.items.map((item: Row, index: number) => (
              <li key={index} className="flex items-start justify-between gap-3 text-sm">
                <span>
                  {item.quantity} × {item.name}
                  {item.note && <span className="block text-[var(--vd-ink-2)]">{item.note}</span>}
                </span>
                <span className="v8-tabular">{rupiah(Number(item.price) * Number(item.quantity))}</span>
              </li>
            ))}
          </ul>
          {selfOrderDetail.note && <p className="mt-3 text-sm text-[var(--vd-ink-2)]">Catatan: {selfOrderDetail.note}</p>}
          <div className="mt-3 flex justify-between border-t border-[var(--color-border-subtle)] pt-3 font-semibold">
            <span>Total</span>
            <span className="v8-tabular">{rupiah(selfOrderDetail.grandTotal)}</span>
          </div>
          {!selfOrderChecked ? (
            <>
              <p className="mt-4 rounded-2xl bg-[var(--color-background-well)] p-3 text-sm">
                {selfOrderDetail.tableNumber
                  ? `Datangi Meja ${selfOrderDetail.tableNumber}, cocokkan pesanan dengan ${selfOrderDetail.customerName}, lalu lanjutkan.`
                  : `Panggil ${selfOrderDetail.customerName} dengan kode ${selfOrderDetail.orderCode}, cocokkan pesanannya, lalu lanjutkan.`}
              </p>
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={() => { setSelfOrderReject(selfOrderDetail); setSelfOrderDetailId(null); }}>Tolak</Button>
                <Button onClick={() => setSelfOrderChecked(true)}>Sudah dicek ke pelanggan</Button>
              </div>
            </>
          ) : (
            <>
              {can('sales.create') ? (
                <p className="mt-4 text-sm font-semibold">Pelanggan mau bayar sekarang atau nanti?</p>
              ) : (
                <p className="mt-4 text-sm">
                  {canPayLater && selfOrderDetail.tableNumber
                    ? 'Konfirmasi agar pesanan diproses dan masuk tagihan meja. Pelanggan membayar di kasir.'
                    : 'Pesanan ini perlu dibayar langsung. Minta kasir mengonfirmasi dan menerima pembayaran.'}
                </p>
              )}
              {selfOrderError && <p role="alert" className="mt-2 text-sm text-[var(--color-critical-foreground)]">{selfOrderError}</p>}
              {can('sales.create') && !(canPayLater && selfOrderDetail.tableNumber) && (
                <p className="mt-1 text-sm text-[var(--vd-ink-2)]">
                  {canPayLater ? 'Bayar nanti hanya untuk pesanan makan di sini dengan nomor meja.' : 'Bayar nanti (tagihan meja) tersedia di paket Pro.'}
                </p>
              )}
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <Button variant="tertiary" disabled={selfOrderBusy} onClick={() => setSelfOrderChecked(false)}>Kembali</Button>
                {canPayLater && selfOrderDetail.tableNumber && (
                  <Button variant={can('sales.create') ? 'secondary' : 'primary'} loading={selfOrderBusy} onClick={() => void payLaterSelfOrder(selfOrderDetail)}>
                    {can('sales.create') ? 'Bayar nanti' : 'Konfirmasi, bayar di kasir'}
                  </Button>
                )}
                {can('sales.create') && <Button disabled={selfOrderBusy} onClick={() => void receiveSelfOrder(selfOrderDetail)}>Bayar sekarang</Button>}
              </div>
            </>
          )}
        </Modal>
      )}
      {selfOrderPay && (
        <Modal
          title={`Bayar ${selfOrderPay.order.orderCode}`}
          subtitle={`${selfOrderPay.order.customerName} · ${rupiah(selfOrderPay.order.grandTotal)}`}
          onClose={() => !selfOrderBusy && setSelfOrderPay(null)}
        >
          {selfOrderError && <p role="alert" className="mb-3 text-sm text-[var(--color-critical-foreground)]">{selfOrderError}</p>}
          <PaymentForm
            total={Number(selfOrderPay.order.grandTotal)}
            allowSplit={false}
            allowMixed={false}
            qrisLabel={me.organization.settings.qrisLabel}
            qrisUrl={me.organization.settings.qrisImageUrl}
            accounts={me.organization.settings.paymentAccounts ?? []}
            hasCash={has('payments.cash')}
            hasQris={has('payments.qris_static')}
            pay={paySelfOrder}
            busy={selfOrderBusy}
          />
        </Modal>
      )}
      {selfOrderDeviceLink && (
        <DeviceLink outletId={me.user.outletId} canRegister={can('settings.manage')} onClose={() => setSelfOrderDeviceLink(false)} />
      )}
      {selfOrderReject && (
        <Modal title={`Tolak ${selfOrderReject.orderCode}?`} subtitle="Pelanggan melihat status ditolak di halaman pesanannya." onClose={() => setSelfOrderReject(null)}>
          <Form
            label="Tolak pesanan"
            successMessage="Pesanan mandiri ditolak."
            submit={(d) => api(`/self-orders/${selfOrderReject.id}/reject`, 'POST', { reason: String(d.reason ?? '').trim() })}
            onDone={async () => {
              setSelfOrderReject(null);
              changed(['/self-orders', '/notifications']);
            }}
          >
            <Field label="Alasan penolakan" name="reason" type="textarea" minLength={3} maxLength={200} placeholder="Contoh: menu habis, outlet segera tutup" />
          </Form>
        </Modal>
      )}
      {isPhone ? (
        <>
          <MobileTopBarPortal active>
            <MobileTopAppBar
              variant="main"
              title={tx('shell.navOrders', 'Pesanan')}
              trailing={
                <>
                  <MobileTopAppBarAction
                    icon={<Search size={18} strokeWidth={2.1} aria-hidden="true" />}
                    label="Cari pesanan"
                    active={Boolean(search.trim())}
                    onClick={() => setSearchSheetOpen(true)}
                  />
                  <MobileTopAppBarAction
                    icon={
                      <SlidersHorizontal
                        size={18}
                        strokeWidth={2.1}
                        aria-hidden="true"
                      />
                    }
                    label="Filter, urutkan & ekspor"
                    badgeCount={mobileOrderFilterCount}
                    active={mobileOrderFilterCount > 0}
                    onClick={openMobileFilterSheet}
                  />
                </>
              }
              secondaryContent={
                <div
                  className="statusFilter mtaSubTabs"
                  role="tablist"
                  aria-label="Kategori daftar pesanan"
                >
                  {(
                    [
                      ['active', 'Perlu diproses', activeQueueOrders.length],
                      ['unpaid', 'Belum bayar', unpaidOrders.length],
                      ['history', 'Riwayat', historyOrders.length],
                    ] as const
                  ).map(([value, label, count]) => (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={ordersTab === value}
                      className={ordersTab === value ? 'selected' : ''}
                      key={value}
                      onClick={() => setOrdersTab(value)}
                    >
                      {label}
                      {count > 0 ? ` (${number(count)})` : ''}
                    </button>
                  ))}
                </div>
              }
            />
          </MobileTopBarPortal>

          {ordersTab === 'active' && activeQueueOrders.length > 0 && (
            <div
              className="mobileOrdersSubStrip"
              role="group"
              aria-label="Tahap pengerjaan pesanan"
            >
              {(
                [
                  ['all', `Semua (${number(activeChannelOrders.length)})`],
                  ['queued', `Menunggu (${number(queuedCount)})`],
                  ['preparing', `Disiapkan (${number(preparingCount)})`],
                  ['ready', `Siap (${number(readyCount)})`],
                ] as const
              ).map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={stageFilter === value}
                  className={`mobileOrdersStagePill${stageFilter === value ? ' isSelected' : ''}`}
                  onClick={() => setStageFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {ordersTab === 'unpaid' && visibleOrders.length > 0 && (
            <div className="mobileUnpaidBanner" role="status">
              <span>{number(visibleOrders.length)} tagihan belum dibayar</span>
              <strong>{rupiah(visibleUnpaidTotal)}</strong>
            </div>
          )}

          <MobileActiveFilterStrip
            searchValue={search}
            onClearSearch={() => setSearch('')}
            summaries={mobileActiveSummaries}
            onResetAll={resetCurrentFilters}
          />
        </>
      ) : (
        <div className="ordersRevampLayout">
          <div className="pageToolbarRow ordersToolbarRow">
            <SegmentedTabs
              variant="outline"
              ariaLabel="Kategori daftar pesanan"
              value={ordersTab}
              onChange={(next) => setOrdersTab(next as OrdersTab)}
              options={[
                {
                  value: 'active',
                  label: 'Perlu diproses',
                  badge:
                    activeQueueOrders.length > 0
                      ? activeQueueOrders.length
                      : undefined,
                },
                {
                  value: 'unpaid',
                  label: 'Belum bayar',
                  badge:
                    unpaidOrders.length > 0 ? unpaidOrders.length : undefined,
                  badgeTone: unpaidOrders.length > 0 ? 'critical' : 'default',
                },
                {
                  value: 'history',
                  label: 'Riwayat',
                  badge:
                    historyOrders.length > 0 ? historyOrders.length : undefined,
                },
              ]}
            />
            <div className="headingActions ordersViewActions">
              {can('orders.create') && (
                <button
                  type="button"
                  className="ordersNewBtn"
                  onClick={openNewOrderInCashier}
                >
                  <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
                  <span>Pesanan baru</span>
                </button>
              )}
              {!operational && data && (
                <>
                  <TopbarDownloadButton label="Ekspor" onClick={exportOrders} />
                  <div
                    className="viewToggle"
                    role="group"
                    aria-label="Tampilan pesanan"
                  >
                    <button
                      type="button"
                      aria-label="Tabel"
                      title="Tabel"
                      aria-pressed={effectiveView === 'table'}
                      onClick={() => setViewMode('table')}
                    >
                      <Rows3 size={18} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Daftar"
                      title="Daftar"
                      aria-pressed={effectiveView === 'cards'}
                      onClick={() => setViewMode('cards')}
                    >
                      <LayoutGrid
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="catalogControlBar ordersControlBar">
            <div className="catalogLeftControls">
              {ordersTab === 'active' && (
                <>
                  <div
                    className="statusFilter ordersStatusFilter"
                    role="group"
                    aria-label="Filter tahap pesanan"
                  >
                    {(
                      [
                        ['all', 'Semua', activeChannelOrders.length],
                        ['queued', 'Menunggu', queuedCount],
                        ['preparing', 'Disiapkan', preparingCount],
                        ['ready', 'Siap', readyCount],
                      ] as const
                    ).map(([value, label, count]) => (
                      <button
                        type="button"
                        className={stageFilter === value ? 'selected' : ''}
                        key={value}
                        aria-pressed={stageFilter === value}
                        onClick={() => setStageFilter(value)}
                      >
                        <span>{label}</span>
                        <span className="ordersFilterCount">
                          {number(count)}
                        </span>
                      </button>
                    ))}
                  </div>
                  {dineInActiveCount > 0 && (
                    <button
                      type="button"
                      className={`ordersChannelToggle${activeChannel === 'dine_in' ? ' isActive' : ''}`}
                      aria-pressed={activeChannel === 'dine_in'}
                      onClick={() =>
                        setActiveChannel((prev) =>
                          prev === 'dine_in' ? 'all' : 'dine_in',
                        )
                      }
                    >
                      Meja ({number(dineInActiveCount)})
                    </button>
                  )}
                </>
              )}

              {ordersTab === 'unpaid' && (
                <>
                  <div
                    className="statusFilter ordersStatusFilter"
                    role="group"
                    aria-label="Filter layanan tagihan belum dibayar"
                  >
                    {(
                      [
                        ['all', 'Semua', unpaidOrders.length],
                        ['dine_in', 'Makan di sini', unpaidDineInCount],
                        ['takeaway', 'Bawa pulang', unpaidTakeawayCount],
                      ] as const
                    ).map(([value, label, count]) => (
                      <button
                        type="button"
                        className={unpaidChannel === value ? 'selected' : ''}
                        key={value}
                        aria-pressed={unpaidChannel === value}
                        onClick={() => setUnpaidChannel(value)}
                      >
                        <span>{label}</span>
                        <span className="ordersFilterCount">
                          {number(count)}
                        </span>
                      </button>
                    ))}
                  </div>
                  {visibleOrders.length > 0 && (
                    <span className="ordersUnpaidSummary" aria-live="polite">
                      Total belum dibayar{' '}
                      <strong>{rupiah(visibleUnpaidTotal)}</strong>
                    </span>
                  )}
                </>
              )}

              {ordersTab === 'history' && (
                <>
                  <div
                    className="statusFilter ordersStatusFilter"
                    role="group"
                    aria-label="Filter status riwayat pesanan"
                  >
                    {(
                      [
                        ['all', 'Semua', historyDateOrders.length],
                        ['paid', 'Lunas', historyPaidCount],
                        ['served', 'Selesai', historyServedCount],
                        ['reversed', 'Dibatalkan', historyReversedCount],
                      ] as const
                    ).map(([value, label, count]) => (
                      <button
                        type="button"
                        className={historyFilter === value ? 'selected' : ''}
                        key={value}
                        aria-pressed={historyFilter === value}
                        onClick={() => setHistoryFilter(value)}
                      >
                        <span>{label}</span>
                        <span className="ordersFilterCount">
                          {number(count)}
                        </span>
                      </button>
                    ))}
                  </div>
                  {!operational && (
                    <DateRangePicker
                      from={dateRange.from}
                      to={dateRange.to}
                      maxDate={today()}
                      maxSpanDays={366}
                      label="Tanggal"
                      singleTrigger
                      allowClear
                      onClear={() => setDateRange({ from: '', to: '' })}
                      onApply={({ from, to }) => setDateRange({ from, to })}
                    />
                  )}
                </>
              )}
            </div>

            <div className="catalogToolbarActions">
              <ExpandableSearch
                value={search}
                onChange={setSearch}
                label="Cari pesanan"
                placeholder="Cari nama, meja, atau menu…"
              />
              {isFiltered && (
                <button
                  type="button"
                  className="toolbarResetBtn"
                  onClick={resetCurrentFilters}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {effectiveView === 'cards' ? (
            !data && !error ? (
              <section className="activityQueueCard" aria-label="Daftar pesanan">
                <p className="muted" role="status">
                  Memuat pesanan…
                </p>
              </section>
            ) : !visibleOrders.length ? (
              <section className="activityQueueCard" aria-label="Daftar pesanan">
                {emptyStateNode}
              </section>
            ) : (
              <section
                className="ordersCardGrid"
                role="list"
                aria-label="Daftar kartu pesanan"
              >
                {visibleOrders.map((order) => {
                  const itemsSummary = summarizeOrderItems(order.items);
                  return (
                    <article
                      className="orderRichCard"
                      role="listitem"
                      key={order.id}
                    >
                      <div className="orderRichCardTop">
                        <div className="orderRichCardTitleWrap">
                          <h3>
                            <button
                              type="button"
                              className="orderRichCardOpen"
                              onClick={() => void openDetail(order)}
                            >
                              {orderCustomerTitle(order)}
                            </button>
                          </h3>
                          <p className="orderRichCardMeta">
                            <strong>{orderServiceLabel(order)}</strong>
                            <span>{formatOrderTime(order.created_at)}</span>
                            <span>#{order.order_number}</span>
                          </p>
                        </div>
                        <strong className="orderRichCardPrice">
                          {rupiah(order.grand_total)}
                        </strong>
                      </div>

                      {itemsSummary && (
                        <p className="orderItemsPreview">{itemsSummary}</p>
                      )}
                      {order.note && (
                        <p className="orderNoteLine">Catatan: {order.note}</p>
                      )}

                      <div className="orderRichCardFooter">
                        {renderPrimaryStatus(order)}
                        <div className="orderRichCardActions">
                          {actions(order, true)}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )
          ) : (
            <Table
              key={ordersTab}
              className="ordersTable"
              pageSize={25}
              loading={!data && !error}
              emptyState={emptyStateNode}
              rows={visibleOrders}
              columns={[
                {
                  label: 'Pesanan',
                  render: (o) => {
                    const itemsSummary = summarizeOrderItems(o.items);
                    return (
                      <div className="orderCellMain">
                        <strong>{orderCustomerTitle(o)}</strong>
                        {itemsSummary && (
                          <span className="orderItemsPreview">
                            {itemsSummary}
                          </span>
                        )}
                        <small className="cellSub">
                          #{o.order_number} · {o.display_name}
                        </small>
                        {o.note && (
                          <small className="cellSub noteSub">
                            Catatan: {o.note}
                          </small>
                        )}
                      </div>
                    );
                  },
                },
                {
                  label: 'Layanan',
                  render: (o) => (
                    <div className="orderChannelCell">
                      <strong>{orderServiceLabel(o)}</strong>
                      <small className="cellSub">
                        {formatOrderTime(o.created_at)}
                      </small>
                    </div>
                  ),
                },
                {
                  label: 'Status',
                  render: (o) => renderPrimaryStatus(o),
                },
                {
                  label: 'Total',
                  align: 'right',
                  tabular: true,
                  render: (o) => (
                    <strong className="orderTotalCell">
                      {rupiah(o.grand_total)}
                    </strong>
                  ),
                },
                {
                  label: 'Aksi',
                  isActions: true,
                  render: (o) => actions(o, true),
                },
              ]}
            />
          )}
        </div>
      )}

      {isPhone && data && visibleOrders.length > 0 && (
        <div
          className="mobileConsumerCards mobileOrdersList"
          role="region"
          aria-label="Daftar pesanan"
        >
          {visibleOrders.map((o) => {
            const itemsSummary = summarizeOrderItems(o.items);
            return (
              <article className="mobileConsumerCard mobileOrderCard" key={o.id}>
                <div className="mobileCardTopRow">
                  <div className="mobileCardMain">
                    <strong className="mobileCardTitle">
                      {orderCustomerTitle(o)}
                    </strong>
                    <span className="mobileCardSub">
                      {orderServiceLabel(o)} · {formatOrderTime(o.created_at)}
                    </span>
                    {itemsSummary && (
                      <span className="orderItemsPreview isMobile">
                        {itemsSummary}
                      </span>
                    )}
                    {o.note && (
                      <span className="mobileCardSub noteSub">
                        Catatan: {o.note}
                      </span>
                    )}
                  </div>
                  <div className="mobileCardPriceCol">
                    <strong className="mobileCardPrice">
                      {rupiah(o.grand_total)}
                    </strong>
                    <span className="mobileCardSub">{o.display_name}</span>
                  </div>
                </div>
                <div className="mobileCardBadges mobileOrderBadgeStrip">
                  {renderPrimaryStatus(o)}
                </div>
                <div className="mobileOrderActionStrip">{actions(o, true)}</div>
              </article>
            );
          })}
        </div>
      )}

      {isPhone && (!data || visibleOrders.length === 0) && (
        <div className="mobileOrdersEmptyWrap">
          {!data && !error ? (
            <p className="muted" role="status">
              Memuat pesanan…
            </p>
          ) : (
            emptyStateNode
          )}
        </div>
      )}

      {detail && (
        <Modal
          title={`Detail ${detail.order_number}`}
          subtitle={
            detail.table_number
              ? `Meja ${detail.table_number} · ${detail.customer_name || 'Makan di sini'}`
              : `${orderServiceLabel(detail)} · ${orderCustomerTitle(detail)}`
          }
          headerVariant="detail"
          mobileMode="fullscreen"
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
                {isPhone && (
                  <div className="mobileOrderDetailHero">
                    <span
                      className="mobileOrderDetailIconBadge"
                      aria-hidden="true"
                    >
                      <Receipt size={22} strokeWidth={2} />
                    </span>
                    {badge(detailData.order.status)}
                    <strong>{rupiah(detailData.order.grand_total)}</strong>
                    <small>
                      {detailData.order.order_number} ·{' '}
                      {date(detailData.order.created_at)}
                    </small>
                  </div>
                )}
                <p className="muted">
                  {detailData.order.order_type === 'dine_in'
                    ? `Makan di sini · Meja ${detailData.order.table_number} · ${detailData.order.guest_count} tamu`
                    : orderTypeLabel(detailData.order.order_type)}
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
                        <div
                          key={payment.id || idx}
                          className="orderPaymentRow"
                        >
                          <div className="orderPaymentMeta">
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
                          <div className="orderPaymentAside">
                            <strong>{rupiah(payment.amount)}</strong>
                            {can('sales.create') &&
                              has('receipts') &&
                              paymentGroups<{
                                id: string;
                                idempotency_key?: string;
                              }>(detailData.payments).some(
                                (group) => group[0]?.id === payment.id,
                              ) && (
                                <PaymentReceiptActions
                                  orderId={detail!.id}
                                  paymentId={payment.id}
                                />
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {detailData.materialStatus === 'hidden' ? (
                  <p className="muted">
                    Akunmu belum punya izin buat lihat pemakaian bahan.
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
                <div className="orderDetailModalActions">
                  {detail.status === 'open' && can('sales.create') && (
                    <Button
                      className="actionBtn"
                      type="button"
                      onClick={() => openBillForPayment(detail)}
                    >
                      Bayar tagihan
                    </Button>
                  )}
                  {has('receipts') && can('sales.create') && (
                    <DirectPrintControl
                      orderId={detail.id}
                      targets={detail.printTargets ?? ['customer']}
                      label={`Cetak pesanan ${detail.table_number ? `Meja ${detail.table_number}` : detail.order_number}`}
                    />
                  )}
                  {activeOrder(detail) &&
                    detail.fulfillment !== 'served' &&
                    canAdvanceFulfillment(
                      me.user.role,
                      detail.fulfillment as FulfillmentStatus,
                    ) && (
                      <Button
                        className="actionBtn"
                        type="button"
                        disabled={updating === detail.id}
                        onClick={async () => {
                          await advanceFulfillment(detail);
                          try {
                            setDetailData(await api(`/sales/${detail.id}`));
                          } catch {}
                        }}
                      >
                        {updating === detail.id
                          ? '…'
                          : (
                              {
                                queued: 'Siapkan pesanan',
                                preparing: 'Tandai siap disajikan',
                                ready: 'Konfirmasi selesai diserahkan',
                              } as Row
                            )[detail.fulfillment]}
                      </Button>
                    )}
                  {detail.status === 'open' &&
                    Number(detail.paid_total ?? 0) === 0 &&
                    can('sales.create') && (
                      <button
                        type="button"
                        className="actionBtn cancelOrderBtn"
                        disabled={updating === detail.id}
                        onClick={() => cancelOpenOrder(detail)}
                      >
                        Batalkan pesanan
                      </button>
                    )}
                  {detail.status === 'paid' &&
                    (can('sales.void') || can('sales.refund')) && (
                      <button
                        type="button"
                        className="actionBtn cancelOrderBtn"
                        onClick={() => {
                          setSelected(detail);
                          setDetail(null);
                        }}
                      >
                        Batalkan transaksi
                      </button>
                    )}
                </div>
              </div>
            )
          )}
        </Modal>
      )}

      {selected && (
        <Modal
          title={`Koreksi ${selected.order_number}`}
          subtitle="Catat pembatalan atau pengembalian dana transaksi"
          headerVariant="focused"
          mobileMode="fullscreen"
          dismissibleByBackdrop={false}
          onClose={() => setSelected(null)}
        >
          <p className="muted">
            Ini hanya mencatat koreksi transaksi. Pengembalian dana (termasuk
            QRIS) tetap diproses terpisah ke pelanggan.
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

      {isPhone && (
        <>
          <MobileSearchSheet
            open={searchSheetOpen}
            onClose={() => setSearchSheetOpen(false)}
            value={search}
            onChange={setSearch}
            storageKey="orders"
            label="Cari pesanan"
            placeholder="Nama pelanggan, meja, nomor, atau menu…"
            suggestions={Array.from(
              new Set(
                allOrders
                  .flatMap((o) => [
                    o.table_number ? `Meja ${o.table_number}` : '',
                    String(o.customer_name ?? '').trim(),
                  ])
                  .filter(Boolean),
              ),
            ).slice(0, 6)}
            loading={!data && !error}
            error={error}
            emptyText={
              search.trim() && visibleOrders.length === 0
                ? 'Pesanan belum ditemukan untuk kata kunci ini.'
                : undefined
            }
            resultSummary={
              search.trim()
                ? `${visibleOrders.length} pesanan cocok dengan "${search.trim()}"`
                : undefined
            }
          />
          <MobileBottomSheet
            open={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            title="Filter & urutkan pesanan"
            subtitle={
              ordersTab === 'active'
                ? 'Saring antrean aktif berdasarkan tahap dan layanan'
                : ordersTab === 'unpaid'
                  ? 'Saring tagihan belum dibayar berdasarkan layanan'
                  : 'Saring riwayat berdasarkan status dan tanggal'
            }
            footer={
              <>
                <button
                  type="button"
                  className="mbsBtnSecondary"
                  disabled={
                    (ordersTab === 'active'
                      ? draftStageFilter === 'all' &&
                        draftActiveChannel === 'all'
                      : ordersTab === 'unpaid'
                        ? draftUnpaidChannel === 'all'
                        : draftHistoryFilter === 'all' &&
                          !draftDateRange.from &&
                          !draftDateRange.to) && draftSortBy === 'newest'
                  }
                  onClick={() => {
                    if (ordersTab === 'active') {
                      setDraftStageFilter('all');
                      setDraftActiveChannel('all');
                    } else if (ordersTab === 'unpaid') {
                      setDraftUnpaidChannel('all');
                    } else {
                      setDraftHistoryFilter('all');
                      setDraftDateRange({ from: '', to: '' });
                    }
                    setDraftSortBy('newest');
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="mbsBtnPrimary"
                  onClick={() => {
                    if (ordersTab === 'active') {
                      setStageFilter(draftStageFilter);
                      setActiveChannel(draftActiveChannel);
                    } else if (ordersTab === 'unpaid') {
                      setUnpaidChannel(draftUnpaidChannel);
                    } else {
                      setHistoryFilter(draftHistoryFilter);
                      setDateRange(draftDateRange);
                    }
                    setSortBy(draftSortBy);
                    setFilterSheetOpen(false);
                  }}
                >
                  Terapkan
                </button>
              </>
            }
          >
            {ordersTab === 'active' && (
              <>
                <MobileRadioFilterGroup
                  title="Tahap pengerjaan"
                  name="orders-stage"
                  value={draftStageFilter}
                  onChange={(v) => setDraftStageFilter(v as ActiveStageFilter)}
                  options={[
                    { value: 'all', label: `Semua (${number(activeQueueOrders.length)})` },
                    { value: 'queued', label: `Menunggu (${number(queuedCount)})` },
                    { value: 'preparing', label: `Disiapkan (${number(preparingCount)})` },
                    { value: 'ready', label: `Siap diambil (${number(readyCount)})` },
                  ]}
                />
                <MobileRadioFilterGroup
                  title="Jenis layanan"
                  name="orders-active-channel"
                  value={draftActiveChannel}
                  onChange={(v) => setDraftActiveChannel(v as ChannelFilter)}
                  options={[
                    { value: 'all', label: 'Semua layanan' },
                    { value: 'dine_in', label: `Makan di sini (${number(dineInActiveCount)})` },
                    {
                      value: 'takeaway',
                      label: `Bawa pulang & antar (${number(activeQueueOrders.length - dineInActiveCount)})`,
                    },
                  ]}
                />
              </>
            )}

            {ordersTab === 'unpaid' && (
              <MobileRadioFilterGroup
                title="Jenis layanan"
                name="orders-unpaid-channel"
                value={draftUnpaidChannel}
                onChange={(v) => setDraftUnpaidChannel(v as ChannelFilter)}
                options={[
                  { value: 'all', label: `Semua (${number(unpaidOrders.length)})` },
                  { value: 'dine_in', label: `Makan di sini (${number(unpaidDineInCount)})` },
                  { value: 'takeaway', label: `Bawa pulang (${number(unpaidTakeawayCount)})` },
                ]}
              />
            )}

            {ordersTab === 'history' && (
              <>
                <MobileRadioFilterGroup
                  title="Status riwayat"
                  name="orders-history-status"
                  value={draftHistoryFilter}
                  onChange={(v) => setDraftHistoryFilter(v as HistoryFilter)}
                  options={[
                    { value: 'all', label: `Semua (${number(historyDateOrders.length)})` },
                    { value: 'paid', label: `Lunas (${number(historyPaidCount)})` },
                    { value: 'served', label: `Selesai (${number(historyServedCount)})` },
                    { value: 'reversed', label: `Dibatalkan (${number(historyReversedCount)})` },
                  ]}
                />
                {!operational && (
                  <MobileDateFilterGroup
                    title="Rentang tanggal"
                    from={draftDateRange.from}
                    to={draftDateRange.to}
                    maxDate={today()}
                    presets={buildDateRangePresets(today(), {
                      includeAll: true,
                      includeToday: true,
                    })}
                    onChange={setDraftDateRange}
                  />
                )}
              </>
            )}

            <MobileRadioFilterGroup
              title="Urutkan pesanan"
              name="orders-sort"
              value={draftSortBy}
              onChange={(next) =>
                setDraftSortBy(
                  next as 'newest' | 'oldest' | 'highest' | 'lowest',
                )
              }
              options={[
                { value: 'newest', label: 'Terbaru lebih dulu' },
                { value: 'oldest', label: 'Terlama lebih dulu' },
                { value: 'highest', label: 'Nominal tertinggi' },
                { value: 'lowest', label: 'Nominal terendah' },
              ]}
            />
            {!operational && data && (
              <div className="mfsSection">
                <div className="mfsSectionTitle">Ekspor data</div>
                <button
                  type="button"
                  className="vdSheetUtilityBtn"
                  onClick={() => {
                    exportOrders();
                    setFilterSheetOpen(false);
                  }}
                >
                  <Download size={16} strokeWidth={2} aria-hidden="true" />
                  <span>Unduh CSV daftar pesanan ({visibleOrders.length})</span>
                </button>
              </div>
            )}
          </MobileBottomSheet>
        </>
      )}
    </>
  );
}
const shiftPaymentSource = (payment: Row) => {
  const source = paymentSourceLabel(payment.method, payment.provider_name || '');
  const redundantMethodLabels: Record<string, string> = {
    gofood: 'GoFood',
    grabfood: 'GrabFood',
  };
  if (redundantMethodLabels[String(payment.method ?? '')] === source) {
    return 'Mitra pesan antar';
  }
  return source;
};

function formatShiftVarianceBadge(variance: number) {
  if (variance === 0) {
    return <span className="shiftVariancePill isMatch">Sesuai</span>;
  }
  if (variance > 0) {
    return (
      <span className="shiftVariancePill isOver">
        Lebih {rupiah(variance)}
      </span>
    );
  }
  return (
    <span className="shiftVariancePill isShort">
      Kurang {rupiah(Math.abs(variance))}
    </span>
  );
}

function formatSignedRupiah(amount: number) {
  if (amount > 0) return `+${rupiah(amount)}`;
  if (amount < 0) return `−${rupiah(Math.abs(amount))}`;
  return rupiah(0);
}

function ShiftReportView({
  shiftId,
  onOpenCashModal,
}: {
  shiftId: string;
  onOpenCashModal?: () => void;
}) {
  const starter = hasBasicSales(useApp().me.user.subscription?.package);
  const { data, error } = useData(`/shifts/${shiftId}`);
  const [activityTab, setActivityTab] = useState<'products' | 'cash'>(
    'products',
  );
  const [productQuery, setProductQuery] = useState('');
  const [showAllPayments, setShowAllPayments] = useState(false);
  const print = () => {
    const cleanup = () => document.body.classList.remove('printShiftDetail');
    document.body.classList.add('printShiftDetail');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
  };
  const summary = data?.summary;
  const shift = data?.shift;
  const variance = Number(summary?.variance ?? 0);
  if (error) return <ErrorLine error={error} />;
  if (!data) {
    return (
      <div className="shiftLoadingCard" role="status">
        Memuat rekap shift…
      </div>
    );
  }

  const isClosed = Boolean(shift.closed_at);
  const payments: Row[] = data.payments ?? [];
  const products: Row[] = data.products ?? [];
  const cashMovements: Row[] = data.cashMovements ?? [];

  const totalPaid = Number(summary.paidTotal ?? 0);
  const cashNet = Math.max(
    0,
    Number(summary.cashSales ?? 0) - Number(summary.cashRefunds ?? 0),
  );
  const nonCashTotal = Math.max(0, totalPaid - cashNet);
  const sortedPayments = [...payments].sort(
    (a, b) => Number(b.total ?? 0) - Number(a.total ?? 0),
  );

  const pq = productQuery.trim().toLowerCase();
  const visibleProducts = pq
    ? products.filter((p) =>
        String(p.name ?? '')
          .toLowerCase()
          .includes(pq),
      )
    : products;

  const hasRefundOrVoid =
    Number(summary.refundedOrders ?? 0) > 0 ||
    Number(summary.voidedOrders ?? 0) > 0;

  return (
    <div className="shiftPrintArea shiftRevampArea">
      {/* 1. Unified Obsidian Spotlight Hero (Single source of truth for Shift KPIs & Primary Actions) */}
      <section className="shiftPrintHeading shiftSpotlightHero shiftHeroRevamp">
        <div className="shiftHeroHeader">
          <div className="shiftHeroIdentity">
            <div className="shiftHeroBadgeRow">
              <span className="eyebrow">
                {isClosed ? 'Shift selesai' : 'Shift aktif'}
              </span>
              {isClosed && !starter && formatShiftVarianceBadge(variance)}
            </div>
            <h2>{shift.display_name}</h2>
            <p className="muted">
              {shift.outlet_name} · Mulai {formatOrderTime(shift.opened_at)}
              {isClosed
                ? ` · Selesai ${formatOrderTime(shift.closed_at)}`
                : ' · Sedang berjalan'}
              {hasRefundOrVoid &&
                ` · ${number(summary.refundedOrders)} refund · ${number(summary.voidedOrders)} batal`}
            </p>
          </div>
          <div className="shiftHeroBtns">
            {!isClosed && onOpenCashModal && (
              <button
                type="button"
                className="printReportBtn shiftHeroLimeBtn"
                onClick={onOpenCashModal}
              >
                <ArrowLeftRight size={15} strokeWidth={2} aria-hidden="true" />
                <span>Kas masuk / keluar</span>
              </button>
            )}
            <button
              type="button"
              className={
                !isClosed && onOpenCashModal
                  ? 'shiftHeroGhostBtn'
                  : 'printReportBtn'
              }
              onClick={print}
            >
              <Printer size={15} strokeWidth={2} aria-hidden="true" />
              <span>Cetak rekap</span>
            </button>
            <a
              className={
                !isClosed && onOpenCashModal
                  ? 'shiftHeroGhostBtn'
                  : 'printReportBtn'
              }
              href={whatsappUrl(shiftWhatsappText({ shift, summary, payments }))}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={15} strokeWidth={2} aria-hidden="true" />
              <span>Kirim via WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="shiftHeroMetrics">
          <div className="shiftHeroMetricCard isHighlight">
            <small>Kas seharusnya di laci</small>
            <strong>{rupiah(summary.expectedCash)}</strong>
            <span>
              {isClosed
                ? `Kas aktual ${rupiah(summary.actualCash)}`
                : `Modal awal ${rupiah(shift.opening_cash)}`}
            </span>
          </div>
          <div className="shiftHeroMetricCard">
            <small>Total penerimaan</small>
            <strong>{rupiah(totalPaid)}</strong>
            <span>
              {number(summary.paidOrders)} transaksi · {number(summary.soldQuantity)} menu
            </span>
          </div>
          <div className="shiftHeroMetricCard">
            <small>Pembayaran non-tunai</small>
            <strong>{rupiah(nonCashTotal)}</strong>
            <span>QRIS, EDC & mitra antar</span>
          </div>
        </div>
      </section>

      {/* 2. Balanced Two-Column Core: Cash Drawer Math + Payment Channel Breakdown */}
      <div className="shiftCoreGrid">
        <section className="shiftDetailSection shiftCardRevamp">
          <div className="shiftCardHead">
            <div>
              <h2>Hitung kas laci</h2>
              <p className="muted">
                Alur uang tunai fisik di laci selama shift ini.
              </p>
            </div>
            {!isClosed && onOpenCashModal && (
              <button
                type="button"
                className="shiftInlinePillBtn"
                onClick={onOpenCashModal}
              >
                <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>Catat kas</span>
              </button>
            )}
          </div>
          <dl className="valueList shiftCashLedger">
            <div>
              <dt>Modal kas awal</dt>
              <dd>{rupiah(shift.opening_cash)}</dd>
            </div>
            <div>
              <dt>Penjualan tunai</dt>
              <dd className="isPositive">
                {Number(summary.cashSales ?? 0) > 0
                  ? `+${rupiah(summary.cashSales)}`
                  : rupiah(0)}
              </dd>
            </div>
            <div>
              <dt>Pengembalian tunai</dt>
              <dd className={Number(summary.cashRefunds ?? 0) > 0 ? 'isNegative' : ''}>
                {Number(summary.cashRefunds ?? 0) > 0
                  ? `−${rupiah(summary.cashRefunds)}`
                  : rupiah(0)}
              </dd>
            </div>
            {!starter && <div>
              <dt>Kas masuk / keluar</dt>
              <dd
                className={
                  Number(summary.movementTotal ?? 0) > 0
                    ? 'isPositive'
                    : Number(summary.movementTotal ?? 0) < 0
                      ? 'isNegative'
                      : ''
                }
              >
                {formatSignedRupiah(Number(summary.movementTotal ?? 0))}
              </dd>
            </div>}
            <div className="valueTotal">
              <dt>Kas seharusnya di laci</dt>
              <dd>{rupiah(summary.expectedCash)}</dd>
            </div>
            {isClosed && (
              <>
                <div>
                  <dt>Kas aktual dihitung</dt>
                  <dd>{rupiah(summary.actualCash)}</dd>
                </div>
                {!starter && <div className={variance === 0 ? 'valueTotal' : 'valueVariance'}>
                  <dt>Selisih kas</dt>
                  <dd>{formatSignedRupiah(variance)}</dd>
                </div>}
              </>
            )}
          </dl>
          {!isClosed && !starter && (
            <p className="shiftLedgerHint">
              Hitung uang fisik di laci lalu ketuk <strong>Tutup shift</strong>{' '}
              untuk mencocokkan selisih kas.
            </p>
          )}
        </section>

        <section className="shiftDetailSection shiftCardRevamp">
          <div className="shiftCardHead">
            <div>
              <h2>Rincian pembayaran</h2>
              <p className="muted">
                Dipisahkan per metode dan akun tujuan dana.
              </p>
            </div>
            {sortedPayments.length > 0 && (
              <span className="shiftCountChip">
                {number(sortedPayments.length)} kanal
              </span>
            )}
          </div>
          {!sortedPayments.length ? (
            <div className="shiftCompactEmpty">
              <strong>Belum ada pembayaran pada shift ini</strong>
              <p>Transaksi tunai, QRIS, EDC, dan mitra akan tampil di sini.</p>
            </div>
          ) : (
            <>
              <ul className="shiftPaymentList">
                {sortedPayments.map((p, idx) => {
                  const amount = Number(p.total ?? 0);
                  const refunded = Number(p.refunded_total ?? 0);
                  const share =
                    totalPaid > 0
                      ? Math.min(
                          100,
                          Math.max(4, Math.round((amount / totalPaid) * 100)),
                        )
                      : 0;
                  const hiddenByCollapse = !showAllPayments && idx >= 5;
                  return (
                    <li
                      key={`${p.method}-${p.provider_name || idx}`}
                      className={`shiftPaymentItem${hiddenByCollapse ? ' isCollapsedPrintOnly' : ''}`}
                    >
                      <div className="shiftPaymentTop">
                        <div className="shiftPaymentLeft">
                          {badge(p.method)}
                          <strong className="shiftPaymentName">
                            {shiftPaymentSource(p)}
                          </strong>
                        </div>
                        <div className="shiftPaymentRight">
                          <strong>{rupiah(amount)}</strong>
                          <small>
                            {number(p.count)} transaksi
                            {refunded > 0 ? ` · Refund ${rupiah(refunded)}` : ''}
                          </small>
                        </div>
                      </div>
                      <div className="shiftPaymentBarTrack" aria-hidden="true">
                        <span
                          className={`shiftPaymentBarFill isMethod-${p.method}`}
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              {sortedPayments.length > 5 && (
                <button
                  type="button"
                  className="shiftPaymentToggleBtn"
                  onClick={() => setShowAllPayments((v) => !v)}
                >
                  {showAllPayments
                    ? 'Tampilkan ringkas'
                    : `Lihat semua (${number(sortedPayments.length)} kanal)`}
                </button>
              )}
            </>
          )}
        </section>
      </div>

      {/* Tabbed activity card for sold items and cash movements */}
      <section className="shiftDetailSection shiftCardRevamp shiftActivitySection">
        <div className="shiftActivityHead">
          <SegmentedTabs
            variant="outline"
            ariaLabel="Rincian aktivitas shift"
            value={activityTab}
            onChange={(v) => setActivityTab(v as 'products' | 'cash')}
            options={[
              {
                value: 'products',
                label: 'Menu terjual',
                badge: products.length > 0 ? products.length : undefined,
              },
              ...(!starter ? [{
                value: 'cash' as const,
                label: 'Kas masuk / keluar',
                badge:
                  cashMovements.length > 0 ? cashMovements.length : undefined,
              }] : []),
            ]}
          />
          {activityTab === 'products' && products.length > 5 && (
            <ExpandableSearch
              value={productQuery}
              onChange={setProductQuery}
              label="Cari menu terjual"
              placeholder="Cari nama menu…"
            />
          )}
          {activityTab === 'cash' && !isClosed && onOpenCashModal && (
            <button
              type="button"
              className="shiftInlinePillBtn isDark"
              onClick={onOpenCashModal}
            >
              <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Catat kas masuk / keluar</span>
            </button>
          )}
        </div>

        <div
          className={`shiftActivityPanel${activityTab === 'products' ? ' isActive' : ' isPrintOnly'}`}
        >
          <h3 className="shiftPrintSubhead">Menu terjual</h3>
          {!products.length ? (
            <div className="shiftCompactEmpty">
              <strong>Belum ada menu terjual pada shift ini</strong>
              <p>Menu yang dipesan pelanggan akan diringkas otomatis di sini.</p>
            </div>
          ) : !visibleProducts.length ? (
            <div className="shiftCompactEmpty">
              <strong>Menu tidak ditemukan</strong>
              <p>Coba ganti kata kunci pencarian untuk melihat menu lainnya.</p>
            </div>
          ) : (
            <Table
              className="shiftProductsTable"
              pageSize={10}
              rows={visibleProducts}
              empty="Belum ada menu terjual pada shift ini"
              columns={[
                {
                  label: 'Menu',
                  render: (p) => <strong>{p.name}</strong>,
                },
                {
                  label: 'Terjual',
                  align: 'right',
                  tabular: true,
                  render: (p) => `${number(p.sold_quantity)} pcs`,
                },
                {
                  label: 'Dikembalikan',
                  align: 'right',
                  tabular: true,
                  render: (p) =>
                    Number(p.refunded_quantity) > 0 ? (
                      <span className="shiftRefundNum">
                        {number(p.refunded_quantity)}
                      </span>
                    ) : (
                      <span className="muted">0</span>
                    ),
                },
                {
                  label: 'Total',
                  align: 'right',
                  tabular: true,
                  render: (p) => <strong>{rupiah(p.total)}</strong>,
                },
              ]}
            />
          )}
        </div>

        <div
          className={`shiftActivityPanel${activityTab === 'cash' ? ' isActive' : ' isPrintOnly'}`}
        >
          <h3 className="shiftPrintSubhead">Kas masuk / keluar</h3>
          {!cashMovements.length ? (
            <div className="shiftCompactEmpty">
              <strong>Belum ada pergerakan kas tambahan</strong>
              <p>
                Catat saat kamu mengambil uang belanja kedai atau menambah uang
                kembalian ke laci.
              </p>
              {!isClosed && onOpenCashModal && (
                <button
                  type="button"
                  className="ordersEmptyActionBtn isPrimary"
                  onClick={onOpenCashModal}
                >
                  <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
                  <span>Catat kas masuk / keluar</span>
                </button>
              )}
            </div>
          ) : (
            <Table
              className="shiftCashTable"
              pageSize={10}
              rows={cashMovements}
              empty="Belum ada pergerakan kas"
              columns={[
                {
                  label: 'Waktu',
                  render: (m) => formatOrderTime(m.created_at),
                },
                {
                  label: 'Petugas',
                  render: (m) => m.display_name,
                },
                {
                  label: 'Keterangan',
                  render: (m) => m.reason,
                },
                {
                  label: 'Nominal',
                  align: 'right',
                  tabular: true,
                  render: (m) => {
                    const amt = Number(m.amount ?? 0);
                    return (
                      <strong
                        className={amt >= 0 ? 'shiftCashIn' : 'shiftCashOut'}
                      >
                        {formatSignedRupiah(amt)}
                      </strong>
                    );
                  },
                },
              ]}
            />
          )}
        </div>
      </section>

      {shift.note && <p className="shiftNote">Catatan penutupan: {shift.note}</p>}
    </div>
  );
}

function ShiftDetail({
  shiftId,
  onClose,
}: {
  shiftId: string;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Detail shift"
      subtitle="Rincian kas laci, metode pembayaran, dan menu terjual"
      headerVariant="detail"
      mobileMode="fullscreen"
      className="shiftDetailModal"
      onClose={onClose}
    >
      <ShiftReportView shiftId={shiftId} />
    </Modal>
  );
}

export function Shifts() {
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => {
    if (!i18n) return fallback;
    const value = i18n.t(key);
    return value === key ? fallback : value;
  };
  const { data, error } = useData('/shifts', 30_000);
  const { has, changed, me } = useApp();
  const starter = hasBasicSales(me.user.subscription?.package);
  const isPhone = useIsPhoneViewport();
  const [modal, setModal] = useState('');
  const [modalShift, setModalShift] = useState<Row | null>(null);
  const [view, setView] = useState<'current' | 'history'>('current');
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const active = data?.shifts.find((s: Row) => !s.closed_at);
  const history: Row[] = data?.shifts.filter((s: Row) => s.closed_at) ?? [];
  const done = () => {
    setModal('');
    changed();
  };

  const openCloseShift = () => {
    if (!active) return;
    setModalShift(active);
    setModal('close');
  };

  const openCashMovement = () => {
    if (!active) return;
    setModalShift(active);
    setModal('cash');
  };

  return (
    <>
      <MobileTopBarPortal active>
        <MobileTopAppBar
          variant="main"
          title={tx('shell.navShifts', 'Shift & kas')}
          trailing={
            active ? (
              <MobileTopAppBarPill
                label="Tutup shift"
                onClick={openCloseShift}
              />
            ) : has('shifts') ? (
              <MobileTopAppBarPill
                label="Buka shift"
                onClick={() => setModal('open')}
              />
            ) : null
          }
          secondaryContent={
            <SegmentedTabs
              variant="outline"
              ariaLabel="Tampilan shift"
              value={view}
              onChange={setView}
              options={[
                { value: 'current', label: 'Shift saat ini' },
                {
                  value: 'history',
                  label: 'Riwayat shift',
                  badge: history.length > 0 ? history.length : undefined,
                },
              ]}
            />
          }
        />
      </MobileTopBarPortal>
      <ErrorLine error={error} />
      <div className="pageToolbarRow shiftToolbarRow">
        <SegmentedTabs
          variant="outline"
          ariaLabel="Tampilan shift"
          className="desktopTabletTopTabs"
          value={view}
          onChange={setView}
          options={[
            { value: 'current', label: 'Shift saat ini' },
            {
              value: 'history',
              label: 'Riwayat shift',
              badge: history.length > 0 ? history.length : undefined,
            },
          ]}
        />
      </div>

      {view === 'current' && active && shiftOpenedOnEarlierDay(active.opened_at) && (
        <div className="shiftAgeBanner" role="status">
          <div className="shiftAgeBannerCopy">
            <strong>Shift hari sebelumnya belum ditutup</strong>
            <span>
              Dibuka {date(active.opened_at)}. Periksa uang tunai di laci lalu
              ketuk Tutup shift sebelum memulai hari baru.
            </span>
          </div>
        </div>
      )}

      {view === 'current' ? (
        active ? (
          <section className="shiftCurrentPanel">
            <ShiftReportView
              shiftId={active.id}
              onOpenCashModal={starter ? undefined : openCashMovement}
            />
          </section>
        ) : (
          <section className="shiftEmptyCard">
            <Empty
              title="Belum ada shift aktif"
              illustration="sales"
              action={
                has('shifts') ? (
                  <button
                    type="button"
                    className="ordersEmptyActionBtn isPrimary"
                    onClick={() => setModal('open')}
                  >
                    <Power size={15} strokeWidth={2.1} aria-hidden="true" />
                    <span>Buka shift</span>
                  </button>
                ) : undefined
              }
            >
              Buka shift untuk mulai mencatat pesanan dan menghitung kas laci hari
              ini.
            </Empty>
          </section>
        )
      ) : isPhone ? (
        <section className="shiftMobileHistoryWrap" aria-label="Riwayat shift">
          {!data && !error ? (
            <div className="shiftLoadingCard" role="status">
              Memuat riwayat shift…
            </div>
          ) : !history.length ? (
            <div className="mobileOrdersEmptyWrap">
              <Empty
                title="Belum ada shift yang ditutup"
                illustration="orders"
              >
                Rekap shift yang sudah selesai akan tersimpan di sini.
              </Empty>
            </div>
          ) : (
            <div className="mobileConsumerCards">
              {history.map((s) => {
                const diff = Number(s.closing_cash) - Number(s.expected_cash);
                return (
                  <article className="mobileConsumerCard shiftHistoryCard" key={s.id}>
                    <div className="mobileCardTopRow">
                      <div className="mobileCardMain">
                        <strong className="mobileCardTitle">
                          {s.display_name}
                        </strong>
                        <span className="mobileCardSub">
                          {formatOrderTime(s.opened_at)} –{' '}
                          {formatOrderTime(s.closed_at)}
                        </span>
                      </div>
                      <div className="mobileCardPriceCol">
                        <strong className="mobileCardPrice">
                          {rupiah(s.closing_cash)}
                        </strong>
                        <span className="mobileCardSub">Kas aktual</span>
                      </div>
                    </div>
                    <div className="shiftHistoryCardFoot">
                      {!starter && formatShiftVarianceBadge(diff)}
                      <button
                        type="button"
                        className="shiftHistoryDetailBtn"
                        onClick={() => setSelectedShiftId(s.id)}
                      >
                        Detail
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="shiftHistoryPanel">
          <div className="shiftCardHead">
            <div>
              <h2>Riwayat shift</h2>
              <p className="muted">
                Pilih shift untuk melihat rincian kas laci, pembayaran, dan menu
                terjual.
              </p>
            </div>
          </div>
          <Table
            className="shiftHistoryTable"
            pageSize={15}
            rows={history}
            loading={!data && !error}
            empty="Belum ada shift yang ditutup"
            emptyDescription="Rekap shift yang sudah selesai akan tersimpan di sini."
            columns={[
              {
                label: 'Petugas',
                render: (s) => (
                  <div className="shiftHistoryCell">
                    <strong>{s.display_name}</strong>
                    {s.note && (
                      <small className="cellSub">Catatan: {s.note}</small>
                    )}
                  </div>
                ),
              },
              {
                label: 'Waktu shift',
                render: (s) => (
                  <div className="shiftHistoryCell">
                    <strong>{formatOrderTime(s.opened_at)}</strong>
                    <small className="cellSub">
                      Selesai {formatOrderTime(s.closed_at)}
                    </small>
                  </div>
                ),
              },
              {
                label: 'Kas seharusnya',
                align: 'right',
                tabular: true,
                render: (s) => rupiah(s.expected_cash),
              },
              {
                label: 'Kas aktual',
                align: 'right',
                tabular: true,
                render: (s) => <strong>{rupiah(s.closing_cash)}</strong>,
              },
              ...(!starter ? [{
                label: 'Selisih',
                align: 'right' as const,
                tabular: true,
                render: (s: Row) =>
                  formatShiftVarianceBadge(
                    Number(s.closing_cash) - Number(s.expected_cash),
                  ),
              }] : []),
              {
                label: 'Aksi',
                isActions: true,
                render: (s) => (
                  <button
                    type="button"
                    className="actionBtn isSecondaryAction"
                    onClick={() => setSelectedShiftId(s.id)}
                  >
                    Detail
                  </button>
                ),
              },
            ]}
          />
        </section>
      )}
      {modal && (
        <ShiftActionModal
          mode={modal as Exclude<ShiftModalMode, ''>}
          shift={modalShift}
          onClose={() => setModal('')}
          onDone={done}
        />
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
