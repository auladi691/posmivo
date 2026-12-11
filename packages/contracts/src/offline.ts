import { z } from 'zod';
import { isDeliveryOrder } from './order-channels.js';
import { orderTypeSchema } from './schemas.js';
import {
  canAdvanceFulfillment,
  nextFulfillmentStatus,
  type FulfillmentStatus,
} from './order-workflow.js';
import { availablePrintTargets, type PrintTarget } from './printing.js';
import { selectPaymentReceipt } from './payment-receipt.js';
import { hasBasicSales, salesAccessEnded, salesAccessEndedMessage } from './index.js';

// These rows use the API's existing snake_case receipt/catalog representation.
export type OfflineRow = Record<string, any>;
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const uuid = z.string().uuid();
const money = z.number().int().min(0).max(100_000_000);
export const offlineCartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: uuid,
        quantity: z.number().int().min(1).max(999),
        optionIds: z.array(uuid).max(20).default([]),
        temperature: z.enum(['hot', 'ice']).optional(),
        note: z.string().trim().max(300).default(''),
      }),
    )
    .min(1)
    .max(100),
  discount: money.default(0),
  discountPresetId: uuid.optional(),
  autoDiscount: z.boolean().optional(),
  discountLabel: z.string().trim().max(80).default(''),
  discountType: z.enum(['', 'fixed', 'percent']).default(''),
  discountValue: z.number().finite().min(0).max(100_000_000).default(0),
  orderType: orderTypeSchema.default('takeaway'),
  orderId: uuid.optional(),
  tableNumber: z.string().trim().max(24).default(''),
  guestCount: z.number().int().min(1).max(99).default(1),
  customerName: z.string().trim().max(120).default(''),
  note: z.string().max(500).default(''),
});
export const offlineEventSchema = z
  .object({
    id: uuid,
    previousId: uuid.nullable(),
    occurredAt: z.string().datetime(),
    path: z.string().max(200),
    body: z.record(z.string(), z.unknown()),
    entityIds: z.array(uuid).max(102),
  })
  .strict();
