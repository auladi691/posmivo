const randomUUID = () => crypto.randomUUID();
import { describe, expect, it } from 'vitest';
import {
  applyOfflineEvent,
  offlineQuote,
  offlineReceipt,
  type OfflineState,
  type OfflineEvent,
} from './offline.js';
export function fixture(): OfflineState {
  const product = randomUUID(),
    ingredient = randomUUID(),
    recipe = randomUUID(),
    bar = randomUUID(),
    kitchen = randomUUID(),
    user = randomUUID();
  return {
    version: 1,
    lastEventId: null,
    lastOccurredAt: '2026-11-01T00:00:00.000Z',
    orders: [],
    shifts: [],
    cashMovements: [],
    snapshot: {
      id: randomUUID(),
      deviceId: randomUUID(),
      issuedAt: '2026-11-01T00:00:00.000Z',
      resetVersion: 'v1',
      timezone: 'Asia/Jakarta',
      me: {
        user: {
          sub: user,
          organizationId: randomUUID(),
          outletId: randomUUID(),
          displayName: 'Kasir',
          permissions: [
            'sales.create',
            'orders.create',
            'sales.discount',
            'sales.void',
          ],
          features: [
            'offline_sales',
            'catalog',
            'recipes',
            'inventory',
            'payments.cash',
            'shifts',
            'receipts',
          ],
        },
      },
      settings: {
        name: 'Posmivo',
        taxPercent: 10,
        servicePercent: 5,
        allowNegativeStock: false,
        discountPresets: [],
        customerAutoPrint: true,
        productionPrintMode: 'stations',
        barAutoPrint: true,
        kitchenAutoPrint: true,
        barCategoryIds: [bar],
        kitchenCategoryIds: [kitchen],
      },
      catalog: {
        products: [
          {
            id: product,
            name: 'Kopi',
            category_id: bar,
            price: 20000,
            recipe_id: recipe,
            active: true,
          },
        ],
        categories: [
          { id: bar, name: 'Minuman' },
          { id: kitchen, name: 'Makanan' },
        ],
        options: [],
      },
      recipes: [{ id: recipe, product_id: product, yield_quantity: 1 }],
      recipeItems: [
        { recipe_id: recipe, ingredient_id: ingredient, quantity: 10 },
      ],
      ingredients: [
        {
          id: ingredient,
          name: 'Kopi',
          active: true,
          unit_cost: 100,
          requires_expiry: false,
        },
      ],
      stocks: [{ ingredient_id: ingredient, quantity: 1000 }],
    },
  };
}
function event(
  state: OfflineState,
  path: string,
  body: Record<string, unknown>,
  ids = 0,
): OfflineEvent {
  return {
    id: randomUUID(),
    previousId: state.lastEventId,
    occurredAt: '2026-11-01T01:00:00.000Z',
    path,
    body,
    entityIds: Array.from({ length: ids }, () => randomUUID()),
  };
}
function opened() {
  const state = fixture();
  return applyOfflineEvent(
    state,
    event(state, '/shifts', { openingCash: 100000 }),
  ).state;
}
function cart(state: OfflineState, quantity = 1) {
  return {
    items: [{ productId: state.snapshot.catalog.products[0].id, quantity }],
    orderType: 'dine_in',
    tableNumber: '1',
  };
}
describe('offline financial reducer', () => {
  it('adds items to the selected takeaway bill without creating a new one', () => {
    const state = opened();
    const takeaway = { ...cart(state), orderType: 'takeaway', tableNumber: '' };
    const first = applyOfflineEvent(
      state,
      event(state, '/table-orders', takeaway, 1),
    );
    const second = applyOfflineEvent(
      first.state,
      event(first.state, '/table-orders', takeaway, 1),
    );
    const selected = second.state.orders[1]!;
    const beforeAppend = structuredClone(second.state);
    const appended = applyOfflineEvent(
      second.state,
      event(
        second.state,
        '/table-orders',
        { ...takeaway, orderId: selected.id },
        1,
      ),
    );

    expect(appended.state.orders.map(({ id }) => id)).toEqual(
      second.state.orders.map(({ id }) => id),
    );
    expect(appended.state.orders[0]).toEqual(second.state.orders[0]);
    expect(second.state).toEqual(beforeAppend);
    expect(appended.state.orders[1]!.items).toHaveLength(2);
    expect(appended.state.orders[1]!.grand_total).toBe(
      selected.grand_total * 2,
    );
    expect(appended.effect.order?.id).toBe(selected.id);
  });

  it('rejects an explicit bill reference that is unavailable or of another order type', () => {
    const state = opened();
    const existing = applyOfflineEvent(
      state,
      event(state, '/table-orders', cart(state), 1),
    ).state;
    const takeaway = { ...cart(state), orderType: 'takeaway', tableNumber: '' };
    for (const orderId of [randomUUID(), existing.orders[0]!.id]) {
      expect(() =>
        applyOfflineEvent(
          existing,
          event(existing, '/table-orders', { ...takeaway, orderId }, 1),
        ),
      ).toThrow('Muat ulang tagihan aktif');
    }
  });

  it.each(['gofood', 'grabfood'])(
    'quotes %s at normal prices but never silently records it as offline cash',
    (channel) => {
      const state = opened(),
        original = structuredClone(state);
      const data = { ...cart(state), orderType: channel, tableNumber: '' };
      const q = offlineQuote(state, data, '2026-11-01T01:00:00Z');
      expect(q.grandTotal).toBe(
        offlineQuote(
          state,
          { ...data, orderType: 'takeaway' },
          '2026-11-01T01:00:00Z',
        ).grandTotal,
      );
      for (const path of ['/sales', '/table-orders']) {
        expect(() =>
          applyOfflineEvent(
            state,
            event(
              state,
              path,
              {
                ...data,
                transactionId: randomUUID(),
                expectedTotal: q.grandTotal,
                method: 'cash',
                tendered: q.grandTotal,
              },
              path === '/sales' ? 2 : 1,
            ),
          ),
        ).toThrow('memerlukan koneksi internet');
      }
      expect(state).toEqual(original);
    },
  );
  it('does not mutate the saved state before a successful commit', () => {
    const state = opened(),
      original = structuredClone(state),
      input = event(
        state,
        '/sales',
        {
          ...cart(state),
          transactionId: randomUUID(),
          expectedTotal: 23100,
          method: 'cash',
          tendered: 1,
        },
        2,
      );
    expect(() => applyOfflineEvent(state, input)).toThrow('belum cukup');
    expect(state).toEqual(original);
  });
  it('calculates tax/service in the same order and records exact cash change', () => {
    const state = opened(),
      q = offlineQuote(state, cart(state), '2026-11-01T01:00:00Z');
    expect(q.grandTotal).toBe(23100);
    const applied = applyOfflineEvent(
      state,
      event(
        state,
        '/sales',
        {
          ...cart(state),
          transactionId: randomUUID(),
          expectedTotal: q.grandTotal,
          method: 'cash',
          tendered: 30000,
        },
        2,
      ),
    );
    expect(applied.result.change).toBe(6900);
    expect(applied.state.orders[0]!.status).toBe('paid');
    expect(applied.effect.print.map((p) => p.target)).toEqual([
      'bar',
      'customer',
    ]);
    expect(applied.state.snapshot.stocks[0]!.quantity).toBe(990);
    expect(applied.state.shifts[0]!.cash_sales).toBe(23100);
  });
  it('routes food and drinks independently and never creates an empty kitchen ticket', () => {
    const state = opened(),
      food = {
        ...state.snapshot.catalog.products[0],
        id: randomUUID(),
        name: 'Snack',
        category_id: state.snapshot.settings.kitchenCategoryIds[0],
        recipe_id: randomUUID(),
      };
    state.snapshot.catalog.products.push(food);
    state.snapshot.recipes.push({
      id: food.recipe_id,
      product_id: food.id,
      yield_quantity: 1,
    });
    state.snapshot.recipeItems.push({
      ...state.snapshot.recipeItems[0],
      recipe_id: food.recipe_id,
    });
    const applied = applyOfflineEvent(
      state,
      event(
        state,
        '/table-orders',
        {
          ...cart(state),
          items: [...cart(state).items, { productId: food.id, quantity: 1 }],
        },
        2,
      ),
    );
    expect(
      applied.effect.print.map((p) => [p.target, p.itemIds.length]),
    ).toEqual([
      ['bar', 1],
      ['kitchen', 1],
    ]);
  });
  it('rejects missing shift and missing required temperature', () => {
    let state = fixture();
    expect(() =>
      applyOfflineEvent(state, event(state, '/table-orders', cart(state), 1)),
    ).toThrow('Buka shift');
    state = opened();
    state.snapshot.catalog.products[0].temperature_variants = {
      hot: { price: 18000, recipeId: state.snapshot.recipes[0]!.id },
      ice: { price: 22000, recipeId: state.snapshot.recipes[0]!.id },
    };
    expect(() =>
      offlineQuote(state, cart(state), '2026-11-01T01:00:00Z'),
    ).toThrow('Hot atau Ice');
    const c = cart(state);
    expect(
      offlineQuote(
        state,
        { ...c, items: c.items.map((i) => ({ ...i, temperature: 'ice' })) },
        '2026-11-01T01:00:00Z',
      ).grandTotal,
    ).toBe(25410);
  });
  it('keeps split cash paid independently from synchronization; preserves payment receipts', () => {
    let state = opened();
    const openedOrder = applyOfflineEvent(
      state,
      event(state, '/table-orders', cart(state, 2), 1),
    );
    state = openedOrder.state;
    const order = state.orders[0]!;
    const first = applyOfflineEvent(
      state,
      event(state, `/table-orders/${order.id}/pay`, {
        method: 'cash',
        expectedTotal: 46200,
        splitMode: 'amount',
        splitAmount: 20000,
        tendered: 25000,
      }),
    );
    expect(first.result).toMatchObject({
      remainingTotal: 26200,
      status: 'open',
      change: 5000,
    });
    const last = applyOfflineEvent(
      first.state,
      event(first.state, `/table-orders/${order.id}/pay`, {
        method: 'cash',
        expectedTotal: 46200,
        tendered: 30000,
      }),
    );
    expect(last.result).toMatchObject({
      remainingTotal: 0,
      status: 'paid',
      change: 3800,
    });
    const receipt = offlineReceipt(
      last.state,
      order.id,
      first.result.paymentId,
    );
    expect(receipt.paymentReceipt).toMatchObject({
      paidAmount: 20000,
      remainingAfter: 26200,
    });
    expect(receipt.items).toEqual([]);
    expect(last.state.snapshot.stocks[0]!.quantity).toBe(980);
  });
  it('combines mixed payment parts and reconstructs a legacy item receipt', () => {
    const state = opened();
    const { state: orderState } = applyOfflineEvent(
      state,
      event(state, '/table-orders', cart(state, 2), 1),
    );
    const order = orderState.orders[0]!;
    const [item] = order.items;
    const cash = {
      id: randomUUID(), amount: 20000, method: 'cash', status: 'paid',
      split_mode: 'full', idempotency_key: 'checkout:0', receipt_snapshot: {},
    };
    const edc = {
      ...cash, id: randomUUID(), amount: 26200, method: 'edc',
      idempotency_key: 'checkout:1',
    };
    order.payments = [cash, edc];
    const mixed = offlineReceipt(orderState, order.id, edc.id);
    expect(mixed.payments).toEqual([cash, edc]);
    expect(mixed.paymentReceipt).toMatchObject({
      paidAmount: 46200, paidBefore: 0, totalAtPayment: 46200, remainingAfter: 0,
    });

    order.payments = [{
      ...cash,
      amount: 23100,
      split_mode: 'item',
      split_items: [{ orderItemId: item.id, name: 'Kopi', quantity: 1, amount: 23100 }],
    }];
    const legacy = offlineReceipt(orderState, order.id, cash.id);
    expect(legacy.items).toMatchObject([{ id: item.id, quantity: 1, product_name_snapshot: 'Kopi' }]);
    expect(legacy.paymentReceipt).toMatchObject({
      paidAmount: 23100, totalAtPayment: 46200, remainingAfter: 23100,
    });
  });

  it('splits by item with proportional tax and final rounding', () => {
    let state = opened();
    state = applyOfflineEvent(
      state,
      event(state, '/table-orders', cart(state, 3), 1),
    ).state;
    const order = state.orders[0]!,
      path = `/table-orders/${order.id}/pay`;
    const first = applyOfflineEvent(
      state,
      event(state, path, {
        method: 'cash',
        expectedTotal: 69300,
        splitMode: 'item',
        splitItems: [{ orderItemId: order.items[0].id, quantity: 1 }],
        tendered: 30000,
      }),
    );
    expect(first.result.paidAmount).toBe(23100);
    expect(
      offlineReceipt(first.state, order.id, first.result.paymentId).items[0]
        .quantity,
    ).toBe(1);
    expect(() =>
      applyOfflineEvent(
        first.state,
        event(first.state, path, {
          method: 'cash',
          expectedTotal: 69300,
          splitMode: 'item',
          splitItems: [{ orderItemId: order.items[0].id, quantity: 3 }],
          tendered: 70000,
        }),
      ),
    ).toThrow('melebihi');
  });
  it('validates category/date presets and denies discount without permission', () => {
    const state = opened(),
      preset = {
        id: randomUUID(),
        label: 'Opening',
        type: 'percent',
        value: 10,
        active: true,
        autoApply: true,
        categoryIds: state.snapshot.settings.barCategoryIds,
        startDate: '2026-11-01',
        endDate: '2026-11-01',
      };
    state.snapshot.settings.discountPresets.push(preset);
    expect(
      offlineQuote(
        state,
        { ...cart(state), autoDiscount: true },
        '2026-11-01T01:00:00Z',
      ).grandTotal,
    ).toBe(20790);
    expect(
      offlineQuote(
        state,
        { ...cart(state), autoDiscount: true },
        '2026-11-02T01:00:00Z',
      ).grandTotal,
    ).toBe(23100);
    state.snapshot.me.user.permissions = ['sales.create'];
    expect(() =>
      offlineQuote(
        state,
        { ...cart(state), discount: 1 },
        '2026-11-01T01:00:00Z',
      ),
    ).toThrow('akses');
  });
  it('blocks noncash, changed totals, replay disorder and backwards clocks', () => {
    const state = opened(),
      body = {
        ...cart(state),
        transactionId: randomUUID(),
        expectedTotal: 23100,
        method: 'qris_static',
        confirmed: true,
        tendered: 23100,
      };
    expect(() =>
      applyOfflineEvent(state, event(state, '/sales', body, 2)),
    ).toThrow('koneksi internet');
    expect(() =>
      applyOfflineEvent(state, {
        ...event(state, '/shifts', {}),
        previousId: null,
      }),
    ).toThrow('Urutan');
    expect(() =>
      applyOfflineEvent(state, {
        ...event(state, '/shifts', {}),
        occurredAt: '2026-10-31T00:00:00Z',
      }),
    ).toThrow('Jam tablet');
  });
  it('closes shift with accepted cash plus movements, never with partial bills', () => {
    let state = opened();
    const shiftId = state.shifts[0]!.id;
    state = applyOfflineEvent(
      state,
      event(state, `/shifts/${shiftId}/cash`, {
        amount: -10000,
        reason: 'Belanja es',
      }),
    ).state;
    state = applyOfflineEvent(
      state,
      event(
        state,
        '/sales',
        {
          ...cart(state),
          transactionId: randomUUID(),
          expectedTotal: 23100,
          method: 'cash',
          tendered: 23100,
        },
        2,
      ),
    ).state;
    const result = applyOfflineEvent(
      state,
      event(state, `/shifts/${shiftId}/close`, { closingCash: 113000 }),
    );
    expect(result.result.expected_cash).toBe(113100);
  });
  it('prevents stock/recipe shortages before accepting money', () => {
    const state = opened();
    state.snapshot.stocks[0]!.quantity = 0;
    expect(() =>
      applyOfflineEvent(
        state,
        event(
          state,
          '/sales',
          {
            ...cart(state),
            transactionId: randomUUID(),
            expectedTotal: 23100,
            method: 'cash',
            tendered: 23100,
          },
          2,
        ),
      ),
    ).toThrow('tidak mencukupi');
  });
  it('permits a fully discounted cash receipt without fabricating cash received', () => {
    const state = opened();
    const applied = applyOfflineEvent(
      state,
      event(
        state,
        '/sales',
        {
          ...cart(state),
          transactionId: randomUUID(),
          expectedTotal: 0,
          method: 'cash',
          tendered: 0,
          discount: 20000,
          discountType: 'percent',
          discountValue: 100,
        },
        2,
      ),
    );
    expect(applied.state.orders[0]!.status).toBe('paid');
    expect(applied.result.change).toBe(0);
    expect(applied.state.shifts[0]!.cash_sales).toBe(0);
    expect(
      offlineReceipt(applied.state, applied.result.id).order.grand_total,
    ).toBe(0);
  });
  it('shows recipe consumption only to inventory readers and respects production roles', () => {
    let state = opened();
    state.snapshot.me.user.permissions.push('catalog.read');
    state.snapshot.me.user.role = 'cashier';
    state = applyOfflineEvent(
      state,
      event(state, '/table-orders', cart(state, 2), 1),
    ).state;
    const order = state.orders[0]!;
    expect(offlineReceipt(state, order.id).materialStatus).toBe('hidden');
    state.snapshot.me.user.permissions.push('inventory.read');
    expect(offlineReceipt(state, order.id).materials[0].quantity).toBe(20);
    expect(() =>
      applyOfflineEvent(
        state,
        event(state, `/sales/${order.id}/fulfillment`, { status: 'preparing' }),
      ),
    ).toThrow('Akun ini');
    state.snapshot.me.user.role = 'staff';
    state = applyOfflineEvent(
      state,
      event(state, `/sales/${order.id}/fulfillment`, { status: 'preparing' }),
    ).state;
    expect(state.orders[0]!.fulfillment).toBe('preparing');
    expect(() =>
      applyOfflineEvent(
        state,
        event(state, `/sales/${order.id}/fulfillment`, { status: 'served' }),
      ),
    ).toThrow('Urutan');
  });
  it('records offline qris_static payments without inflating physical drawer cash', () => {
    let state = opened();
    state.snapshot.me.user.features.push('payments.qris_static');
    state.snapshot.settings.qrisImageUrl = 'data:image/png;base64,iVBORw0KGgo=';
    state.snapshot.settings.qrisLabel = 'QRIS BCA';
    const shiftId = state.shifts[0]!.id;
    const applied = applyOfflineEvent(
      state,
      event(
        state,
        '/sales',
        {
          ...cart(state),
          transactionId: randomUUID(),
          expectedTotal: 23100,
          method: 'qris_static',
          confirmed: true,
          reference: 'REF-QRIS-01',
          tendered: 23100,
        },
        2,
      ),
    );
    state = applied.state;
    expect(applied.result.change).toBe(0);
    expect(state.orders[0]!.payments[0]).toMatchObject({
      method: 'qris_static',
      provider_name: 'QRIS BCA',
      external_reference: 'REF-QRIS-01',
      amount: 23100,
    });
    expect(state.shifts[0]!.cash_sales ?? 0).toBe(0);
    expect(state.shifts[0]!.payment_summary).toEqual([
      {
        method: 'qris_static',
        provider_name: 'QRIS BCA',
        count: 1,
        total: 23100,
        refunded_count: 0,
        refunded_total: 0,
      },
    ]);
    const closed = applyOfflineEvent(
      state,
      event(state, `/shifts/${shiftId}/close`, { closingCash: 100000 }),
    );
    expect(closed.result.expected_cash).toBe(100000);
  });

  it('records confirmed offline EDC with a configured terminal and reference', () => {
    const state = opened();
    const accountId = randomUUID();
    state.snapshot.settings.paymentAccounts = [{ id: accountId, method: 'edc', label: 'EDC kasir' }];
    const body = {
      ...cart(state),
      transactionId: randomUUID(),
      expectedTotal: 23100,
      method: 'edc',
      accountId,
      confirmed: true,
      tendered: 23100,
    };
    expect(() => applyOfflineEvent(state, event(state, '/sales', body, 2)))
      .toThrow('nomor referensi');
    const applied = applyOfflineEvent(state, event(state, '/sales', {
      ...body, reference: 'EDC-001',
    }, 2));
    expect(applied.state.orders[0]!.payments[0]).toMatchObject({
      method: 'edc', provider_name: 'EDC kasir', external_reference: 'EDC-001',
    });
    expect(Number(applied.state.shifts[0]?.cash_sales ?? 0)).toBe(0);
  });
  it('consumes takeaway-only recipe packaging on takeaway orders but skips it on dine-in', () => {
    let state = opened();
    const cupId = randomUUID();
    state.snapshot.ingredients.push({
      id: cupId,
      name: 'Paper Cups',
      active: true,
      unit_cost: 500,
      requires_expiry: false,
      base_unit: 'pcs',
    });
    state.snapshot.stocks.push({ ingredient_id: cupId, quantity: 100 });
    state.snapshot.recipeItems.push({
      recipe_id: state.snapshot.recipes[0]!.id,
      ingredient_id: cupId,
      quantity: 1,
      takeaway_only: true,
    });
    const dineInQuote = offlineQuote(state, cart(state), '2026-11-01T01:00:00Z');
    expect(dineInQuote.costTotal).toBe(1000);
    const takeawayQuote = offlineQuote(
      state,
      { ...cart(state), orderType: 'takeaway', tableNumber: '' },
      '2026-11-01T01:00:00Z',
    );
    expect(takeawayQuote.costTotal).toBe(1500);
    state = applyOfflineEvent(
      state,
      event(
        state,
        '/sales',
        {
          ...cart(state),
          orderType: 'dine_in',
          tableNumber: '1',
          transactionId: randomUUID(),
          expectedTotal: dineInQuote.grandTotal,
          method: 'cash',
          tendered: dineInQuote.grandTotal,
        },
        2,
      ),
    ).state;
    expect(
      state.snapshot.stocks.find((s) => s.ingredient_id === cupId)!.quantity,
    ).toBe(100);
    state = applyOfflineEvent(
      state,
      event(
        state,
        '/sales',
        {
          ...cart(state),
          orderType: 'takeaway',
          tableNumber: '',
          transactionId: randomUUID(),
          expectedTotal: takeawayQuote.grandTotal,
          method: 'cash',
          tendered: takeawayQuote.grandTotal,
        },
        2,
      ),
    ).state;
    expect(
      state.snapshot.stocks.find((s) => s.ingredient_id === cupId)!.quantity,
    ).toBe(99);
  });
});
