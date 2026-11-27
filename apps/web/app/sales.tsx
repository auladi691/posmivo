'use client';
import { nativeOfflineReady } from './native-offline';
import { useOptionalI18n } from '../lib/v8/i18n';
import {
  TemperatureChoices,
  temperatureProduct,
  type Temperature,
} from './product-temperature';
import { useEffect, useId, useRef, useState } from 'react';
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutGrid,
  Menu,
  Minus,
  Pencil,
  Plus,
  Power,
  Receipt,
  ReceiptText,
  Rows3,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tag,
  TrendingUp,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  KpiSummaryCard,
  SegmentedTabs,
  V8Button,
} from '../components/v8';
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
  Field,
  Modal,
} from './components';
import { V8EmptyBlock as Empty, V8DataTable as Table } from '../components/v8/data-table';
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
import { defaultTableCount } from '@pos/contracts';
import {
  cashierDraftKey,
  readCashierDraft,
  restoreDiscountDraft,
  saveCashierDraft,
} from './cashier-draft';
import { PaymentForm } from './payment-form';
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
} from './offline-queue';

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
          diskon. Atur sebelum pembayaran pertama dimulai.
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

export function Cashier({ isActive = true }: { isActive?: boolean } = {}) {
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const { confirm, notify } = useFeedback();
  const { send: sendDirectPrint, busy: directPrintBusy } = useDirectPrint();
  const { data, error } = useData('/catalog?sellable=true', isActive ? 15000 : 0);
  const {
    data: tableData,
    error: tableError,
    reload: reloadTables,
  } = useData('/table-orders', isActive ? 10000 : 0);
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
    navigationExpanded,
    shiftControl,
    openShiftModal,
    notificationsControl,
    themeControl,
    goTo,
  } = useApp();
  const currentOutletName =
    me.outlets.find((o: Row) => o.id === me.user.outletId)?.name ??
    me.organization.name;
  const isWaiter = me.user.role === 'waiter';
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
    [discountOrder, setDiscountOrder] = useState<Row | null>(null),
    [tableNumber, setTableNumber] = useState(''),
    [guestCount, setGuestCount] = useState(1),
    [customerName, setCustomerName] = useState(''),
    [note, setNote] = useState(''),
    [message, setMessage] = useState(''),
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
  useEffect(() => {
    if (prevCartLen.current > 0 && cart.length === 0) {
      setCartSheetOpen(false);
    }
    prevCartLen.current = cart.length;
  }, [cart.length]);
  useEffect(() => {
    if (isWideCashier || !cartSheetOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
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
    setOrderType('');
    resetDiscount();
    setTableNumber('');
    setGuestCount(1);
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
    if (pending) {
      setCheckout(true);
      return;
    }
    if (!cart.length || busy || discountError) return;
    if (isDeliveryOrder(orderType) && !navigator.onLine) {
      setMessage('Sambungkan internet untuk mencatat pesanan GrabFood/GoFood.');
      return;
    }
    if (!orderType) {
      setMessage('Pilih jenis pesanan terlebih dahulu.');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setMessage('Pilih meja untuk pesanan makan di sini.');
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
    if (pending) {
      setCheckout(true);
      return;
    }
    if (!cart.length || busy || discountError) return;
    if (!orderType) {
      setMessage('Pilih jenis pesanan terlebih dahulu.');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setMessage('Pilih meja sebelum menyimpan tagihan.');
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
      if (!navigator.onLine && !nativeOfflineReady()) {
        queueOpenOrder(offlineKey, orderBody);
        refreshOfflineQueue();
        clearOpenOrderDraft();
        notify(
          'Pesanan tersimpan di tablet dan akan dikirim saat online. Pembayaran menunggu koneksi.',
          'info',
          undefined,
          { title: 'Tersimpan di tablet', illustration: 'offline-saved' },
        );
        return;
      }
      await registerDevice();
      const order = window.__posmivoNative?.offline
        ? await submitDurableAttempt('/table-orders', orderBody, true, 'order')
        : await api('/table-orders', 'POST', orderBody);
      clearOpenOrderDraft();
      notify(
        printSettings.productionPrintMode === 'stations'
          ? `${order.table_number ? `Pesanan Meja ${order.table_number}` : 'Pesanan bawa pulang'} tersimpan. Tiket mengikuti pengaturan printer bar dan dapur.`
          : printSettings.staffAutoPrint
            ? `${order.table_number ? `Pesanan Meja ${order.table_number}` : 'Pesanan bawa pulang'} tersimpan. Tiket staf masuk antrean cetak.`
            : `${order.table_number ? `Pesanan masuk ke tagihan Meja ${order.table_number}` : 'Pesanan bawa pulang tersimpan'}. Belum dibayar.`,
      );
      changed();
    } catch (e) {
      if (window.__posmivoNative?.offline) {
        if ([400, 403, 404, 409, 422].includes((e as Row).status)) {
          setPending(null);
          localStorage.removeItem(pendingStorage);
        } else if (localStorage.getItem(pendingStorage)) {
          setCheckout(true);
          setPayError((e as Error).message);
        }
        setMessage((e as Error).message);
      } else if (!(e as Row).status) {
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
          'Pesanan tersimpan di tablet dan akan dikirim saat online. Pembayaran menunggu koneksi.',
          'info',
          undefined,
          { title: 'Tersimpan di tablet', illustration: 'offline-saved' },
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
  function paymentFeedback(result: Row, method?: string) {
    const channel =
      tablePayment?.order_type ?? pending?.body.orderType ?? orderType;
    const paidMethod = method ?? pending?.body.method;
    const syncText = result.syncPending
      ? paidMethod === 'qris_static'
        ? 'QRIS diterima di tablet. Menunggu sinkronisasi. '
        : 'Tunai diterima di tablet. Menunggu sinkronisasi. '
      : '';
    notify(
      isDeliveryOrder(channel)
        ? `Pesanan ${orderTypeLabel(channel)} tercatat. Pembayaran melalui mitra.${printSettings.customerAutoPrint ? ' Struk masuk antrean cetak.' : ''}`
        : `${syncText}${tablePayment?.table_number ? `Pembayaran Meja ${tablePayment.table_number}` : 'Pembayaran'} tercatat. Kembalian ${rupiah(result.change)}.${printSettings.customerAutoPrint ? ' Struk masuk antrean cetak.' : ''}`,
      'success',
      has('receipts')
        ? {
            label: 'Lihat struk',
            href: buildPrintUrl(result.id, 'customer', {
              paymentId: result.paymentId,
            }),
          }
        : undefined,
      result.syncPending
        ? { title: 'Tersimpan di tablet', illustration: 'offline-saved' }
        : undefined,
    );
  }
  async function submitDurableAttempt(
    path: string,
    body: Row,
    clearDraft = false,
    kind = 'payment',
  ) {
    const attempt = { key: crypto.randomUUID(), path, body, clearDraft, kind };
    localStorage.setItem(pendingStorage, JSON.stringify(attempt));
    setPending(attempt);
    const result = await api(path, 'POST', body, attempt.key);
    localStorage.removeItem(pendingStorage);
    setPending(null);
    return result;
  }
  async function pay(d: Row) {
    if (paying.current) return;
    paying.current = true;
    setBusy(true);
    setPayError('');
    try {
      if (!navigator.onLine && !nativeOfflineReady())
        throw new Error(
          'Koneksi terputus. Hubungkan kembali untuk menyelesaikan pembayaran.',
        );
      if (pending?.path) {
        // Resume the exact split-payment request after a lost response/restart.
        const attempt = pending;
        const result = await api(
          attempt.path,
          'POST',
          attempt.body,
          attempt.key,
        );
        localStorage.removeItem(pendingStorage);
        setPending(null);
        if (attempt.clearDraft) clearOpenOrderDraft();
        if (attempt.kind === 'order') {
          setCheckout(false);
          setTablePayment(null);
          setQuote(null);
          notify(
            'Pesanan tersimpan. Buka tagihan aktif untuk membayar.',
            'success',
          );
          changed();
          return;
        }
        if (result.status === 'open') {
          const refreshed = await api('/table-orders');
          const order = refreshed.orders.find(
            (row: Row) => row.id === result.id,
          );
          if (order) {
            setTablePayment(order);
            setQuote({
              subtotal: Number(order.subtotal),
              discountTotal: Number(order.discount_total),
              serviceTotal: Number(order.service_total),
              taxTotal: Number(order.tax_total),
              grandTotal: Number(order.grand_total),
            });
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
              .filter(Boolean)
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
        localStorage.setItem(pendingStorage, JSON.stringify(current));
        setPending(current);
      }
      const result = await api('/sales', 'POST', current.body, current.key);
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
                      <V8Button
                        variant="outline"
                        type="button"
                        onClick={() => void syncOfflineQueue()}
                      >
                        Kirim
                      </V8Button>
                    )}
                    {online && needsReview && (
                      <V8Button
                        variant="outline"
                        type="button"
                        onClick={() => retryQueuedOrder(item.id)}
                      >
                        Coba lagi
                      </V8Button>
                    )}
                    {needsReview && (
                      <V8Button
                        variant="outline"
                        type="button"
                        onClick={() => discardQueuedOrder(item.id)}
                      >
                        Hapus
                      </V8Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {online && offlineQueue.pending > 1 && (
            <V8Button variant="outline" type="button" onClick={() => void syncOfflineQueue()}>
              Kirim semua pesanan menunggu
            </V8Button>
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
                  <>
                    {browseArea === 'menu' && (
                      <>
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
                          label="Filter kategori & urutan"
                          badgeCount={
                            (category ? 1 : 0) + (sortOrder !== 'default' ? 1 : 0)
                          }
                          active={Boolean(category || sortOrder !== 'default')}
                          onClick={() => {
                            setDraftCategory(category);
                            setDraftSortOrder(sortOrder);
                            setMobileCategorySheetOpen(true);
                          }}
                        />
                      </>
                    )}
                    {notificationsControl}
                    {has('shifts') && can('sales.create') && (
                      <MobileTopAppBarAction
                        icon={<Power size={18} strokeWidth={2.1} aria-hidden="true" />}
                        label="Kelola shift kasir"
                        onClick={() => openShiftModal?.('auto')}
                      />
                    )}
                  </>
                }
                secondaryContent={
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
                }
              />
            </MobileTopBarPortal>
          )}
          {isPhone && browseArea === 'menu' && (
            <MobileActiveFilterStrip
              searchValue={search}
              onClearSearch={() => setSearch('')}
              summaries={[
                ...(category
                  ? [
                      {
                        id: 'category',
                        label:
                          category === FAVORITES_CATEGORY
                            ? 'Favorit'
                            : data?.categories.find((c: Row) => c.id === category)
                                ?.name ?? 'Kategori',
                        onRemove: () => setCategory(''),
                      },
                    ]
                  : []),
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
                setCategory('');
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
            {!isPhone && browseArea === 'menu' && (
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
                return (
                  <article
                    className={`product ${productCardStyles.card}`}
                    data-card-tone={tagFor(p.category_id)}
                    data-in-cart={inCartQty > 0 ? 'true' : undefined}
                    data-favorite={isFav ? 'true' : undefined}
                    key={p.id}
                  >
                    <button
                      type="button"
                      className={productCardStyles.cardTrigger}
                      aria-label={`Tambah ${p.name}`}
                      disabled={!!pending}
                      onClick={() =>
                        p.options.length || p.temperature_variants
                          ? (setOptionTemperature(''), setOptionProduct(p))
                          : add(p)
                      }
                    >
                      <span className={productCardStyles.cardTopRow}>
                        <span className={productCardStyles.category}>
                          {data?.categories.find((c: Row) => c.id === p.category_id)
                            ?.name ?? 'Menu'}
                        </span>
                        {inCartQty > 0 && (
                          <span
                            className={productCardStyles.inCartPill}
                            aria-label={`${inCartQty} di keranjang`}
                          >
                            {inCartQty}×
                          </span>
                        )}
                      </span>
                      <span className={productCardStyles.media}>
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
                      <V8Button
                        className={billStyles.payAction}
                        type="button"
                        disabled={busy || !!pending}
                        onClick={() => payTable(order)}
                      >
                        Bayar
                      </V8Button>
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
                              disabled={busy || !!pending || paidAmt > 0}
                              title={
                                paidAmt > 0
                                  ? 'Diskon diatur sebelum pembayaran pertama'
                                  : 'Atur diskon tagihan'
                              }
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
                            <V8Button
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
                            </V8Button>
                          )}
                        </ActionMenu>
                      </div>
                    )}
                    <div className={billStyles.primaryActionGroup}>
                      {order.order_type === 'dine_in' && (
                        <button
                          type="button"
                          className={billStyles.addAction}
                          disabled={busy || !!pending}
                          onClick={() => {
                            onClose();
                            setBrowseArea('menu');
                            menuTab.current?.focus();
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
                          Tambah menu
                        </button>
                      )}
                      {can('sales.create') && (
                        <V8Button
                          className={billStyles.payAction}
                          type="button"
                          disabled={busy || !!pending}
                          onClick={() => {
                            onClose();
                            payTable(order);
                          }}
                        >
                          Bayar
                        </V8Button>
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
                  (tableNumber ? `Meja ${tableNumber}` : 'Pesanan baru')}
              </h2>
              <small>
                {customerName.trim() && tableNumber
                  ? `Meja ${tableNumber} · ${guestCount} tamu · ${cart.reduce((n, c) => n + c.quantity, 0)} item`
                  : tableNumber
                    ? `${guestCount} tamu · ${cart.reduce((n, c) => n + c.quantity, 0)} item`
                    : `${cart.reduce((n, c) => n + c.quantity, 0)} item`}
                {note.trim() ? ` · ${note.trim()}` : ''}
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
            className={`cartPickers${orderType === 'dine_in' ? ' isDineIn' : ' singlePicker'}`}
          >
            <OrderTypePicker
              value={orderType}
              disabled={!!pending}
              allowDelivery={!isWaiter}
              onChange={(value) => {
                setOrderType(value);
                if (value !== 'dine_in') setTableNumber('');
              }}
            />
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
                    <V8Button
                      type="button"
                      onClick={() => setOrderDetailsOpen(false)}
                    >
                      Selesai
                    </V8Button>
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
                    <V8Button
                      type="button"
                      onClick={() => setDiscountOpen(false)}
                    >
                      Terapkan diskon
                    </V8Button>
                  </div>
                </Modal>
              )}
              <V8Button
                fullWidth
                type="submit"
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
                        : isDeliveryOrder(orderType)
                          ? 'Periksa pesanan online'
                          : 'Periksa & bayar'}
              </V8Button>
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
              <V8Button fullWidth type="submit" disabled>
                Proses pesanan
              </V8Button>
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
            <V8Button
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
            </V8Button>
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
              {order.order_type === 'dine_in' && order.table_number && (
                <V8Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    setOrderType('dine_in');
                    setTableNumber(String(order.table_number));
                    setGuestCount(Number(order.guest_count ?? 1));
                    setCustomerName(order.customer_name ?? '');
                    setTrackDetailOrder(null);
                    setBrowseArea('menu');
                    notify(`Menambah pesanan untuk Meja ${order.table_number}.`);
                  }}
                >
                  Tambah menu
                </V8Button>
              )}
              <V8Button
                variant="outline"
                type="button"
                onClick={() => {
                  setTrackDetailOrder(null);
                  setBrowseArea('bills');
                }}
              >
                Semua tagihan
              </V8Button>
              {can('sales.create') && (
                <V8Button
                  type="button"
                  disabled={busy || !!pending}
                  onClick={() => {
                    setTrackDetailOrder(null);
                    payTable(order);
                  }}
                >
                  Bayar
                </V8Button>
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
            if (updated) {
              if (tablePayment?.id === updated.id) {
                setTablePayment({ ...tablePayment, ...updated });
              }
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
                Permintaan disimpan. Coba ulang untuk memastikan hasilnya;
                sistem memakai nomor transaksi yang sama.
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
              <V8Button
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
              </V8Button>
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
                    {(tablePayment?.items ?? cart).map((item: Row) => (
                      <li key={item.id ?? item.key}>
                        <span>
                          {number(item.quantity)} ×{' '}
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
                      {can('sales.discount') &&
                        (tablePayment ? (
                          Number(tablePayment.paid_total ?? 0) === 0 ? (
                            <button
                              type="button"
                              className="checkoutDiscountBtn"
                              onClick={() => setDiscountOrder(tablePayment)}
                            >
                              {Number(quote.discountTotal) > 0
                                ? 'Ubah diskon'
                                : '+ Pasang diskon'}
                            </button>
                          ) : (
                            <small
                              className="checkoutDiscountLocked"
                              title="Diskon terkunci setelah pembayaran sebagian dimulai"
                            >
                              Terkunci
                            </small>
                          )
                        ) : (
                          <button
                            type="button"
                            className="checkoutDiscountBtn"
                            onClick={() => {
                              setCheckout(false);
                              setDiscountOpen(true);
                            }}
                          >
                            {Number(quote.discountTotal) > 0
                              ? 'Ubah diskon'
                              : '+ Pasang diskon'}
                          </button>
                        ))}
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
                    <V8Button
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
                    </V8Button>
                  </div>
                ) : (
                  <PaymentForm
                    orderId={tablePayment?.id}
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
export function Orders() {
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const { notify, confirm } = useFeedback();
  const { data, error } = useData('/sales', 10000);
  const { can, has, changed, me, notificationsControl } = useApp();
  const operational = ['staff', 'waiter'].includes(me.user.role);
  const isPhone = useIsPhoneViewport();
  const [selected, setSelected] = useState<Row | null>(null),
    [detail, setDetail] = useState<Row | null>(null),
    [detailData, setDetailData] = useState<Row | null>(null),
    [detailError, setDetailError] = useState(''),
    [message, setMessage] = useState(''),
    [subQueueMode, setSubQueueMode] = useState<'queue' | 'tables' | 'history'>('queue'),
    [filter, setFilter] = useState(operational ? 'active' : 'all'),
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
    [viewMode, setViewMode] = useState<'cards' | 'table'>('cards'),
    [draftFilter, setDraftFilter] = useState(filter),
    [draftDateRange, setDraftDateRange] = useState(dateRange),
    [draftSortBy, setDraftSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>(
      'newest',
    ),
    [updating, setUpdating] = useState('');
  const trackStripRef = useRef<HTMLDivElement>(null);
  const orderSearchRef = useRef<HTMLInputElement>(null);
  const trackSearchRef = useRef<HTMLInputElement>(null);
  const [trackSearchOpen, setTrackSearchOpen] = useState(false);
  const [trackSearch, setTrackSearch] = useState('');
  const activeOrder = (order: Row) =>
    order.status === 'paid' ||
    (order.status === 'open' && order.order_type === 'dine_in');
  const q = search.trim().toLowerCase();
  const defaultFilter = operational ? 'active' : 'all';
  const hasDateFilter = !operational && Boolean(dateRange.from || dateRange.to);
  const isFiltered =
    subQueueMode !== 'queue' ||
    filter !== defaultFilter ||
    Boolean(q) ||
    hasDateFilter ||
    sortBy !== 'newest';
  const filteredOrders: Row[] = (data?.orders ?? []).filter((order: Row) => {
    if (subQueueMode === 'tables' && !order.table_number && order.order_type !== 'dine_in') {
      return false;
    }
    if (subQueueMode === 'history' && order.status === 'open') {
      return false;
    }
      const matchesFilter =
      filter === 'all' ||
      (filter === 'closed'
        ? order.status === 'paid' && order.fulfillment === 'served'
        : activeOrder(order) &&
          (filter === 'active'
            ? order.fulfillment !== 'served'
            : order.fulfillment === filter));
    if (!matchesFilter) return false;
    if (hasDateFilter) {
      const orderDay = formatLocalDayKey(order.created_at);
      if (dateRange.from && orderDay < dateRange.from) return false;
      if (dateRange.to && orderDay > dateRange.to) return false;
    }
    if (!q) return true;
    const haystack = [
      order.order_number,
      order.customer_name,
      order.table_number ? `Meja ${order.table_number}` : '',
      order.display_name,
      orderTypeLabel(order.order_type),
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
      actionLabel: 'Batalkan pesanan',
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

  const actions = (o: Row, withDetail = true) => (
    <div className="rowActions compactRowActions">
      {withDetail && (
        <button
          type="button"
          className="actionBtn"
          onClick={() => void openDetail(o)}
        >
          Detail
        </button>
      )}
      {activeOrder(o) &&
        o.fulfillment !== 'served' &&
        canAdvanceFulfillment(
          me.user.role,
          o.fulfillment as FulfillmentStatus,
        ) && (
          <button
            type="button"
            className="actionBtn"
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
        )}
    </div>
  );
  /* Kartu antrean gaya referensi order management: header + status pill,
     daftar item, meta, total, lalu tombol aksi berpasangan. */
  const effectiveView: 'cards' | 'table' = isPhone ? 'cards' : viewMode;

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
      ['Nomor', 'Pelanggan', 'Tipe', 'Meja', 'Status', 'Total', 'Waktu'],
      visibleOrders.map((o) => [
        String(o.order_number ?? ''),
        String(o.customer_name || 'Tanpa nama'),
        String(orderTypeLabel(o.order_type)),
        String(o.table_number || '-'),
        String(o.status ?? ''),
        Number(o.grand_total ?? 0),
        String(o.created_at ?? ''),
      ]),
    );
  };
  const allOrders: Row[] = data?.orders ?? [];
  const queuedCount = allOrders.filter(
    (o) => activeOrder(o) && o.fulfillment === 'queued',
  ).length;
  const preparingCount = allOrders.filter(
    (o) => activeOrder(o) && o.fulfillment === 'preparing',
  ).length;
  const readyCount = allOrders.filter(
    (o) => activeOrder(o) && o.fulfillment === 'ready',
  ).length;
  const mobileOrderFilterCount =
    (filter !== defaultFilter ? 1 : 0) +
    (hasDateFilter ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);
  const orderFilterLabelMap: Record<string, string> = {
    active: 'Berjalan',
    all: 'Semua status',
    queued: 'Menunggu',
    preparing: 'Disiapkan',
    ready: 'Siap diambil',
  };
  const orderSortLabelMap: Record<string, string> = {
    newest: 'Terbaru',
    oldest: 'Terlama',
    highest: 'Total tertinggi',
    lowest: 'Total terendah',
  };
  return (
    <>
      <ErrorLine error={error || message} />
      {isPhone ? (
        <>
          <MobileTopBarPortal active>
            <MobileTopAppBar
              variant="main"
              title={tx('shell.navOrders', 'Pesanan')}
              subtitle={`${filteredOrders.length} pesanan${isFiltered ? ' · difilter' : ''}`}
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
                    label="Filter status, tanggal & urutan"
                    badgeCount={mobileOrderFilterCount}
                    active={mobileOrderFilterCount > 0}
                    onClick={() => {
                      setDraftFilter(filter);
                      setDraftDateRange(dateRange);
                      setDraftSortBy(sortBy);
                      setFilterSheetOpen(true);
                    }}
                  />
                  {notificationsControl}
                  {!operational && data && (
                    <MobileTopAppBarAction
                      icon={
                        <Download size={18} strokeWidth={2.1} aria-hidden="true" />
                      }
                      label="Ekspor CSV pesanan"
                      onClick={exportOrders}
                    />
                  )}
                </>
              }
              secondaryContent={
                <div
                  className="statusFilter mtaSubTabs"
                  role="group"
                  aria-label="Filter status pesanan"
                >
                  {[
                    ...(operational ? [['active', 'Berjalan']] : []),
                    ['all', `Semua (${allOrders.length})`],
                    ['queued', `Menunggu (${queuedCount})`],
                    ['preparing', `Disiapkan (${preparingCount})`],
                    ['ready', `Siap (${readyCount})`],
                  ].map(([v, t]) => (
                    <button
                      type="button"
                      className={filter === v ? 'selected' : ''}
                      key={v}
                      aria-pressed={filter === v}
                      onClick={() => setFilter(v!)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              }
            />
          </MobileTopBarPortal>
          <MobileActiveFilterStrip
            searchValue={search}
            onClearSearch={() => setSearch('')}
            summaries={[
              ...(filter !== defaultFilter
                ? [
                    {
                      id: 'status',
                      label: orderFilterLabelMap[filter] ?? filter,
                      onRemove: () => setFilter(defaultFilter),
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
            ]}
            onResetAll={() => {
              setFilter(defaultFilter);
              setDateRange({ from: '', to: '' });
              setSortBy('newest');
              setSearch('');
            }}
          />
        </>
      ) : (
        <>
          <div className="activitySplitLayout">
          <aside className="activitySubSidebar" aria-label="Kategori tampilan pesanan">
            <div className="activitySubTop">
              <div className="activitySubSearchBox">
                <Search size={16} strokeWidth={2} aria-hidden="true" />
                <input
                  ref={orderSearchRef}
                  type="search"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                  aria-label="Cari pesanan"
                  placeholder="Cari pesanan…"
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
                    className="activitySubSearchClear"
                    aria-label="Hapus pencarian"
                    onClick={() => {
                      setSearch('');
                      orderSearchRef.current?.focus();
                    }}
                  >
                    <X size={14} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                )}
              </div>
              <nav className="activitySubNav" aria-label="Filter jalur pesanan">
                <button
                  type="button"
                  className={`activitySubNavBtn${subQueueMode === 'queue' ? ' active' : ''}`}
                  aria-pressed={subQueueMode === 'queue'}
                  onClick={() => setSubQueueMode('queue')}
                >
                  <span>Antrean tagihan</span>
                </button>
                <button
                  type="button"
                  className={`activitySubNavBtn${subQueueMode === 'tables' ? ' active' : ''}`}
                  aria-pressed={subQueueMode === 'tables'}
                  onClick={() => setSubQueueMode('tables')}
                >
                  <span>Meja &amp; dine-in</span>
                </button>
                <button
                  type="button"
                  className={`activitySubNavBtn${subQueueMode === 'history' ? ' active' : ''}`}
                  aria-pressed={subQueueMode === 'history'}
                  onClick={() => setSubQueueMode('history')}
                >
                  <span>Riwayat pesanan</span>
                </button>
              </nav>
            </div>
          </aside>
          <div className="activityMainSheet">
            <section className="activityQueueCard" aria-label="Daftar antrean tagihan">
              <div className="activityQueueHeader">
                <div
                  className="statusFilter"
                  role="group"
                  aria-label="Filter status pesanan"
                >
                  {[
                    ['all', 'Semua'],
                    ['active', 'Aktif'],
                    ['closed', 'Selesai'],
                    ...(operational
                      ? [
                          ['queued', 'Menunggu'],
                          ['preparing', 'Disiapkan'],
                          ['ready', 'Siap'],
                        ]
                      : []),
                  ].map(([v, t]) => (
                    <button
                      type="button"
                      className={filter === v ? 'selected' : ''}
                      key={v}
                      aria-pressed={filter === v}
                      onClick={() => setFilter(v!)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="ordersToolbarActions">
                  <span className="activeQueueBadge">
                    {number(queuedCount + preparingCount + readyCount)} antrean aktif
                  </span>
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
                  {isFiltered && (
                    <button
                      type="button"
                      className="toolbarResetBtn"
                      onClick={() => {
                        setSubQueueMode('queue');
                        setFilter(defaultFilter);
                        setSearch('');
                        setDateRange({ from: '', to: '' });
                      }}
                    >
                      Reset
                    </button>
                  )}
                  {!operational && data && (
                    <div className="ordersViewActions">
                      <TopbarDownloadButton label="Ekspor" onClick={exportOrders} />
                      <div
                        className="viewToggle"
                        role="group"
                        aria-label="Tampilan pesanan"
                      >
                        <button
                          type="button"
                          aria-label="Daftar"
                          title="Daftar"
                          aria-pressed={effectiveView === 'cards'}
                          onClick={() => setViewMode('cards')}
                        >
                          <LayoutGrid size={18} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Tabel"
                          title="Tabel"
                          aria-pressed={effectiveView === 'table'}
                          onClick={() => setViewMode('table')}
                        >
                          <Rows3 size={18} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {effectiveView === 'cards' || operational ? (
                !data && !error ? (
                  <p className="muted" role="status">Memuat pesanan…</p>
                ) : !visibleOrders.length ? (
                  <Empty
                    title={
                      q
                        ? 'Pesanan tidak ditemukan'
                        : filter === 'all'
                          ? 'Belum ada pesanan'
                          : 'Tidak ada pesanan pada filter ini'
                    }
                    illustration={isFiltered ? 'search' : 'orders'}
                  >
                    {q || filter !== 'all'
                      ? 'Coba kata kunci lain atau pilih Semua untuk melihat pesanan lainnya.'
                      : 'Pesanan muncul setelah transaksi di kasir.'}
                  </Empty>
                ) : (
                  <div className="activityQueueList" role="list">
                    {visibleOrders.map((order) => {
                      const isActiveQueue =
                        activeOrder(order) && order.fulfillment !== 'served';
                      return (
                        <article
                          className="activityQueueRow"
                          role="listitem"
                          key={order.id}
                        >
                          <div className="activityQueueRowLeft">
                            <h3>
                              {/* Whole row opens detail via a stretched button; keeps one action per row. */}
                              <button
                                type="button"
                                className="activityQueueOpen"
                                onClick={() => void openDetail(order)}
                              >
                                {order.customer_name ||
                                  (order.table_number
                                    ? `Meja ${order.table_number}`
                                    : orderTypeLabel(order.order_type))}
                              </button>
                            </h3>
                            <p className="activityQueueMetaLine">
                              <span>#{order.order_number}</span>
                              <span>
                                {order.table_number
                                  ? `Meja ${order.table_number}`
                                  : orderTypeLabel(order.order_type)}
                              </span>
                              <time dateTime={order.created_at}>{date(order.created_at)}</time>
                            </p>
                          </div>
                          <div className="activityQueueRowRight">
                            <strong className="activityQueuePrice">
                              {rupiah(order.grand_total)}
                            </strong>
                            <div className="activityQueueBadges">
                              <span
                                className={`activityStatePill ${isActiveQueue ? 'isActive' : 'isClosed'}`}
                              >
                                {isActiveQueue ? 'Aktif' : 'Selesai'}
                              </span>
                              {actions(order, false)}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : (
                <Table
                  className="ordersTable"
                  loading={!data && !error}
                  illustration={isFiltered ? 'search' : 'orders'}
                  rows={visibleOrders}
                  empty={
                    q
                      ? 'Pesanan tidak ditemukan'
                      : filter === 'all'
                        ? 'Belum ada pesanan'
                        : 'Tidak ada pesanan dengan status ini'
                  }
                  emptyDescription={
                    q || filter !== 'all'
                      ? 'Coba kata kunci atau pilih Semua untuk melihat pesanan lainnya.'
                      : 'Pesanan muncul setelah transaksi di kasir.'
                  }
                  columns={[
                    {
                      label: 'Pesanan',
                      render: (o) => (
                        <div className="orderCellMain">
                          <strong>
                            {o.table_number
                              ? `Meja ${o.table_number}`
                              : orderTypeLabel(o.order_type)}{' '}
                            · {o.customer_name || 'Tanpa nama'}
                          </strong>
                          <small className="cellSub">
                            {date(o.created_at)} · {o.order_number} · Petugas:{' '}
                            {o.display_name}
                          </small>
                          {o.note && (
                            <small className="cellSub noteSub">Catatan: {o.note}</small>
                          )}
                        </div>
                      ),
                    },
                    {
                      label: 'Status',
                      render: (o) => (
                        <div className="orderStatusStack">
                          <div className="statusBadges">
                            {badge(o.status)} {badge(o.method)}
                            {o.sync_status === 'pending' && (
                              <span className="badge pending">Belum sinkron</span>
                            )}
                          </div>
                          <div className="statusBadges">{badge(o.fulfillment)}</div>
                        </div>
                      ),
                    },
                    {
                      label: 'Total',
                      align: 'right',
                      render: (o) => (
                        <strong className="orderTotalCell">
                          {rupiah(o.grand_total)}
                        </strong>
                      ),
                    },
                    {
                      label: 'Tindakan',
                      render: actions,
                    },
                  ]}
                />
              )}
            </section>

            <section className="activityTrackCard" aria-label="Lacak pesanan berjalan">
              <div className="activityTrackHeader">
                <h2>Lacak pesanan</h2>
                <div className="activityTrackControls">
                  {trackSearchOpen && (
                    <div className="activityTrackSearchBox">
                      <input
                        ref={trackSearchRef}
                        type="search"
                        className="activityTrackSearchInput"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="search"
                        aria-label="Filter kartu lacak pesanan"
                        placeholder="Cari nama / meja…"
                        value={trackSearch}
                        onChange={(e) => setTrackSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            if (trackSearch) setTrackSearch('');
                            else setTrackSearchOpen(false);
                          }
                        }}
                      />
                      {trackSearch && (
                        <button
                          type="button"
                          className="activityTrackSearchClear"
                          aria-label="Hapus pencarian lacak pesanan"
                          onClick={() => {
                            setTrackSearch('');
                            trackSearchRef.current?.focus();
                          }}
                        >
                          <X size={14} strokeWidth={2.2} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    className={`activityCircleBtn${trackSearchOpen ? ' isActive' : ''}`}
                    aria-label="Cari di lacak pesanan"
                    aria-pressed={trackSearchOpen}
                    onClick={() => {
                      setTrackSearchOpen((v) => {
                        const next = !v;
                        if (next) {
                          requestAnimationFrame(() => trackSearchRef.current?.focus());
                        }
                        return next;
                      });
                    }}
                  >
                    <Search size={15} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="activityCircleBtn"
                    aria-label="Geser lacak pesanan ke kiri"
                    onClick={() =>
                      trackStripRef.current?.scrollBy({ left: -260, behavior: 'smooth' })
                    }
                  >
                    <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="activityCircleBtn isPrimary"
                    aria-label="Geser lacak pesanan ke kanan"
                    onClick={() =>
                      trackStripRef.current?.scrollBy({ left: 260, behavior: 'smooth' })
                    }
                  >
                    <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div ref={trackStripRef} className="activityTrackStrip" role="list">
                {allOrders
                  .filter((o) => {
                    if (!trackSearch.trim()) return true;
                    const tq = trackSearch.trim().toLowerCase();
                    return `${o.customer_name ?? ''} ${o.table_number ?? ''} ${o.order_number ?? ''}`
                      .toLowerCase()
                      .includes(tq);
                  })
                  .slice(0, 12)
                  .map((order) => {
                    const orderItems: Row[] = order.items ?? [];
                    const totalQty = orderItems.reduce(
                      (acc, item) => acc + Number(item.quantity ?? 1),
                      0,
                    );
                    const done = order.fulfillment === 'served' || order.fulfillment === 'ready';
                    return (
                      <article
                        className="activityTrackTicket"
                        role="listitem"
                        key={`track-${order.id}`}
                      >
                        <div className="activityTrackTicketTop">
                          <strong>
                            {order.customer_name ||
                              (order.table_number
                                ? `Meja ${order.table_number}`
                                : `#${order.order_number}`)}
                          </strong>
                          <span
                            className={`activityTrackBadge ${done ? 'isDone' : 'isCooking'}`}
                          >
                            {order.fulfillment === 'ready'
                              ? 'Siap diambil'
                              : order.fulfillment === 'served'
                                ? 'Selesai'
                                : order.fulfillment === 'preparing'
                                  ? 'Di dapur'
                                  : 'Antrean'}
                          </span>
                        </div>
                        <p className="activityTrackMeta">
                          {order.table_number
                            ? `Meja ${order.table_number} · ${orderTypeLabel(order.order_type)}`
                            : orderTypeLabel(order.order_type)}
                        </p>
                        <time className="activityTrackTime" dateTime={order.created_at}>
                          {new Date(order.created_at).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: 'Asia/Jakarta',
                          })}
                        </time>
                        <ul className="activityTrackItems">
                          {orderItems.slice(0, 3).map((item, idx) => (
                            <li key={idx}>
                              {number(item.quantity)}× {item.name}
                            </li>
                          ))}
                        </ul>
                        {orderItems.length > 3 && (
                          <button
                            type="button"
                            className="activityTrackSeeMore"
                            onClick={() => void openDetail(order)}
                          >
                            Lihat selengkapnya
                          </button>
                        )}
                        <div className="activityTrackFooter">
                          <span>Total pesanan</span>
                          <strong>{number(totalQty || orderItems.length)} item</strong>
                        </div>
                      </article>
                    );
                  })}
                {allOrders.length === 0 && (
                  <p className="muted">Belum ada pesanan untuk dilacak.</p>
                )}
              </div>
            </section>
          </div>
        </div>
        </>
      )}
      {isPhone && data && visibleOrders.length > 0 && (
        <div className="mobileConsumerCards" role="region" aria-label="Daftar pesanan">
          {visibleOrders.map((o) => (
            <article className="mobileConsumerCard" key={o.id}>
              <div className="mobileCardTopRow">
                <div className="mobileCardMain">
                  <strong className="mobileCardTitle">
                    {o.table_number
                      ? `Meja ${o.table_number}`
                      : orderTypeLabel(o.order_type)}{' '}
                    · {o.customer_name || 'Tanpa nama'}
                  </strong>
                  <span className="mobileCardSub">
                    {date(o.created_at)} · {o.order_number}
                    {o.method ? ` · ${paymentLabels[o.method] ?? o.method}` : ''}
                  </span>
                  {o.note && (
                    <span className="mobileCardSub">Catatan: {o.note}</span>
                  )}
                </div>
                <div className="mobileCardPriceCol">
                  <strong className="mobileCardPrice">
                    {rupiah(o.grand_total)}
                  </strong>
                  <span className="mobileCardSub">{o.display_name}</span>
                </div>
              </div>
              <div className="mobileCardFooterRow">
                <div className="mobileCardBadges">
                  {badge(o.status)} {badge(o.fulfillment)}
                  {o.sync_status === 'pending' && (
                    <span className="badge pending">Belum sinkron</span>
                  )}
                </div>
                <div className="mobileCardActionRow">{actions(o)}</div>
              </div>
            </article>
          ))}
        </div>
      )}
      {isPhone && !operational && (!data || visibleOrders.length === 0) && (
        <Table
          className="ordersTable"
          loading={!data && !error}
          illustration={isFiltered ? 'search' : 'orders'}
          rows={[]}
          empty={
            q
              ? 'Pesanan tidak ditemukan'
              : filter === 'all'
                ? 'Belum ada pesanan'
                : 'Tidak ada pesanan dengan status ini'
          }
          emptyDescription={
            q || filter !== 'all'
              ? 'Coba kata kunci atau pilih Semua untuk melihat pesanan lainnya.'
              : 'Pesanan muncul setelah transaksi di kasir.'
          }
          columns={[{ label: 'Pesanan', render: () => null }]}
        />
      )}
      {detail && (
        <Modal
          title={`Detail ${detail.order_number}`}
          subtitle={
            detail.table_number
              ? `Meja ${detail.table_number} · ${detail.customer_name || 'Dine-in'}`
              : orderTypeLabel(detail.order_type)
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
                    <span className="mobileOrderDetailIconBadge" aria-hidden="true">
                      <Receipt size={22} strokeWidth={2} />
                    </span>
                    {badge(detailData.order.status)}
                    <strong>{rupiah(detailData.order.grand_total)}</strong>
                    <small>
                      {detailData.order.order_number} · {date(detailData.order.created_at)}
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
                        <div key={payment.id || idx} className="orderPaymentRow">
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
                      <V8Button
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
                      </V8Button>
                    )}
                  {activeOrder(detail) &&
                    detail.status === 'open' &&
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
            placeholder="Nomor pesanan, meja, nama pelanggan…"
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
            subtitle="Pilih status antrean, tanggal, dan urutan daftar"
            footer={
              <>
                <button
                  type="button"
                  className="mbsBtnSecondary"
                  disabled={
                    draftFilter === defaultFilter &&
                    !draftDateRange.from &&
                    !draftDateRange.to &&
                    draftSortBy === 'newest'
                  }
                  onClick={() => {
                    setDraftFilter(defaultFilter);
                    setDraftDateRange({ from: '', to: '' });
                    setDraftSortBy('newest');
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="mbsBtnPrimary"
                  onClick={() => {
                    setFilter(draftFilter);
                    setDateRange(draftDateRange);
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
              title="Status pesanan"
              name="orders-status"
              value={draftFilter}
              onChange={setDraftFilter}
              options={[
                ...(operational
                  ? [{ value: 'active', label: 'Sedang berjalan' }]
                  : []),
                { value: 'all', label: `Semua (${allOrders.length})` },
                { value: 'queued', label: `Menunggu (${queuedCount})` },
                { value: 'preparing', label: `Disiapkan (${preparingCount})` },
                { value: 'ready', label: `Siap diambil (${readyCount})` },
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
          </MobileBottomSheet>
        </>
      )}
    </>
  );
}
const shiftPaymentSource = (payment: Row) =>
  paymentSourceLabel(payment.method, payment.provider_name || '');

function ShiftReportView({ shiftId }: { shiftId: string }) {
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
  if (error) return <ErrorLine error={error} />;
  if (!data) return <p role="status">Memuat rekap shift…</p>;

  return (
    <div className="shiftPrintArea">
      <div className="shiftPrintHeading shiftSpotlightHero">
        <div>
          <span className="eyebrow">
            Rekap shift {shift.closed_at ? 'selesai' : 'aktif'}
          </span>
          <h2>{shift.display_name}</h2>
          <p className="muted">
            {shift.outlet_name} · {date(shift.opened_at)}
            {shift.closed_at
              ? ` sampai ${date(shift.closed_at)}`
              : ' · Sedang berjalan'}
          </p>
        </div>
        <div className="shiftSpotlightActions">
          <div className="shiftSpotlightStat">
            <small>Kas seharusnya</small>
            <strong>{rupiah(summary.expectedCash)}</strong>
          </div>
          <button type="button" className="printReportBtn" onClick={print}>
            Cetak rekap
          </button>
        </div>
      </div>

      <div className="shiftSummaryGrid">
        <KpiSummaryCard
          label="Total penerimaan"
          icon={<TrendingUp size={18} strokeWidth={1.75} />}
          value={rupiah(summary.paidTotal)}
          detail={`${summary.paidOrders} transaksi dibayar`}
        />
        <KpiSummaryCard
          label="Menu terjual"
          icon={<ReceiptText size={18} strokeWidth={1.75} />}
          value={`${summary.soldQuantity}`}
          detail={`${summary.refundedQuantity} item direfund`}
        />
        <KpiSummaryCard
          label="Selisih kas"
          icon={<Banknote size={18} strokeWidth={1.75} />}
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
          <h2>Detail shift</h2>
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
              <dd>{shift.closed_at ? date(shift.closed_at) : 'Masih aktif'}</dd>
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
          <h2>Rekonsiliasi tunai</h2>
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
            <div className={variance === 0 ? 'valueTotal' : 'valueVariance'}>
              <dt>Selisih</dt>
              <dd>
                {summary.variance === null
                  ? 'Belum dihitung'
                  : rupiah(summary.variance)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="shiftDetailSection spaced">
        <div className="sectionTitle">
          <div>
            <h2>Sumber pembayaran</h2>
            <p className="muted">
              Dipisahkan per akun tujuan, termasuk QRIS dan EDC.
            </p>
          </div>
        </div>
        <Table
          rows={data.payments}
          empty="Belum ada pembayaran pada shift ini"
          columns={[
            {
              label: 'Kanal',
              render: (p) => badge(p.method),
            },
            {
              label: 'Sumber dana',
              render: shiftPaymentSource,
            },
            {
              label: 'Transaksi',
              align: 'right',
              render: (p) => p.count,
            },
            {
              label: 'Penerimaan',
              align: 'right',
              render: (p) => rupiah(p.total),
            },
            {
              label: 'Refund',
              align: 'right',
              render: (p) => rupiah(p.refunded_total),
            },
          ]}
        />
      </section>

      <section className="shiftDetailSection spaced">
        <h3>Produk terjual</h3>
        <Table
          rows={data.products}
          empty="Belum ada produk terjual pada shift ini"
          columns={[
            {
              label: 'Menu',
              render: (p) => p.name,
            },
            {
              label: 'Terjual',
              align: 'right',
              render: (p) => Number(p.sold_quantity),
            },
            {
              label: 'Direfund',
              align: 'right',
              render: (p) => Number(p.refunded_quantity),
            },
            {
              label: 'Nilai',
              align: 'right',
              render: (p) => rupiah(p.total),
            },
          ]}
        />
      </section>

      <section className="shiftDetailSection spaced">
        <h3>Kas masuk / keluar</h3>
        <Table
          rows={data.cashMovements}
          empty="Tidak ada kas masuk atau keluar"
          columns={[
            {
              label: 'Waktu',
              render: (m) => date(m.created_at),
            },
            {
              label: 'Petugas',
              render: (m) => m.display_name,
            },
            { label: 'Alasan', render: (m) => m.reason },
            {
              label: 'Nominal',
              align: 'right',
              render: (m) => rupiah(m.amount),
            },
          ]}
        />
      </section>
      {shift.note && <p className="shiftNote">Catatan: {shift.note}</p>}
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
      subtitle="Rincian kas, pemasukan, dan rekap penjualan shift"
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
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const { data, error } = useData('/shifts', 10000);
  const {
    has,
    changed,
    online,
    offlineQueue,
    openConnectionInfo,
    notificationsControl,
  } = useApp();
  const [modal, setModal] = useState('');
  const [modalShift, setModalShift] = useState<Row | null>(null);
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
      <MobileTopBarPortal active>
        <MobileTopAppBar
          variant="main"
          title={tx('shell.navShifts', 'Shift & kas')}
          subtitle={
            active ? 'Shift kasir sedang aktif' : 'Belum ada shift yang dibuka'
          }
          trailing={
            <>
              <MobileTopAppBarAction
                icon={
                  online ? (
                    <Wifi size={18} strokeWidth={2.1} aria-hidden="true" />
                  ) : (
                    <WifiOff size={18} strokeWidth={2.1} aria-hidden="true" />
                  )
                }
                label={
                  online
                    ? 'Koneksi dan status perangkat'
                    : 'Sedang offline'
                }
                badgeCount={offlineQueue.total}
                statusDot={online ? 'online' : 'offline'}
                onClick={openConnectionInfo}
              />
              {notificationsControl}
              {active ? (
                <MobileTopAppBarPill
                  label="Tutup shift"
                  onClick={() => {
                    setModalShift(active);
                    setModal('close');
                  }}
                />
              ) : has('shifts') ? (
                <MobileTopAppBarPill
                  label="Buka shift"
                  onClick={() => setModal('open')}
                />
              ) : null}
            </>
          }
          secondaryContent={
            <SegmentedTabs
              variant="outline"
              ariaLabel="Tampilan shift"
              value={view}
              onChange={setView}
              options={[
                { value: 'current', label: 'Shift saat ini' },
                { value: 'history', label: 'Riwayat shift' },
              ]}
            />
          }
        />
      </MobileTopBarPortal>
      <ErrorLine error={error} />
      <div className="pageToolbarRow">
        <SegmentedTabs
          variant="outline"
          ariaLabel="Tampilan shift"
          className="desktopTabletTopTabs"
          value={view}
          onChange={setView}
          options={[
            { value: 'current', label: 'Shift saat ini' },
            { value: 'history', label: 'Riwayat shift' },
          ]}
        />
        {/* Buka/tutup shift lives in the global topbar pill; no duplicate here. */}
        {active && (
          <div className="headingActions mobileShiftActionBar">
            <V8Button
              variant="outline"
              type="submit"
              onClick={() => {
                setModalShift(active);
                setModal('cash');
              }}
            >
              Kas masuk / keluar
            </V8Button>
          </div>
        )}
      </div>
      {active && shiftOpenedOnEarlierDay(active.opened_at) && (
        <div className="shiftAgeNotice">
          <Notice tone="info">
            Shift dibuka {date(active.opened_at)} dan belum ditutup. Periksa
            jumlah kas sebelum menutup shift.
          </Notice>
        </div>
      )}
      {view === 'current' ? (
        active ? (
          <section className="shiftCurrentPanel">
            <ShiftReportView shiftId={active.id} />
          </section>
        ) : (
          <Empty
            title="Belum ada shift aktif"
            illustration="sales"
            action={
              has('shifts') ? (
                <V8Button type="submit" onClick={() => setModal('open')}>
                  Buka shift
                </V8Button>
              ) : undefined
            }
          >
            Buka shift untuk mulai mencatat pesanan dan menghitung kas hari ini.
          </Empty>
        )
      ) : (
        <section className="shiftHistoryPanel">
          <div className="sectionTitle">
            <div>
              <h2>Riwayat shift</h2>
              <p className="muted">
                Pilih shift untuk lihat rekap kas, produk, dan sumber dana.
              </p>
            </div>
          </div>
          <Table
            rows={history}
            loading={!data && !error}
            empty="Belum ada shift yang ditutup"
            emptyDescription="Shift yang selesai akan muncul di sini."
            columns={[
              {
                label: 'Petugas',
                render: (s) => s.display_name,
              },
              {
                label: 'Mulai',
                render: (s) => date(s.opened_at),
              },
              {
                label: 'Selesai',
                render: (s) => date(s.closed_at),
              },
              {
                label: 'Kas aktual',
                align: 'right',
                render: (s) => rupiah(s.closing_cash),
              },
              {
                label: 'Selisih',
                align: 'right',
                render: (s) =>
                  rupiah(Number(s.closing_cash) - Number(s.expected_cash)),
              },
              {
                label: 'Tindakan',
                render: (s) => (
                  <button
                    type="button"
                    className="tableActionLink"
                    onClick={() => setSelectedShiftId(s.id)}
                  >
                    Lihat detail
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