export type OfflineEvent = z.infer<typeof offlineEventSchema>;
export type OfflineSnapshot = {
  id: string;
  deviceId: string;
  issuedAt: string;
  serverRevision?: string;
  resetVersion: string;
  me: OfflineRow;
  catalog: OfflineRow;
  settings: OfflineRow;
  recipes: OfflineRow[];
  recipeItems: OfflineRow[];
  ingredients: OfflineRow[];
  stocks: OfflineRow[];
  timezone: string;
  parentWorkspaceId?: string | null;
  parentLastEventId?: string | null;
};
export type OfflineState = {
  version: 1;
  snapshot: OfflineSnapshot;
  lastEventId: string | null;
  lastOccurredAt: string;
  orders: OfflineRow[];
  shifts: OfflineRow[];
  cashMovements: OfflineRow[];
};
export type OfflineEffect = {
  order?: OfflineRow;
  shift?: OfflineRow;
  cashMovement?: OfflineRow;
  usage?: Array<{ ingredientId: string; quantity: number; name: string }>;
  print: Array<{ target: PrintTarget; itemIds: string[]; paymentId?: string }>;
};
export class OfflineError extends Error {
  constructor(
    message: string,
    public status = 409,
  ) {
    super(message);
  }
}
function reject(message: string, status = 409): never {
  throw new OfflineError(message, status);
}
function permit(state: OfflineState, permission: string) {
  if (!state.snapshot.me.user.permissions.includes(permission))
    reject('Akun ini tidak memiliki akses untuk tindakan tersebut.', 403);
}
function feature(state: OfflineState, key: string) {
  if (!state.snapshot.me.user.features.includes(key))
    reject('Fitur ini belum diaktifkan untuk outlet.', 403);
}
export function offlineDate(snapshot: OfflineSnapshot, time: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: snapshot.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(time));
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function offlineDiscount(
  preset: OfflineRow,
  lines: OfflineRow[],
  date: string,
) {
  const eligibleSubtotal = lines
    .filter(
      (l) =>
        !preset.categoryIds?.length ||
        preset.categoryIds.includes(l.categoryId),
    )
    .reduce((n, l) => n + l.lineTotal, 0);
  if (
    preset.active === false ||
    (preset.startDate && preset.startDate > date) ||
    (preset.endDate && preset.endDate < date)
  )
    return { applicable: false, eligibleSubtotal: 0, discountTotal: 0 };
  const raw =
    preset.type === 'percent'
      ? Math.round((eligibleSubtotal * preset.value) / 100)
      : Math.round(preset.value);
  const discountTotal = Math.max(
    0,
    Math.min(
      eligibleSubtotal,
      preset.maxDiscount > 0
        ? Math.min(raw, Math.round(preset.maxDiscount))
        : raw,
    ),
  );
  return { applicable: discountTotal > 0, eligibleSubtotal, discountTotal };
}
export function offlineQuote(state: OfflineState, raw: unknown, time: string) {
  const data = offlineCartSchema.parse(raw),
    { snapshot } = state,
    settings = snapshot.settings;
  if (salesAccessEnded(snapshot.me.user.subscription?.activeUntil, Date.parse(time)))
    reject(salesAccessEndedMessage, 403);
  if (
    !snapshot.me.user.permissions.some((p: string) =>
      ['sales.create', 'orders.create'].includes(p),
    )
  )
    reject('Akun tidak dapat membuat pesanan.', 403);
  feature(state, 'offline_sales');
  feature(state, 'catalog');
  const plan = snapshot.me.user.subscription;
  const starter = hasBasicSales(plan?.package);
  if (!starter) feature(state, 'recipes');
  if (starter && (data.tableNumber || isDeliveryOrder(data.orderType)))
    reject('Nomor meja dan pesanan mitra tidak termasuk paket saat ini.', 403);
  if (!starter && data.orderType === 'dine_in' && !data.tableNumber)
    reject('Pilih meja untuk pesanan makan di sini.', 400);
  const usage = new Map<
    string,
    { ingredientId: string; quantity: number; cost: number; name: string }
  >();
  function consume(ingredientId: string, quantity: number) {
    const ingredient = snapshot.ingredients.find(
      (i) => i.id === ingredientId && i.active,
    );
    if (!ingredient)
      reject(
        'Bahan resep tidak tersedia pada data tablet. Sambungkan untuk memperbarui.',
      );
    const prior = usage.get(ingredientId);
    usage.set(ingredientId, {
      ingredientId,
      quantity: (prior?.quantity ?? 0) + quantity,
      cost: Number(ingredient.unit_cost),
      name: ingredient.name,
    });
  }
  const lines = data.items.map((item) => {
    const product = snapshot.catalog.products.find(
      (p: OfflineRow) => p.id === item.productId && p.active !== false,
    );
    if (!product)
      reject(
        'Menu tidak tersedia pada data tablet. Sambungkan untuk memperbarui.',
      );
    let recipeId = starter ? null : product.recipe_id,
      price = Number(product.price),
      name = product.name;
    if (!starter && product.temperature_variants) {
      if (!item.temperature) reject(`Pilih Hot atau Ice untuk ${name}.`, 400);
      const variant = product.temperature_variants[item.temperature];
      if (!variant) reject('Pilihan suhu menu tidak tersedia.');
      recipeId = variant.recipeId;
      price = Number(variant.price);
      name += item.temperature === 'hot' ? ' · Hot' : ' · Ice';
    } else if (!starter && item.temperature)
      reject('Pilihan Hot / Ice menu telah berubah.');
    const recipe = snapshot.recipes.find(
      (r) => r.id === recipeId && r.product_id === product.id,
    );
    const finishedGoods = !recipeId && (plan?.activeUntil || plan?.package === 'free') && product.stock_quantity != null;
    const usesRecipe = !starter && !finishedGoods;
    if (usesRecipe && (!recipe || Number(recipe.yield_quantity) <= 0))
      reject(`Resep ${name} belum siap.`);
    const ingredients = snapshot.recipeItems.filter(
      (r) => r.recipe_id === recipeId,
    );
    if (usesRecipe && !ingredients.length) reject(`Resep ${name} belum memiliki bahan.`);
    const isTakeaway = data.orderType !== 'dine_in';
    ingredients.forEach((i) => {
      if ((i.takeaway_only || i.takeawayOnly) && !isTakeaway) return;
      consume(
        i.ingredient_id,
        (Number(i.quantity) / Number(recipe!.yield_quantity)) * item.quantity,
      );
    });
    if (new Set(item.optionIds).size !== item.optionIds.length)
      reject('Pilihan tambahan tidak boleh berulang.', 400);
    const options = item.optionIds.map((optionId) => {
      const option = snapshot.catalog.options.find(
        (o: OfflineRow) =>
          o.id === optionId &&
          o.product_id === product.id &&
          o.active !== false,
      );
      if (!option) reject('Pilihan tambahan tidak tersedia.');
      price += Number(option.price);
      if (option.ingredient_id) {
        feature(state, 'inventory');
        consume(option.ingredient_id, Number(option.quantity) * item.quantity);
      }
      return {
        id: option.id,
        name: option.name,
        price: Number(option.price),
        ...(option.ingredient_id
          ? {
              ingredientId: option.ingredient_id,
              ingredientQuantity: Number(option.quantity),
            }
          : {}),
      };
    });
    return {
      productId: product.id,
      categoryId: product.category_id ?? null,
      recipeId,
      name,
      quantity: item.quantity,
      note: item.note,
      unitPrice: price,
      lineTotal: price * item.quantity,
      options,
    };
  });
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  let discountTotal = data.discount,
    discountLabel = data.discountLabel,
    discountType: string = data.discountType,
    discountValue = data.discountValue;
  let discountPresetId: string | null = null,
    eligibleDiscountSubtotal = subtotal;
  const date = offlineDate(snapshot, time),
    presets: OfflineRow[] = settings.discountPresets ?? [];
  let preset: OfflineRow | undefined;
  if (data.discountPresetId) {
    preset = presets.find((p) => p.id === data.discountPresetId);
    if (!preset || !offlineDiscount(preset, lines, date).applicable)
      reject('Diskon tidak berlaku untuk pesanan atau tanggal ini.');
  } else if (data.autoDiscount) {
    preset = presets
      .filter((p) => p.autoApply && offlineDiscount(p, lines, date).applicable)
      .sort(
        (a, b) =>
          offlineDiscount(b, lines, date).discountTotal -
          offlineDiscount(a, lines, date).discountTotal,
      )[0];
    discountTotal = 0;
    discountLabel = '';
    discountType = '';
    discountValue = 0;
  }
  if (preset) {
    const evaluated = offlineDiscount(preset, lines, date);
    discountTotal = evaluated.discountTotal;
    eligibleDiscountSubtotal = evaluated.eligibleSubtotal;
    discountLabel = preset.label;
    discountType = preset.type;
    discountValue = preset.value;
    discountPresetId = preset.id;
  }
  if (discountTotal > subtotal) reject('Diskon melebihi subtotal.', 400);
  if (discountTotal) permit(state, 'sales.discount');
  const net = subtotal - discountTotal,
    serviceTotal = Math.round((net * settings.servicePercent) / 100),
    taxTotal = Math.round(((net + serviceTotal) * settings.taxPercent) / 100);
  const grandTotal = net + serviceTotal + taxTotal;
  if (!Number.isSafeInteger(grandTotal) || grandTotal > 100_000_000)
    reject('Total pesanan tidak valid.', 400);
  return {
    lines,
    subtotal,
    discountTotal,
    discountLabel,
    discountType,
    discountValue,
    discountPresetId,
    eligibleDiscountSubtotal,
    serviceTotal,
    taxTotal,
    grandTotal,
    costTotal: Math.round(
      [...usage.values()].reduce((n, u) => n + u.quantity * u.cost, 0),
    ),
    settings,
    usage: [...usage.values()],
  };
}
function totalFields(q: OfflineRow) {
  return {
    subtotal: q.subtotal,
    discount_total: q.discountTotal,
    discount_label: q.discountLabel,
    discount_type: q.discountType,
    discount_value: q.discountValue,
    service_total: q.serviceTotal,
    tax_total: q.taxTotal,
    grand_total: q.grandTotal,
    cost_total: q.costTotal,
  };
}
function paid(order: OfflineRow) {
  return order.payments
    .filter((p: OfflineRow) => p.status === 'paid')
    .reduce((n: number, p: OfflineRow) => n + Number(p.amount), 0);
}
export function offlineOrderView(order: OfflineRow, settings: OfflineRow) {
  return {
    ...order,
    paid_total: paid(order),
    remaining_total: Math.max(0, order.grand_total - paid(order)),
    payment_count: order.payments.length,
    item_count: order.items.reduce(
      (n: number, i: OfflineRow) => n + Number(i.quantity),
      0,
    ),
    item_lines: order.items.length,
    printTargets: availablePrintTargets(
      order.items.map((i: OfflineRow) => i.category_id),
      settings,
    ),
  };
}
export function offlineReceipt(
  state: OfflineState,
  orderId: string,
  paymentId?: string,
) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) reject('Pesanan tidak tersimpan pada tablet ini.', 404);
  const { items, payments, ...row } = order;
  const data: OfflineRow = {
    order: row,
    items,
    payments,
    printRouting: state.snapshot.settings,
    materials: state.snapshot.me.user.permissions.includes('inventory.read')
      ? offlineMaterials(state, order)
      : [],
    materialStatus: state.snapshot.me.user.permissions.includes(
      'inventory.read',
    )
      ? order.status === 'open'
        ? 'planned'
        : 'consumed'
      : 'hidden',
  };
  if (!paymentId) return data;
  return (
    selectPaymentReceipt(data, paymentId) ??
    reject('Pembayaran tidak ditemukan.', 404)
  );
}

