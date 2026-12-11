import { describe, it, expect, vi } from 'vitest';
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
        name: 'Posmivo',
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
async function harness(server = state()) {
  let saved: { revision: number; value: string } | null = null,
    online = true,
    failWrite = false,
    loseAck = false,
    prints = 0,
    uncertain = false,
    released = false,
    releases = 0,
    status: TerminalStatus | undefined;
  const results = new Map<string, unknown>();
  const remote = async (
    path: string,
    method = 'GET',
    body?: any,
    key?: string,
  ): Promise<any> => {
    if (!online) throw Error('Network unavailable');
    if (path === '/auth/me') return structuredClone(server.snapshot.me);
    if (path === '/offline/workspace') {
      if (released && !body.reconnect)
        throw Object.assign(Error('Offline dilepas'), { status: 409 });
      if (released) {
        released = false;
        server.snapshot.id = id();
        server.lastEventId = null;
      }
      return structuredClone(server);
    }
    if (path === '/offline/release') {
      if (results.has(key!)) return results.get(key!);
      if (!server.snapshot.me.user.permissions.includes('settings.manage'))
        throw Object.assign(Error('Tidak berizin'), { status: 403 });
      released = true;
      releases++;
      const response = { released: true };
      results.set(key!, response);
      if (loseAck) {
        loseAck = false;
        throw Error('ACK lost');
      }
      return response;
    }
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
    releases: () => releases,
    status: () => status,
  };
}
describe('durable Android terminal coordinator', () => {
  it('stops new sales at the confirmed cutoff, keeps queued sales and resumes after renewal', async () => {
    const initial = state();
    const cutoff = Date.now() + 120_000;
    initial.snapshot.me.user.subscription = {
      package: 'bisnis', outletLimit: 1,
      activeUntil: new Date(cutoff - 7 * 86_400_000).toISOString(),
    };
    const h = await harness(initial);
    h.deps.now = () => cutoff - 1;
    h.setOnline(false);
    const sale = { path: '/sales', method: 'POST' as const, body: h.cart(), key: id() };
    const queued = await h.terminal.request(sale);
    expect(queued.syncPending).toBe(true);
    h.deps.now = () => cutoff;
    await expect(h.terminal.request({ ...sale, body: h.cart(), key: id() })).rejects.toMatchObject({ status: 403 });
    expect((await h.terminal.request(sale)).id).toBe(queued.id);
    h.setOnline(true);
    await h.terminal.sync();
    expect(h.server().orders.filter((order) => order.id === queued.id)).toHaveLength(1);
    h.server().snapshot.me.user.subscription.activeUntil = new Date(cutoff + 86_400_000).toISOString();
    await h.terminal.tick();
    h.setOnline(false);
    expect((await h.terminal.request({ ...sale, body: h.cart(), key: id() })).syncPending).toBe(true);
  });
  it.each(['free', 'starter'])('keeps %s products without recipes visible offline', async (plan) => {
    const starter = state();
    starter.snapshot.me.user.subscription = { package: plan };
    starter.snapshot.catalog.products[0].recipe_id = null;
    const h = await harness(starter);
    h.setOnline(false);
    const catalog = await h.terminal.request({ path: '/catalog?sellable=true', method: 'GET' });
    expect(catalog.products).toEqual(starter.snapshot.catalog.products);
  });
  it.each(['/sales', `/self-orders/${id()}/confirm`])('recovers an unconfirmed %s payment using the original key after restart', async (pathToPay) => {
    const h = await harness();
    const paid = { id: id(), status: 'paid' };
    const calls: string[] = [];
    const deps = {
      ...h.deps,
      remote: async (...[path, method, body, key]: Parameters<typeof h.deps.remote>) => {
        if (path !== pathToPay) return h.deps.remote(path, method, body, key);
        calls.push(key!);
        if (calls.length === 1) throw Error('ACK lost');
        return paid;
      },
    };
    const terminal = new OfflineTerminal(deps);
    const request = { path: pathToPay, method: 'POST', body: pathToPay === '/sales' ? { ...h.cart(), method: 'edc' } : { deviceId: id(), method: 'cash', paidAmount: 20000 }, key: id() };
    await expect(terminal.request(request)).rejects.toThrow('ACK lost');

    const restarted = new OfflineTerminal(deps);
    const pending = await restarted.request({ path: '/offline/status', method: 'GET' });
    expect(pending.pending).toMatchObject([{ id: request.key, status: 'pending' }]);
    const recovered = await restarted.request({ path: '/offline/retry', method: 'POST' });
    expect(recovered.pending).toHaveLength(0);
    const refreshed = new OfflineTerminal(deps);
    await expect(refreshed.request(request)).resolves.toEqual(paid);
    expect(calls).toEqual([request.key, request.key]);
    await expect(refreshed.request({ path: '/sales', method: 'POST', body: h.cart(), key: id() }))
      .resolves.toMatchObject({ offlineAccepted: true });
  });

  it('returns a confirmed payment when renewing the offline snapshot fails', async () => {
    const h = await harness();
    const paid = { id: id(), status: 'paid' };
    let refreshUnavailable = true;
    const terminal = new OfflineTerminal({
      ...h.deps,
      remote: async (...[path, method, body, key]) => {
        if (path === '/sales') return paid;
        if (path === '/offline/workspace' && refreshUnavailable)
          throw Object.assign(Error('Snapshot tidak bisa dimuat'), { status: 503 });
        return h.deps.remote(path, method, body, key);
      },
    });
    const request = { path: '/sales', method: 'POST', body: { ...h.cart(), method: 'edc' }, key: id() };
    await expect(terminal.request(request)).resolves.toEqual(paid);
    expect(h.status()).toMatchObject({ blocked: true, pending: 0 });
    refreshUnavailable = false;
    await terminal.request({ path: '/offline/retry', method: 'POST' });
    expect(h.status()).toMatchObject({ blocked: false, pending: 0 });
  });

  it('resolves Android device registration before offline data is available', async () => {
    const { deps } = await harness();
    const remote = vi.fn(deps.remote);
    const device = vi.fn(deps.device);
    const fresh = new OfflineTerminal({
      ...deps,
      read: async () => null,
      remote,
      device,
    });
    const me = await deps.remote('/auth/me');

    await expect(
      fresh.request({ path: '/devices', method: 'POST', body: {} }),
    ).resolves.toEqual({ id: await deps.device() });
    expect(remote.mock.calls.map(([path]) => path)).toEqual(['/auth/me']);
    expect(device).toHaveBeenCalledExactlyOnceWith(me.user.outletId);
  });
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
    h.server().snapshot.settings.qrisImageUrl =
      'data:image/png;base64,iVBORw0KGgo=';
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

describe('offline device handoff', () => {
  const grant = async (h: Awaited<ReturnType<typeof harness>>) => {
    h.server().snapshot.me.user.permissions.push('settings.manage');
    await h.terminal.request({ path: '/auth/me', method: 'GET' });
  };
  it('releases without deleting history, stays disconnected across login/restart and reconnects explicitly', async () => {
    const h = await harness();
    await grant(h);
    await h.terminal.request({ path: '/offline/disconnect', method: 'POST' });
    expect(h.releases()).toBe(1);
    expect(h.terminal.summary().released).toBe(true);
    expect(h.status()?.ready).toBe(false);
    const restarted = new OfflineTerminal(h.deps);
    await restarted.request({ path: '/auth/me', method: 'GET' });
    await restarted.tick();
    expect(restarted.summary().released).toBe(true);
    expect(restarted.summary().ready).toBe(false);
    expect(h.saved()!.value.length).toBeGreaterThan(0);
    await restarted.request({ path: '/offline/connect', method: 'POST' });
    expect(restarted.summary().ready).toBe(true);
    expect(restarted.summary().released).toBe(false);
  });
  it('keeps a durable release intent after a lost ACK and retries exactly once after restart', async () => {
    const h = await harness();
    await grant(h);
    h.loseNextAck();
    await expect(
      h.terminal.request({ path: '/offline/disconnect', method: 'POST' }),
    ).rejects.toThrow('ACK lost');
    expect(h.terminal.summary().releasing).toBe(true);
    await expect(
      h.terminal.request({
        path: '/shifts',
        method: 'POST',
        body: { openingCash: 0 },
      }),
    ).rejects.toThrow('Selesaikan pelepasan');
    const restarted = new OfflineTerminal(h.deps);
    await restarted.request({ path: '/auth/me', method: 'GET' });
    await restarted.request({ path: '/offline/disconnect', method: 'POST' });
    expect(h.releases()).toBe(1);
    expect(restarted.summary().released).toBe(true);
  });
  it('denies release without management permission and while disconnected from the network', async () => {
    const h = await harness();
    await expect(
      h.terminal.request({ path: '/offline/disconnect', method: 'POST' }),
    ).rejects.toThrow('Hanya pengelola');
    expect(h.releases()).toBe(0);
    await grant(h);
    h.setOnline(false);
    await expect(
      h.terminal.request({ path: '/offline/disconnect', method: 'POST' }),
    ).rejects.toThrow('Network');
    expect(h.terminal.summary().ready).toBe(true);
    expect(h.releases()).toBe(0);
  });
  it('rejects unresolved physical prints and retains the offline workspace', async () => {
    const h = await harness();
    await grant(h);
    h.setUncertain(true);
    await h.terminal.request({
      path: '/sales',
      method: 'POST',
      body: h.cart(),
      key: id(),
    });
    await h.terminal.sync();
    await expect(
      h.terminal.request({ path: '/offline/disconnect', method: 'POST' }),
    ).rejects.toThrow('transaksi atau cetakan');
    expect(h.releases()).toBe(0);
    expect(h.terminal.summary().ready).toBe(true);
  });
  it('blocks concurrent sales while disconnect is waiting for authentication', async () => {
    const h = await harness();
    await grant(h);
    const remote = h.deps.remote;
    let proceed!: () => void;
    const gate = new Promise<void>((r) => {
      proceed = r;
    });
    h.deps.remote = async (...args: Parameters<typeof remote>) => {
      if (args[0] === '/auth/me') await gate;
      return remote(...args);
    };
    const release = h.terminal.request({
      path: '/offline/disconnect',
      method: 'POST',
    });
    await new Promise((r) => setTimeout(r, 0));
    await expect(
      h.terminal.request({
        path: '/sales',
        method: 'POST',
        body: h.cart(),
        key: id(),
      }),
    ).rejects.toThrow('Selesaikan pelepasan');
    proceed();
    await release;
    expect(h.releases()).toBe(1);
  });
  it('recovers from a disk failure after the server accepted release', async () => {
    const h = await harness();
    await grant(h);
    const remote = h.deps.remote;
    h.deps.remote = async (...args: Parameters<typeof remote>) => {
      const result = await remote(...args);
      if (args[0] === '/offline/release') h.setFail(true);
      return result;
    };
    await expect(
      h.terminal.request({ path: '/offline/disconnect', method: 'POST' }),
    ).rejects.toThrow('Penyimpanan');
    h.setFail(false);
    h.deps.remote = remote;
    const restarted = new OfflineTerminal(h.deps);
    await restarted.request({ path: '/auth/me', method: 'GET' });
    expect(restarted.summary().releasing).toBe(true);
    await restarted.request({ path: '/offline/disconnect', method: 'POST' });
    expect(h.releases()).toBe(1);
    expect(restarted.summary().released).toBe(true);
  });
  it('refuses to release when a transaction needs server review', async () => {
    const h = await harness(); await grant(h);
    h.setOnline(false);
    await h.terminal.request({path:'/sales',method:'POST',body:h.cart(),key:id()});
    await h.terminal.sync(); h.setOnline(true);
    const remote = h.deps.remote;
    h.deps.remote = async (...args:Parameters<typeof remote>) => {
      if (args[0] === '/offline/replay') throw Object.assign(Error('Perlu ditinjau'), {status:409});
      return remote(...args);
    };
    await h.terminal.sync();
    expect(h.status()?.review).toBe(1);
    h.deps.remote = remote;
    h.setOnline(false);
    await h.terminal.request({ path: '/offline/retry', method: 'POST' });
    expect(h.status()?.review).toBe(1);
    await expect(h.terminal.request({ path: '/sales', method: 'POST', body: h.cart(), key: id() })).rejects.toThrow();
    h.setOnline(true);
    await expect(h.terminal.request({path:'/offline/disconnect',method:'POST'})).rejects.toThrow('transaksi atau cetakan');
    expect(h.releases()).toBe(0); expect(h.terminal.summary().ready).toBe(true);
  });

});
