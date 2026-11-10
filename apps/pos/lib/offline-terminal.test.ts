import { describe, it, expect } from 'vitest';
import { applyOfflineEvent, type OfflineState } from '@pos/contracts/offline';
import { OfflineTerminal, type TerminalStatus } from './offline-terminal';
const id = () => crypto.randomUUID();
function state(): OfflineState {
  const product = id(),
    recipe = id(),
    ingredient = id(),
    category = id();
  return {
    version: 1,
    lastEventId: null,
    lastOccurredAt: new Date().toISOString(),
    orders: [],
    shifts: [],
    cashMovements: [],
    snapshot: {
      id: id(),
      deviceId: id(),
      issuedAt: new Date().toISOString(),
      resetVersion: '',
      timezone: 'Asia/Jakarta',
      me: {
        user: {
          sub: id(),
          organizationId: id(),
          outletId: id(),
          displayName: 'Kasir',
          permissions: [
            'sales.create',
            'catalog.read',
            'sales.discount',
            'sales.void',
          ],
          features: [
            'offline_sales',
            'catalog',
            'recipes',
            'inventory',
            'payments.cash',
            'receipts',
            'shifts',
          ],
        },
      },
      settings: {
        name: 'Halmit',
        taxPercent: 0,
        servicePercent: 0,
        allowNegativeStock: false,
        discountPresets: [],
        customerAutoPrint: true,
        productionPrintMode: 'stations',
        barAutoPrint: true,
        kitchenAutoPrint: true,
        barCategoryIds: [category],
        kitchenCategoryIds: [id()],
      },
      catalog: {
        products: [
          {
            id: product,
            name: 'Kopi',
            price: 20000,
            recipe_id: recipe,
            category_id: category,
            active: true,
          },
        ],
        categories: [{ id: category, name: 'Minuman' }],
        options: [],
      },
      recipes: [{ id: recipe, product_id: product, yield_quantity: 1 }],
      recipeItems: [
        { recipe_id: recipe, ingredient_id: ingredient, quantity: 10 },
      ],
      ingredients: [
        { id: ingredient, name: 'Kopi', unit_cost: 100, active: true },
      ],
      stocks: [{ ingredient_id: ingredient, quantity: 1000 }],
    },
  };
}
async function harness() {
  let saved: { revision: number; value: string } | null = null,
    online = true,
    failWrite = false,
    loseAck = false,
    prints = 0,
    uncertain = false,
    status: TerminalStatus | undefined;
  let server = state();
  const results = new Map<string, unknown>();
  const remote = async (
    path: string,
    method = 'GET',
    body?: any,
    key?: string,
  ): Promise<any> => {
    if (!online) throw Error('Network unavailable');
    if (path === '/auth/me') return structuredClone(server.snapshot.me);
    if (path === '/offline/workspace') return structuredClone(server);
    if (path === '/offline/replay') {
      if (results.has(key!)) return results.get(key!);
      const applied = applyOfflineEvent(server, body.event);
      server = applied.state;
      const response = { eventId: body.event.id, result: applied.result };
      results.set(key!, response);
      if (loseAck) {
        loseAck = false;
        throw Error('ACK lost');
      }
      return response;
    }
    if (path === '/auth/logout') return {};
    throw Error(`Unexpected remote ${path}`);
  };
  const deps = {
    read: async () => (saved ? structuredClone(saved) : null),
    write: async (revision: number, value: string) => {
      if (failWrite) throw Error('Disk full');
      expect(revision).toBe(saved?.revision ?? 0);
      saved = { revision: revision + 1, value };
      return revision + 1;
    },
    remote,
    device: async () => server.snapshot.deviceId,
    shell: async () => {},
    print: async () => {
      prints++;
      if (uncertain)
        throw Object.assign(Error('Lost after bytes'), {
          deliveryState: 'unknown',
        });
    },
    uuid: id,
    now: Date.now,
    status: (s: TerminalStatus) => {
      status = s;
    },
  };
  const terminal = new OfflineTerminal(deps);
  await terminal.request({ path: '/auth/me', method: 'GET' });
  for (let i = 0; i < 50 && !status?.ready; i++)
    await new Promise((resolve) => setTimeout(resolve, 0));
  expect(status?.ready).toBe(true);
  await terminal.request({
    path: '/shifts',
    method: 'POST',
    body: { openingCash: 100000 },
    key: id(),
  });
  await terminal.sync();
  const cart = () => ({
    items: [{ productId: server.snapshot.catalog.products[0].id, quantity: 1 }],
    orderType: 'takeaway',
    transactionId: id(),
    method: 'cash',
    tendered: 25000,
    expectedTotal: 20000,
  });
  return {
    terminal,
    deps,
    cart,
    setOnline: (v: boolean) => {
      online = v;
    },
    setFail: (v: boolean) => {
      failWrite = v;
    },
    loseNextAck: () => {
      loseAck = true;
    },
    setUncertain: (v: boolean) => {
      uncertain = v;
    },
    server: () => server,
    saved: () => saved,
    prints: () => prints,
    status: () => status,
  };
}
describe('durable Android terminal coordinator', () => {
  it('resumes cash operations after a cold restart without the server', async () => {
    const h = await harness();
    h.setOnline(false);
    const body = h.cart(),
      key = id();
    const result = await h.terminal.request({
      path: '/sales',
      method: 'POST',
      body,
      key,
    });
    expect(result).toMatchObject({
      change: 5000,
      syncPending: true,
      offlineAccepted: true,
    });
    await h.terminal.drainPrints();
    const restarted = new OfflineTerminal(h.deps);
    const me = await restarted.request({ path: '/auth/me', method: 'GET' });
    expect(me.offlineResumed).toBe(true);
    const orders = await restarted.request({ path: '/sales', method: 'GET' });
    expect(orders.orders[0].status).toBe('paid');
    const repeated = await restarted.request({
      path: '/sales',
      method: 'POST',
      body,
      key,
    });
    expect(repeated.id).toBe(result.id);
    expect(
      (await restarted.request({ path: '/sales', method: 'GET' })).orders,
    ).toHaveLength(1);
  });
  it('sends the same accepted event after losing its acknowledgement', async () => {
    const h = await harness();
    h.setOnline(false);
    await h.terminal.request({
      path: '/sales',
      method: 'POST',
      body: h.cart(),
      key: id(),
    });
    await h.terminal.sync();
    h.setOnline(true);
    h.loseNextAck();
    await h.terminal.sync();
    await h.terminal.sync();
    expect(h.server().orders).toHaveLength(1);
    expect(h.server().orders[0].payments).toHaveLength(1);
    expect(h.terminal.summary().pending).toHaveLength(0);
  });
  it('does not accept or synchronize money when durable storage fails', async () => {
    const h = await harness();
    h.setOnline(false);
    h.setFail(true);
    await expect(
      h.terminal.request({
        path: '/sales',
        method: 'POST',
        body: h.cart(),
        key: id(),
      }),
    ).rejects.toMatchObject({ status: 507 });
    expect(h.server().orders).toHaveLength(0);
    h.setFail(false);
    const restarted = new OfflineTerminal(h.deps);
    await restarted.request({ path: '/auth/me', method: 'GET' });
    expect(
      (await restarted.request({ path: '/sales', method: 'GET' })).orders,
    ).toHaveLength(0);
  });
  it('never retries an uncertain print automatically, including after restart', async () => {
    const h = await harness();
    h.setOnline(false);
    h.setUncertain(true);
    const order = await h.terminal.request({
      path: '/sales',
      method: 'POST',
      body: h.cart(),
      key: id(),
    });
    await h.terminal.drainPrints();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const before = h.prints();
    const restarted = new OfflineTerminal(h.deps);
    await restarted.request({ path: '/auth/me', method: 'GET' });
    await restarted.drainPrints();
    expect(h.prints()).toBe(before);
    await expect(
      restarted.request({
        path: `/sales/${order.id}/print`,
        method: 'POST',
        body: { target: 'customer' },
        key: id(),
      }),
    ).rejects.toMatchObject({ code: 'PRINT_RESULT_UNCERTAIN' });
    h.setUncertain(false);
    await restarted.request({
      path: `/sales/${order.id}/print`,
      method: 'POST',
      body: { target: 'customer', confirmDuplicate: true },
      key: id(),
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(h.prints()).toBe(before + 1);
  });
  it('prevents logout and fake noncash while accepted operations are pending', async () => {
    const h = await harness();
    h.setOnline(false);
    await h.terminal.request({
      path: '/sales',
      method: 'POST',
      body: h.cart(),
      key: id(),
    });
    await expect(
      h.terminal.request({
        path: '/auth/logout',
        method: 'POST',
        body: {},
        key: id(),
      }),
    ).rejects.toThrow('Sinkronkan');
    await expect(
      h.terminal.request({
        path: '/sales',
        method: 'POST',
        body: { ...h.cart(), method: 'qris_static', confirmed: true },
        key: id(),
      }),
    ).rejects.toThrow('Sinkronkan');
  });
  it('accepts offline qris_static when configured in snapshot and replays without adding cash sales', async () => {
    const h = await harness();
    h.server().snapshot.me.user.features.push('payments.qris_static');
    h.server().snapshot.settings.qrisImageUrl = 'data:image/png;base64,iVBORw0KGgo=';
    h.server().snapshot.settings.qrisLabel = 'QRIS Resmi';
    await h.terminal.prepare(h.server().snapshot.me);
    h.setOnline(false);
    const body = {
      ...h.cart(),
      method: 'qris_static',
      tendered: 20000,
      confirmed: true,
      reference: 'QRIS-OFFLINE-1',
    };
    const res = await h.terminal.request({
      path: '/sales',
      method: 'POST',
      body,
      key: id(),
    });
    expect(res).toMatchObject({
      change: 0,
      syncPending: true,
      offlineAccepted: true,
    });
    expect(h.terminal.summary().pending[0]?.label).toBe('Pembayaran QRIS');
    h.setOnline(true);
    await h.terminal.sync();
    expect(h.server().orders[0]?.payments[0]).toMatchObject({
      method: 'qris_static',
      provider_name: 'QRIS Resmi',
      external_reference: 'QRIS-OFFLINE-1',
    });
    expect(h.server().shifts[0]?.cash_sales ?? 0).toBe(0);
  });
});