/** Pure reducer: caller must persist state, result, event and print jobs atomically. */
export function applyOfflineEvent(input: OfflineState, raw: unknown) {
  const event = offlineEventSchema.parse(raw);
  if ((event.path === '/sales' || event.path === '/table-orders') &&
    salesAccessEnded(input.snapshot.me.user.subscription?.activeUntil, Date.parse(event.occurredAt)))
    reject(salesAccessEndedMessage, 403);
  const orderId =
    event.path === '/table-orders' ? event.body.orderId : event.path.split('/')[2];
  const state: OfflineState = {
    ...input,
    snapshot: { ...input.snapshot, stocks: clone(input.snapshot.stocks) },
    orders: input.orders.map((order) =>
      order.id === orderId ||
      (event.path === '/table-orders' &&
        !orderId &&
        event.body.orderType === 'dine_in' &&
        order.status === 'open' &&
        order.table_number === event.body.tableNumber)
        ? clone(order)
        : order,
    ),
    shifts: clone(input.shifts),
    cashMovements: [...input.cashMovements],
  };
  if (event.previousId !== state.lastEventId)
    reject('Urutan transaksi tablet berubah. Sinkronisasi perlu diperiksa.');
  if (
    new Date(event.occurredAt).getTime() <
    new Date(state.lastOccurredAt).getTime()
  )
    reject('Jam tablet mundur. Periksa tanggal dan waktu tablet.');
  if (
    new Set([event.id, ...event.entityIds]).size !==
    event.entityIds.length + 1
  )
    reject('Nomor transaksi berulang.', 400);
  feature(state, 'offline_sales');
  const body = event.body as OfflineRow,
    effect: OfflineEffect = { print: [] };
  const now = event.occurredAt,
    user = state.snapshot.me.user,
    settings = state.snapshot.settings;
  const starter = hasBasicSales(user.subscription?.package);
  if (starter && (event.path.startsWith('/table-orders') || /^\/shifts\/[^/]+\/cash$/.test(event.path)))
    reject('Fitur ini tidak termasuk paket saat ini.', 403);
  const activeShift = () => state.shifts.find((s) => !s.closed_at);
  const requireShift = () => {
    if (user.features.includes('shifts') && !activeShift())
      reject('Buka shift sebelum membuat pesanan atau menerima pembayaran.');
    return activeShift();
  };
  const getOrder = (orderId: string) => {
    const order = state.orders.find(
      (o) => o.id === orderId && o.status === 'open',
    );
    if (!order) reject('Tagihan aktif tidak ditemukan.', 404);
    return order;
  };
  const print = (
    order: OfflineRow,
    itemIds: string[] = [],
    paymentId?: string,
  ) => {
    if (!user.features.includes('receipts')) return;
    if (paymentId && settings.customerAutoPrint)
      effect.print.push({ target: 'customer', itemIds: [], paymentId });
    if (starter) return;
    const items = order.items.filter((i: OfflineRow) => itemIds.includes(i.id));
    for (const target of availablePrintTargets(
      items.map((i: OfflineRow) => i.category_id),
      settings,
    )) {
      if (target === 'customer') continue;
      if (
        !(target === 'staff'
          ? settings.staffAutoPrint
          : settings[`${target}AutoPrint`])
      )
        continue;
      const ids = items
        .filter(
          (i: OfflineRow) =>
            target === 'staff' ||
            settings[`${target}CategoryIds`]?.includes(i.category_id),
        )
        .map((i: OfflineRow) => i.id);
      if (ids.length) effect.print.push({ target, itemIds: ids });
    }
  };
  let result: OfflineRow;
  if (event.path === '/shifts') {
    permit(state, 'sales.create');
    feature(state, 'shifts');
    const data = z.object({ openingCash: money }).parse(body);
    if (activeShift()) reject('Outlet ini masih memiliki shift terbuka.');
    const shift = {
      id: event.id,
      organization_id: user.organizationId,
      outlet_id: user.outletId,
      user_id: user.id ?? user.sub,
      opening_cash: data.openingCash,
      closing_cash: null,
      expected_cash: null,
      opened_at: now,
      closed_at: null,
      note: '',
      cash_sales: 0,
      cash_movements: 0,
      order_summary: {
        paidOrders: 0,
        refundedOrders: 0,
        voidedOrders: 0,
        paidTotal: 0,
        refundedTotal: 0,
      },
      item_summary: { soldQuantity: 0, refundedQuantity: 0 },
      payment_summary: [],
      product_summary: [],
      display_name: user.displayName ?? user.display_name,
    };
    state.shifts.unshift(shift);
    effect.shift = shift;
    result = shift;
  } else if (/^\/shifts\/[\da-f-]{36}\/(cash|close)$/i.test(event.path)) {
    permit(state, 'sales.create');
    const shift = activeShift();
    if (!shift || shift.id !== event.path.split('/')[2])
      reject('Shift aktif tidak ditemukan.', 404);
    if (event.path.endsWith('/cash')) {
      const data = z
        .object({
          amount: z
            .number()
            .int()
            .min(-100_000_000)
            .max(100_000_000)
            .refine((n) => n !== 0),
          reason: z.string().trim().min(3).max(300),
        })
        .parse(body);
      const movement = {
        id: event.id,
        shift_id: shift.id,
        actor_user_id: user.id ?? user.sub,
        created_at: now,
        ...data,
      };
      state.cashMovements.push(movement);
      shift.cash_movements = Number(shift.cash_movements ?? 0) + data.amount;
      effect.cashMovement = movement;
      result = movement;
    } else {
      const data = z
        .object({ closingCash: money, note: z.string().max(500).default('') })
        .parse(body);
      if (
        state.orders.some((o) => o.shift_id === shift.id && o.status === 'open')
      )
        reject(
          'Lunasi tagihan dengan pembayaran sebagian sebelum menutup shift.',
        );
      Object.assign(shift, {
        closing_cash: data.closingCash,
        note: data.note,
        closed_at: now,
        expected_cash:
          Number(shift.opening_cash) +
          Number(shift.cash_sales ?? 0) +
          Number(shift.cash_movements ?? 0),
      });
      result = shift;
    }
    effect.shift = shift;
  } else if (event.path === '/table-orders' || event.path === '/sales') {
    const direct = event.path === '/sales';
    if (direct) permit(state, 'sales.create');
    const shift = requireShift(),
      data = offlineCartSchema.parse(body),
      q = offlineQuote(state, data, now);
    if (isDeliveryOrder(data.orderType))
      reject(
        'Pesanan GrabFood/GoFood memerlukan koneksi internet dan pembayaran mitra.',
        400,
      );
    if (event.entityIds.length !== q.lines.length + (direct ? 1 : 0))
      reject('Nomor item transaksi tidak lengkap.', 400);
    let order: OfflineRow | undefined;
    if (!direct && data.orderId) {
      order = state.orders.find(
        (o) =>
          o.id === data.orderId &&
          o.status === 'open' &&
          o.order_type === data.orderType,
      );
      if (!order)
        reject(
          'Tagihan ini sudah dibayar atau dibatalkan. Muat ulang tagihan aktif.',
        );
    } else if (!direct && data.orderType === 'dine_in') {
      order = state.orders.find(
        (o) =>
          o.status === 'open' &&
          o.order_type === 'dine_in' &&
          o.table_number === data.tableNumber,
      );
    }
    const items = q.lines.map((line, i) => ({
      id: event.entityIds[i]!,
      product_id: line.productId,
      recipe_id: line.recipeId,
      category_id: line.categoryId,
      product_name_snapshot: line.name,
      quantity: line.quantity,
      paid_quantity: 0,
      unit_price: line.unitPrice,
      line_total: line.lineTotal,
      modifiers: line.options,
      note: line.note,
    }));
    if (order) {
      for (const key of [
        'subtotal',
        'discount_total',
        'service_total',
        'tax_total',
        'grand_total',
        'cost_total',
      ])
        order[key] =
          Number(order[key]) +
          Number(totalFields(q)[key as keyof ReturnType<typeof totalFields>]);
      order.discount_label = [order.discount_label, q.discountLabel]
        .filter(Boolean)
        .join(', ');
      order.discount_type =
        order.discount_type &&
        q.discountType &&
        order.discount_type !== q.discountType
          ? 'mixed'
          : q.discountType || order.discount_type;
      order.discount_value = Number(order.discount_value) + q.discountValue;
      order.items.push(...items);
      order.customer_name = data.customerName || order.customer_name;
      order.note = data.note || order.note;
      order.guest_count = data.guestCount;
    } else {
      const orderId = direct ? uuid.parse(body.transactionId) : event.id;
      if (state.orders.some((o) => o.id === orderId))
        reject('Nomor transaksi telah digunakan.');
      order = {
        id: orderId,
        organization_id: user.organizationId,
        outlet_id: user.outletId,
        device_id: state.snapshot.deviceId,
        cashier_user_id: user.id ?? user.sub,
        order_number: `${direct ? 'K' : data.orderType === 'dine_in' ? 'M' : 'S'}-${orderId.replaceAll('-', '').slice(0, 12).toUpperCase()}`,
        status: 'open',
        fulfillment: 'queued',
        created_at: now,
        client_created_at: now,
        shift_id: null,
        order_type: data.orderType,
        table_number: data.orderType === 'dine_in' ? data.tableNumber : '',
        guest_count: data.guestCount,
        customer_name: data.customerName,
        note: data.note,
        receipt_settings: settings,
        display_name: user.displayName ?? user.display_name,
        outlet_name:
          state.snapshot.me.outlets?.find(
            (o: OfflineRow) => o.id === user.outletId,
          )?.name ?? '',
        items,
        payments: [],
        ...totalFields(q),
      };
      state.orders.push(order);
    }
    order.updated_at = now;
    order.fulfillment = 'queued';
    effect.order = order;
    result = {
      ...offlineOrderView(order, settings),
      ticketItemIds: items.map((i) => i.id),
    };
    print(
      order,
      items.map((i) => i.id),
    );
    if (direct) {
      if (body.expectedTotal !== q.grandTotal)
        reject('Total pembayaran berubah. Periksa kembali.');
      const paymentId = event.entityIds.at(-1)!;
      const payment = cashPayment(
        state,
        order,
        { ...body, splitMode: 'full' },
        paymentId,
        now,
        event.id,
      );
      order.shift_id = shift?.id ?? null;
      order.status = 'paid';
      order.items.forEach((i: OfflineRow) => {
        i.paid_quantity = i.quantity;
      });
      if (shift) {
        addShiftPayment(shift, payment);
        effect.shift = shift;
      }
      effect.usage = consumeOrder(state, order, now);
      if (shift) addShiftPaid(shift, order);
      print(order, [], paymentId);
      result = {
        id: order.id,
        orderNumber: order.order_number,
        total: q.grandTotal,
        change: payment.tendered - payment.amount,
        paymentId,
      };
    }
  } else if (
    /^\/table-orders\/[\da-f-]{36}\/(pay|discount|cancel)$/i.test(event.path)
  ) {
    permit(state, 'sales.create');
    const order = getOrder(event.path.split('/')[2]!);
    if (event.path.endsWith('/pay')) {
      const shift = requireShift();
      if (body.expectedTotal !== Number(order.grand_total))
        reject('Total tagihan berubah. Periksa kembali.');
      const payment = cashPayment(state, order, body, event.id, now, event.id);
      order.shift_id = order.shift_id ?? shift?.id ?? null;
      order.cashier_user_id = user.id ?? user.sub;
      if (shift) {
        addShiftPayment(shift, payment);
        effect.shift = shift;
      }
      const remainingTotal = Number(order.grand_total) - paid(order);
      if (!remainingTotal) {
        order.status = 'paid';
        order.items.forEach((i: OfflineRow) => {
          i.paid_quantity = i.quantity;
        });
        effect.usage = consumeOrder(state, order, now);
        if (shift) addShiftPaid(shift, order);
      }
      print(order, [], payment.id);
      result = {
        id: order.id,
        paymentId: payment.id,
        orderNumber: order.order_number,
        status: order.status,
        total: Number(order.grand_total),
        paidAmount: payment.amount,
        paidTotal: paid(order),
        remainingTotal,
        change: payment.tendered - payment.amount,
      };
    } else if (event.path.endsWith('/discount')) {
      permit(state, 'sales.discount');
      const data = z
        .object({
          type: z.enum(['fixed', 'percent']),
          value: z.number().finite().min(0).max(100_000_000),
          presetId: uuid.optional(),
          expectedTotal: money,
        })
        .parse(body);
      if (data.expectedTotal !== Number(order.grand_total))
        reject('Total tagihan berubah.');
      if (
        (data.type === 'percent' && data.value > 100) ||
        (data.type === 'fixed' && !Number.isInteger(data.value))
      )
        reject('Nilai diskon tidak valid.', 400);
      let value = data.value,
        type = data.type,
        discount =
          type === 'percent'
            ? Math.round((order.subtotal * value) / 100)
            : value,
        label = type === 'percent' && value ? `Diskon ${value}%` : '';
      if (data.presetId) {
        const preset = settings.discountPresets.find(
          (p: OfflineRow) => p.id === data.presetId,
        );
        const evaluation =
          preset &&
          offlineDiscount(
            preset,
            order.items.map((i: OfflineRow) => ({
              lineTotal: Number(i.line_total),
              categoryId: i.category_id,
            })),
            offlineDate(state.snapshot, now),
          );
        if (!evaluation?.applicable)
          reject('Diskon tidak berlaku untuk pesanan ini.');
        discount = evaluation.discountTotal;
        value = preset.value;
        type = preset.type;
        label = preset.label;
      }
      if (discount > order.subtotal) reject('Diskon melebihi subtotal.', 400);
      const net = order.subtotal - discount,
        service = Math.round(
          (net * order.receipt_settings.servicePercent) / 100,
        ),
        tax = Math.round(
          ((net + service) * order.receipt_settings.taxPercent) / 100,
        );
      const total = net + service + tax;
      const paidTotal = paid(order);
      if (total < paidTotal)
        reject('Diskon membuat total di bawah pembayaran yang sudah diterima.');
      Object.assign(order, {
        discount_total: discount,
        discount_label: label,
        discount_type: discount ? type : '',
        discount_value: value,
        service_total: service,
        tax_total: tax,
        grand_total: total,
      });
      if (total === paidTotal && paidTotal > 0) {
        order.status = 'paid';
        order.items.forEach((item: OfflineRow) => { item.paid_quantity = item.quantity; });
        order.cashier_user_id = user.id ?? user.sub;
        effect.usage = consumeOrder(state, order, now);
        const shift = state.shifts.find((row) => row.id === order.shift_id);
        if (shift) {
          addShiftPaid(shift, order);
          effect.shift = shift;
        }
      }
      result = order;
    } else {
      permit(state, 'sales.void');
      if (paid(order))
        reject(
          'Tagihan yang sudah menerima uang tidak dapat dibatalkan saat offline.',
        );
      order.status = 'voided';
      result = order;
    }
    order.updated_at = now;
    effect.order = order;
  } else if (/^\/sales\/[\da-f-]{36}\/fulfillment$/i.test(event.path)) {
    permit(state, 'catalog.read');
    const order = state.orders.find(
      (o) =>
        o.id === event.path.split('/')[2] &&
        (o.status === 'paid' ||
          (o.status === 'open' && o.order_type === 'dine_in')),
    );
    if (!order) reject('Pesanan aktif tidak ditemukan.', 404);
    const data = z
      .object({ status: z.enum(['preparing', 'ready', 'served']) })
      .parse(body);
    const current = order.fulfillment as FulfillmentStatus;
    if (current === 'served' || nextFulfillmentStatus[current] !== data.status)
      reject('Urutan status pesanan tidak valid.');
    if (!canAdvanceFulfillment(user.role, current))
      reject('Akun ini tidak dapat mengubah status produksi pesanan.', 403);
    order.fulfillment = data.status;
    order.updated_at = now;
    effect.order = order;
    result = { ok: true };
  } else reject('Tindakan ini memerlukan koneksi internet.', 503);
  state.lastEventId = event.id;
  state.lastOccurredAt = now;
  return { state, result, effect };
}

function cashPayment(
  state: OfflineState,
  order: OfflineRow,
  raw: OfflineRow,
  paymentId: string,
  now: string,
  key: string,
) {
  permit(state, 'sales.create');
  if (state.snapshot.me.user.subscription?.package === 'free' && raw.method === 'edc')
    reject('Pembayaran EDC tersedia mulai dari Paket Pro.', 403);
  if (isDeliveryOrder(order.order_type))
    reject(
      'Pesanan GrabFood/GoFood memerlukan koneksi internet dan pembayaran mitra.',
      400,
    );
  if (
    !['cash', 'qris_static', 'edc'].includes(raw.method) ||
    raw.payments?.some((p: OfflineRow) => p.method !== raw.method)
  )
    reject('Metode ini memerlukan koneksi internet.', 400);
  if (raw.method === 'cash') {
    feature(state, 'payments.cash');
  } else if (raw.method === 'qris_static' && !state.snapshot.me.user.features.includes('payments.qris_static')) {
    reject(
      'Fitur pembayaran QRIS statis belum diaktifkan atau memerlukan koneksi internet.',
      403,
    );
  }
  const remaining = Number(order.grand_total) - paid(order);
  if (remaining < 0 || (remaining === 0 && order.payments.length))
    reject('Tagihan sudah lunas.');
  const mode = z
    .enum(['full', 'item', 'equal', 'amount'])
    .default('full')
    .parse(raw.splitMode);
  let amount = remaining,
    note = z.string().max(160).default('').parse(raw.splitNote);
  const selected: OfflineRow[] = [];
  if (mode === 'amount' || mode === 'equal') {
    if (raw.splitCount !== undefined)
      z.number().int().min(2).max(50).parse(raw.splitCount);
    amount =
      raw.splitAmount === undefined && mode === 'equal'
        ? Math.max(1, Math.floor(remaining / (raw.splitCount ?? 2)))
        : money.parse(raw.splitAmount);
    if (amount <= 0 || amount > remaining)
      reject('Nominal pembayaran tidak sesuai sisa tagihan.', 400);
    note ||=
      mode === 'equal'
        ? `Bagi rata (${raw.splitCount ?? 2} orang)`
        : 'Bagi nominal';
  } else if (mode === 'item') {
    const items = z
      .array(
        z.object({
          orderItemId: uuid,
          quantity: z.number().int().min(1).max(999),
        }),
      )
      .min(1)
      .max(100)
      .parse(raw.splitItems);
    if (new Set(items.map((i) => i.orderItemId)).size !== items.length)
      reject('Pilihan item berulang.', 400);
    const unpaid = order.items.reduce(
      (n: number, i: OfflineRow) =>
        n +
        Math.max(0, Number(i.quantity) - Number(i.paid_quantity)) *
          Number(i.unit_price),
      0,
    );
    let selectedSubtotal = 0;
    for (const requested of items) {
      const item = order.items.find(
        (i: OfflineRow) => i.id === requested.orderItemId,
      );
      if (
        !item ||
        requested.quantity > Number(item.quantity) - Number(item.paid_quantity)
      )
        reject('Jumlah item melebihi yang belum dibayar.');
      const sub = requested.quantity * Number(item.unit_price);
      selectedSubtotal += sub;
      selected.push({
        orderItemId: item.id,
        name: item.product_name_snapshot,
        quantity: requested.quantity,
        amount: sub,
      });
      item.paid_quantity = Number(item.paid_quantity) + requested.quantity;
    }
    amount =
      selectedSubtotal >= unpaid
        ? remaining
        : Math.min(
            remaining - 1,
            Math.max(1, Math.round((selectedSubtotal / unpaid) * remaining)),
          );
    if (amount <= 0) reject('Gunakan bagi nominal untuk sisa tagihan.');
    note ||=
      `Bagi per item (${selected.map((i) => `${i.quantity}× ${i.name}`).join(', ')})`.slice(
        0,
        160,
      );
  }
  if (raw.splitAmount !== undefined && raw.splitAmount !== amount)
    reject('Nominal pembagian tidak sesuai perhitungan.', 400);
  const part = Array.isArray(raw.payments) ? raw.payments[0] : undefined;
  let tendered = money.parse(raw.tendered ?? part?.tendered ?? amount);
  let providerName = '';
  let externalReference = '';
  if (raw.method === 'cash') {
    tendered = money.parse(raw.tendered);
    if (tendered < amount) reject('Uang diterima belum cukup.', 400);
    if (
      raw.payments &&
      (raw.payments.length !== 1 ||
        raw.payments[0].amount !== amount ||
        raw.payments[0].tendered !== tendered)
    )
      reject('Pembagian pembayaran tunai tidak sesuai.', 400);
  } else {
    const confirmed = (part?.confirmed ?? raw.confirmed) === true;
    if (!confirmed)
      reject(
        'Konfirmasi pembayaran nontunai sebelum mencatat transaksi.',
        400,
      );
    const settings = state.snapshot.settings ?? {};
    const accounts: OfflineRow[] = Array.isArray(settings.paymentAccounts)
      ? settings.paymentAccounts
      : [];
    const accountId = part?.accountId ?? raw.accountId;
    const account = accountId
      ? accounts.find(
          (a: OfflineRow) => a.id === accountId && a.method === raw.method,
        )
      : settings.qrisImageUrl
        ? undefined
        : accounts.find(
            (a: OfflineRow) =>
              a.method === 'qris_static' && Boolean(a.imageUrl),
          );
    if (accountId && !account)
      reject('Pilihan pembayaran berubah. Muat ulang kasir.');
    if (raw.method === 'edc' && !(accountId && account))
      reject('Pilih mesin EDC yang sudah diatur.', 400);
    if (raw.method === 'qris_static' && !(account?.imageUrl || (!accountId && settings.qrisImageUrl)))
      reject('Gambar QRIS belum dikonfigurasi.');
    if (tendered !== amount)
      reject('Nominal nontunai harus sesuai porsi tagihan.', 400);
    if (
      raw.payments &&
      (raw.payments.length !== 1 ||
        raw.payments[0].amount !== amount ||
        (raw.payments[0].tendered ?? amount) !== amount)
    )
      reject('Pembagian pembayaran nontunai tidak sesuai.', 400);
    providerName = String(account?.label ?? settings.qrisLabel ?? 'QRIS');
    externalReference = z.string().trim().max(120).parse(part?.reference ?? raw.reference ?? '');
    if (raw.method === 'edc' && !externalReference)
      reject('Masukkan nomor referensi dari mesin EDC untuk pembayaran offline.', 400);
  }
  const { items, payments, ...row } = order;
  const payment = {
    id: paymentId,
    order_id: order.id,
    method: raw.method,
    status: 'paid',
    amount,
    tendered,
    external_reference: externalReference,
    provider_name: providerName,
    split_mode: mode,
    split_note: note,
    split_items: selected,
    paid_at: now,
    created_at: now,
    idempotency_key: `${key}:0`,
    receipt_snapshot: {
      groupId: paymentId,
      order: {
        ...clone(row),
        status: remaining - amount === 0 ? 'paid' : 'open',
      },
      items: clone(items),
      totalAtPayment: Number(order.grand_total),
      paidBefore: paid(order),
      remainingAfter: remaining - amount,
    },
  };
  order.payments.push(payment);
  return payment;
}
function consumeOrder(state: OfflineState, order: OfflineRow, now: string) {
  const { snapshot } = state;
  const plan = snapshot.me.user.subscription;
  if (plan?.activeUntil || plan?.package === 'free') {
    for (const item of order.items) {
      const product = snapshot.catalog.products.find((p: OfflineRow) => p.id === item.product_id);
      if (product?.stock_quantity == null) continue;
      const balance = Number(product.stock_quantity) - Number(item.quantity);
      if (balance < 0 && !snapshot.settings.allowNegativeStock)
        reject(`Stok produk jadi ${product.name} tidak cukup.`);
      product.stock_quantity = balance;
    }
  }
  if (hasBasicSales(plan?.package)) return [];
  const usage = new Map<
    string,
    { ingredientId: string; quantity: number; name: string }
  >();
  const add = (id: string, quantity: number) => {
    const ingredient = state.snapshot.ingredients.find((i) => i.id === id);
    if (!ingredient) reject('Data bahan untuk pesanan ini belum tersedia.');
    const old = usage.get(id);
    usage.set(id, {
      ingredientId: id,
      quantity: (old?.quantity ?? 0) + quantity,
      name: ingredient.name,
    });
  };
  const isTakeaway = order.order_type !== 'dine_in';
  for (const item of order.items) {
    const recipe = state.snapshot.recipes.find((r) => r.id === item.recipe_id);
    if (!recipe && (item.recipe_id || !state.snapshot.me.user.subscription?.activeUntil))
      reject(
        'Resep tagihan belum tersimpan. Sambungkan tablet sebelum membayar.',
      );
    state.snapshot.recipeItems
      .filter((r) => recipe && r.recipe_id === recipe.id)
      .forEach((r) => {
        if ((r.takeaway_only || r.takeawayOnly) && !isTakeaway) return;
        add(
          r.ingredient_id,
          (Number(r.quantity) / Number(recipe?.yield_quantity)) *
            Number(item.quantity),
        );
      });
    item.modifiers.forEach((o: OfflineRow) => {
      if (o.ingredientId)
        add(
          o.ingredientId,
          Number(o.ingredientQuantity) * Number(item.quantity),
        );
    });
  }
  for (const u of usage.values()) {
    const stock = state.snapshot.stocks.find(
      (s) => s.ingredient_id === u.ingredientId,
    );
    const ingredient = state.snapshot.ingredients.find(
      (i) => i.id === u.ingredientId,
    )!;
    const quantity = Number(stock?.quantity ?? 0);
    const allowNegative = state.snapshot.settings.allowNegativeStock;
    if (!allowNegative && quantity + 0.00001 < u.quantity)
      reject(
        `Stok ${u.name} pada tablet tidak mencukupi. Sambungkan untuk memperbarui.`,
      );
    if (ingredient.requires_expiry) {
      const date = offlineDate(state.snapshot, now);
      const batches: OfflineRow[] = (stock?.batches ?? []).filter(
        (b: OfflineRow) => String(b.expires_at).slice(0, 10) >= date,
      );
      if (
        !allowNegative &&
        batches.reduce((n, b) => n + Number(b.remaining_quantity), 0) +
          0.00001 <
          u.quantity
      )
        reject(`Stok layak pakai ${u.name} tidak mencukupi.`);
      let remaining = u.quantity;
      for (const batch of batches) {
        const taken = Math.min(remaining, Number(batch.remaining_quantity));
        batch.remaining_quantity = Number(batch.remaining_quantity) - taken;
        remaining -= taken;
        if (remaining <= 0) break;
      }
    }
    if (stock) stock.quantity = quantity - u.quantity;
  }
  order.cost_total = Math.round(
    [...usage.values()].reduce(
      (sum, item) =>
        sum +
        item.quantity *
          Number(
            state.snapshot.ingredients.find((i) => i.id === item.ingredientId)
              ?.unit_cost ?? 0,
          ),
      0,
    ),
  );
  return [...usage.values()];
}

function addShiftPayment(shift: OfflineRow, payment: OfflineRow) {
  const amount = Number(payment.amount);
  const method = String(payment.method ?? 'cash');
  const providerName = String(payment.provider_name ?? '');
  if (method === 'cash') {
    shift.cash_sales = Number(shift.cash_sales ?? 0) + amount;
  }
  shift.payment_summary ??= [];
  let entry = shift.payment_summary.find(
    (p: OfflineRow) =>
      p.method === method && String(p.provider_name ?? '') === providerName,
  );
  if (!entry) {
    entry = {
      method,
      provider_name: providerName,
      count: 0,
      total: 0,
      refunded_count: 0,
      refunded_total: 0,
    };
    shift.payment_summary.push(entry);
  }
  entry.count = Number(entry.count) + 1;
  entry.total = Number(entry.total) + amount;
}
function addShiftPaid(shift: OfflineRow, order: OfflineRow) {
  shift.order_summary ??= {
    paidOrders: 0,
    paidTotal: 0,
    refundedOrders: 0,
    refundedTotal: 0,
    voidedOrders: 0,
  };
  shift.item_summary ??= { soldQuantity: 0, refundedQuantity: 0 };
  shift.product_summary ??= [];
  shift.order_summary.paidOrders = Number(shift.order_summary.paidOrders) + 1;
  shift.order_summary.paidTotal =
    Number(shift.order_summary.paidTotal) + Number(order.grand_total);
  for (const item of order.items) {
    shift.item_summary.soldQuantity =
      Number(shift.item_summary.soldQuantity) + Number(item.quantity);
    let product = shift.product_summary.find(
      (p: OfflineRow) => p.name === item.product_name_snapshot,
    );
    if (!product) {
      product = {
        name: item.product_name_snapshot,
        sold_quantity: 0,
        refunded_quantity: 0,
        total: 0,
      };
      shift.product_summary.push(product);
    }
    product.sold_quantity =
      Number(product.sold_quantity) + Number(item.quantity);
    product.total = Number(product.total) + Number(item.line_total);
  }
}
export function offlineShiftReport(state: OfflineState, shiftId: string) {
  const shift = state.shifts.find((s) => s.id === shiftId);
  if (!shift) reject('Shift tidak tersimpan di tablet.', 404);
  const cashRefunds = Number(
    shift.payment_summary?.find((p: OfflineRow) => p.method === 'cash')
      ?.refunded_total ?? 0,
  );
  const movementTotal = Number(shift.cash_movements ?? 0),
    expectedCash = shift.closed_at
      ? Number(shift.expected_cash)
      : Number(shift.opening_cash) +
        Number(shift.cash_sales ?? 0) +
        movementTotal;
  const actualCash = shift.closed_at ? Number(shift.closing_cash) : null;
  return {
    shift,
    summary: {
      ...(shift.order_summary ?? {}),
      ...(shift.item_summary ?? {}),
      cashSales: Number(shift.cash_sales ?? 0) + cashRefunds,
      cashRefunds,
      movementTotal,
      expectedCash,
      actualCash,
      variance: actualCash === null ? null : actualCash - expectedCash,
    },
    payments: shift.payment_summary ?? [],
    products: shift.product_summary ?? [],
    cashMovements: state.cashMovements.filter((m) => m.shift_id === shiftId),
    offlineReport: true,
  };
}

function offlineMaterials(state: OfflineState, order: OfflineRow) {
  const materials = new Map<string, OfflineRow>();
  const add = (id: string, quantity: number) => {
    const ingredient = state.snapshot.ingredients.find((i) => i.id === id);
    if (!ingredient) return;
    const prior = materials.get(id);
    materials.set(id, {
      ingredient_id: id,
      name: ingredient.name,
      base_unit: ingredient.base_unit,
      quantity: Number(prior?.quantity ?? 0) + quantity,
    });
  };
  const isTakeaway = order.order_type !== 'dine_in';
  for (const item of order.items) {
    const recipe = state.snapshot.recipes.find((r) => r.id === item.recipe_id);
    if (recipe)
      state.snapshot.recipeItems
        .filter((i) => i.recipe_id === recipe.id)
        .forEach((i) => {
          if ((i.takeaway_only || i.takeawayOnly) && !isTakeaway) return;
          add(
            i.ingredient_id,
            (Number(i.quantity) / Number(recipe.yield_quantity)) *
              Number(item.quantity),
          );
        });
    (item.modifiers ?? []).forEach((option: OfflineRow) => {
      if (option.ingredientId)
        add(
          option.ingredientId,
          Number(option.ingredientQuantity) * Number(item.quantity),
        );
    });
  }
  return [...materials.values()].sort((a, b) => a.name.localeCompare(b.name));
}
