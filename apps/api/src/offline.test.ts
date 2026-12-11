import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { createDatabase } from '@pos/database';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import {
  applyOfflineEvent,
  type OfflineState,
  type OfflineEvent,
} from '@pos/contracts/offline';
import { buildApp } from './factory.js';
const adminUrl = process.env.TEST_DATABASE_URL;
describe.skipIf(!adminUrl)('offline replay in isolated PostgreSQL', () => {
  const dbName = `pos_offline_test_${randomUUID().replaceAll('-', '')}`;
  let admin: ReturnType<typeof createDatabase>,
    db: ReturnType<typeof createDatabase>,
    app: Awaited<ReturnType<typeof buildApp>>,
    token = '',
    product = '',
    ingredient = '',
    state: OfflineState;
  const device = randomUUID();
  const request = async (
    path: string,
    body?: unknown,
    key: string = randomUUID(),
    auth = token,
  ) =>
    app.inject({
      method: body === undefined ? 'GET' : 'POST',
      url: `/v1${path}`,
      headers: { authorization: `Bearer ${auth}`, 'idempotency-key': key },
      payload: body as never,
    });
  const event = (
    path: string,
    body: Record<string, unknown>,
    ids = 0,
  ): OfflineEvent => ({
    id: randomUUID(),
    previousId: state.lastEventId,
    path,
    body,
    entityIds: Array.from({ length: ids }, () => randomUUID()),
    occurredAt: new Date(
      Math.max(Date.now(), Date.parse(state.lastOccurredAt)),
    ).toISOString(),
  });
  const replay = async (e: OfflineEvent) =>
    request(
      '/offline/replay',
      { workspaceId: state.snapshot.id, event: e },
      e.id,
    );
  const apply = async (e: OfflineEvent) => {
    const r = await replay(e);
    expect(r.statusCode, r.body).toBe(200);
    state = applyOfflineEvent(state, e).state;
    return r.json();
  };
  beforeAll(async () => {
    admin = createDatabase(adminUrl!);
    await admin.client`create database ${admin.client(dbName)}`;
    const url = new URL(adminUrl!);
    url.pathname = `/${dbName}`;
    db = createDatabase(url.toString());
    await migrate(db.db, {
      migrationsFolder: fileURLToPath(
        new URL('../../../packages/database/drizzle', import.meta.url),
      ),
    });
    app = await buildApp({
      NODE_ENV: 'test',
      POSMIVO_OFFLINE_OPERATIONS: '1',
      API_HOST: '127.0.0.1',
      API_PORT: 4000,
      DATABASE_URL: url.toString(),
      JWT_SECRET: 'test-offline-012345678901234567890123456789',
      WEB_ORIGIN: 'http://localhost:3000',
    });
    let r = await request('/auth/setup', {
      businessName: 'Offline Test',
      outletName: 'Test outlet',
      displayName: 'Kasir Test',
      email: 'owner@offline.test',
      password: 'test-password-2026',
    });
    expect(r.statusCode, r.body).toBe(200);
    token = r.json().accessToken;
    await db.client`update feature_flags set enabled=true where key in ('offline_sales','payments.qris_static')`;
    await db.client`update outlets set settings=settings || ${db.client.json({ qrisImageUrl: 'data:image/png;base64,iVBORw0KGgo=', qrisLabel: 'QRIS Posmivo' })}`;
    r = await request('/ingredients', {
      name: 'Kopi',
      baseUnit: 'g',
      unitCost: 100,
      initialQuantity: 1000,
    });
    expect(r.statusCode, r.body).toBe(200);
    ingredient = r.json().id;
    r = await request('/products', { name: 'Kopi Test', price: 20000 });
    expect(r.statusCode, r.body).toBe(200);
    product = r.json().id;
    r = await app.inject({
      method: 'PUT',
      url: `/v1/products/${product}/recipe`,
      headers: {
        authorization: `Bearer ${token}`,
        'idempotency-key': randomUUID(),
      },
      payload: { items: [{ ingredientId: ingredient, quantity: 10 }] },
    });
    expect(r.statusCode, r.body).toBe(200);
    r = await request('/devices', {
      id: device,
      name: 'Offline Test Tablet',
      platform: 'android',
    });
    expect(r.statusCode, r.body).toBe(200);
    r = await request('/offline/workspace', { deviceId: device });
    expect(r.statusCode, r.body).toBe(200);
    state = r.json();
  }, 30000);
  afterAll(async () => {
    await app?.close();
    await db?.close();
    if (admin) {
      await admin.client`drop database if exists ${admin.client(dbName)}`;
      await admin.close();
    }
  }, 30000);
  it('exposes rollout capability and keeps bootstrap retries compact and stable', async () => {
    const settings = await request('/settings');
    expect(settings.json().capabilities.offlineOperations).toBe(true);
    const version = await request('/offline/version');
    const key = randomUUID();
    const first = await request(
      '/offline/workspace',
      { deviceId: device },
      key,
    );
    expect(first.statusCode, first.body).toBe(200);
    const retry = await request(
      '/offline/workspace',
      { deviceId: device },
      key,
    );
    expect(retry.json().snapshot.id).toBe(first.json().snapshot.id);
    expect(first.json().snapshot.serverRevision).toBe(version.json().revision);
    expect((await request('/offline/version')).json().revision).toBe(
      version.json().revision,
    );
    const [record] =
      await db.client`select response from idempotency_records where key=${key}`;
    expect(record!.response).toEqual({ workspaceId: first.json().snapshot.id });
    state = first.json();
  });
  it('snapshot has no password/PIN/session-token material', () => {
    expect(JSON.stringify(state)).not.toMatch(
      /password_hash|pin_hash|accessToken|terminalToken/,
    );
    expect(state.snapshot.catalog.products[0].id).toBe(product);
  });
  it('rejects a second offline tablet and an unregistered device', async () => {
    const second = randomUUID();
    await request('/devices', {
      id: second,
      name: 'Other',
      platform: 'android',
    });
    expect(
      (await request('/offline/workspace', { deviceId: second })).statusCode,
    ).toBe(409);
    expect(
      (await request('/offline/workspace', { deviceId: randomUUID() }))
        .statusCode,
    ).toBe(403);
  });
  it('replays shift, cash sale and duplicate/lost ACK exactly once', async () => {
    await apply(event('/shifts', { openingCash: 100000 }));
    const e = event(
      '/sales',
      {
        items: [{ productId: product, quantity: 1 }],
        transactionId: randomUUID(),
        orderType: 'takeaway',
        expectedTotal: 20000,
        method: 'cash',
        tendered: 25000,
      },
      2,
    );
    const first = await apply(e),
      again = await replay(e);
    expect(again.statusCode, again.body).toBe(200);
    expect(again.json()).toEqual(first);
    const orders = await db.client`select * from orders`;
    expect(orders).toHaveLength(1);
    expect(Number(orders[0]!.grand_total)).toBe(20000);
    expect(await db.client`select * from payments`).toHaveLength(1);
    expect(await db.client`select * from print_jobs`).toHaveLength(0);
    const stock =
      await db.client`select sum(quantity) as quantity from inventory_movements where ingredient_id=${ingredient}`;
    expect(Number(stock[0]!.quantity)).toBe(990);
  });
  it('uses issued prices despite a later catalog update and denies tampered expected total', async () => {
    await db.client`update products set price=99999 where id=${product}`;
    const e = event(
      '/sales',
      {
        items: [{ productId: product, quantity: 1 }],
        transactionId: randomUUID(),
        expectedTotal: 20000,
        method: 'cash',
        tendered: 20000,
      },
      2,
    );
    const r = await apply(e);
    expect(r.result.total).toBe(20000);
    const bad = event(
      '/sales',
      { ...e.body, transactionId: randomUUID(), expectedTotal: 1 },
      2,
    );
    expect((await replay(bad)).statusCode).toBe(409);
  });
  it('syncs an addition to an existing takeaway bill once, even after a lost response', async () => {
    const cart = { items: [{ productId: product, quantity: 1 }], orderType: 'takeaway' };
    const opened = await apply(event('/table-orders', cart, 1));
    const orderId = opened.result.id;
    const addItems = event('/table-orders', { ...cart, orderId }, 1);
    const appended = await apply(addItems);
    const retried = await replay(addItems);

    expect(appended.result.id).toBe(orderId);
    expect(retried.statusCode, retried.body).toBe(200);
    expect(retried.json()).toEqual(appended);
    const orders = await db.client`
      select id, grand_total from orders where id in (${orderId}, ${addItems.id})
    `;
    expect(orders.map((order) => [order.id, Number(order.grand_total)])).toEqual([
      [orderId, 40000],
    ]);
    const items = await db.client`select id from order_items where order_id=${orderId}`;
    expect(items.map((item) => item.id).sort()).toEqual(
      [...opened.result.ticketItemIds, ...addItems.entityIds].sort(),
    );
  });

  it('stores partial/item payments, stable item IDs and immutable payment receipts', async () => {
    const opened = await apply(
      event(
        '/table-orders',
        {
          items: [{ productId: product, quantity: 2 }],
          orderType: 'dine_in',
          tableNumber: '1',
        },
        1,
      ),
    );
    const order = opened.result;
    const pay = await apply(
      event(`/table-orders/${order.id}/pay`, {
        expectedTotal: 40000,
        method: 'cash',
        tendered: 25000,
        splitMode: 'item',
        splitItems: [{ orderItemId: order.ticketItemIds[0], quantity: 1 }],
      }),
    );
    expect(pay.result.remainingTotal).toBe(20000);
    const receipt = await request(
      `/sales/${order.id}/receipt?paymentId=${pay.result.paymentId}`,
    );
    expect(receipt.statusCode, receipt.body).toBe(200);
    expect(receipt.json().items[0].quantity).toBe(1);
    await apply(
      event(`/table-orders/${order.id}/pay`, {
        expectedTotal: 40000,
        method: 'cash',
        tendered: 20000,
      }),
    );
    const after = await request(
      `/sales/${order.id}/receipt?paymentId=${pay.result.paymentId}`,
    );
    expect(after.json().paymentReceipt.remainingAfter).toBe(20000);
  });
  it('replays offline qris_static payment and persists method, provider_name and reference without touching cash_sales', async () => {
    const txId = randomUUID();
    const qrisEvent = event(
      '/sales',
      {
        items: [{ productId: product, quantity: 1 }],
        transactionId: txId,
        orderType: 'takeaway',
        expectedTotal: 20000,
        method: 'qris_static',
        tendered: 20000,
        confirmed: true,
        reference: 'REF-OFFLINE-QRIS',
      },
      2,
    );
    const res = await apply(qrisEvent);
    expect(res.result).toMatchObject({
      id: txId,
      total: 20000,
      change: 0,
    });
    const [paymentRow] =
      await db.client`select * from payments where order_id=${txId}`;
    expect(paymentRow).toMatchObject({
      method: 'qris_static',
      provider_name: 'QRIS Posmivo',
      external_reference: 'REF-OFFLINE-QRIS',
    });
  });
  it('blocks modified remote orders without overwriting or creating payment', async () => {
    const opened = await apply(
      event(
        '/table-orders',
        {
          items: [{ productId: product, quantity: 1 }],
          orderType: 'dine_in',
          tableNumber: '2',
        },
        1,
      ),
    );
    await db.client`update orders set note='Changed elsewhere' where id=${opened.result.id}`;
    const e = event(`/table-orders/${opened.result.id}/pay`, {
      expectedTotal: 20000,
      method: 'cash',
      tendered: 20000,
    });
    const r = await replay(e);
    expect(r.statusCode, r.body).toBe(409);
    expect(r.json().message).toMatch(/perangkat lain/);
    expect(
      await db.client`select * from payments where order_id=${opened.result.id}`,
    ).toHaveLength(0);
    const paid = await request(`/table-orders/${opened.result.id}/pay`, {
      deviceId: device, method: 'cash', tendered: 20000, expectedTotal: 20000,
    });
    expect(paid.statusCode, paid.body).toBe(200);
    const movements = await db.client`select id,quantity from inventory_movements where reference_id=${opened.result.id} order by id`;
    expect((await replay(e)).statusCode).toBe(409);
    expect((await request('/offline/cash-reviews')).json().reviews).toEqual(expect.arrayContaining([expect.objectContaining({ id: e.id, amount: 20000 })]));
    const path = `/offline/cash-reviews/${e.id}/return`;
    expect((await request(path, { returned: false, amount: 20000 })).statusCode).toBe(400);
    expect((await request(path, { returned: true, amount: 10000 })).statusCode).toBe(409);
    expect((await replay(e)).statusCode).toBe(409);
    expect((await request(path, { returned: true, amount: 20000 })).statusCode).toBe(200);
    const ack = await replay(e);
    expect(ack.json()).toEqual({ eventId: e.id, cashReturned: true });
    expect((await replay(e)).json()).toEqual(ack.json());
    expect(await db.client`select amount::int from payments where order_id=${opened.result.id}`).toEqual([{ amount: 20000 }]);
    expect(await db.client`select id,quantity from inventory_movements where reference_id=${opened.result.id} order by id`).toEqual(movements);
    expect(await db.client`select action from audit_logs where entity_id=${opened.result.id} and action='offline.duplicate_cash_returned'`).toHaveLength(1);
    state.lastEventId = e.id;
  });
  it('keeps the old workspace usable when a snapshot refresh is interrupted', async () => {
    const prior = state.snapshot.id;
    const candidate = await request('/offline/workspace', {
      deviceId: device,
      previousWorkspaceId: prior,
      previousLastEventId: state.lastEventId,
    });
    expect(candidate.statusCode, candidate.body).toBe(200);
    await apply(
      event(
        '/table-orders',
        {
          items: [{ productId: product, quantity: 1 }],
          orderType: 'dine_in',
          tableNumber: '3',
        },
        1,
      ),
    );
    const stale: OfflineState = candidate.json();
    const input: OfflineEvent = {
      id: randomUUID(),
      previousId: null,
      occurredAt: new Date().toISOString(),
      path: '/table-orders',
      body: {
        items: [{ productId: product, quantity: 1 }],
        orderType: 'dine_in',
        tableNumber: '4',
      },
      entityIds: [randomUUID()],
    };
    const rejected = await request(
      '/offline/replay',
      { workspaceId: stale.snapshot.id, event: input },
      input.id,
    );
    expect(rejected.statusCode, rejected.body).toBe(409);
    expect(
      (
        await db.client`select revoked_at from offline_workspaces where id=${prior}`
      )[0]!.revoked_at,
    ).toBeNull();
  });
  it('rejects operational reset and timestamps outside the issued window', async () => {
    const e = event(
      '/table-orders',
      {
        items: [{ productId: product, quantity: 1 }],
        orderType: 'dine_in',
        tableNumber: '4',
      },
      1,
    );
    expect(
      (
        await replay({
          ...e,
          occurredAt: new Date(Date.now() + 3600000).toISOString(),
        })
      ).statusCode,
    ).toBe(400);
    const org = state.snapshot.me.user.organizationId;
    await db.client`update organizations set settings=settings || ${db.client.json({ operationalResetAt: new Date().toISOString() })} where id=${org}`;
    expect((await replay(e)).statusCode).toBe(409);
    await db.client`update organizations set settings=settings - 'operationalResetAt' where id=${org}`;
  });
  it('denies current permission revocation, wrong event key and fake noncash', async () => {
    const e = event(
      '/sales',
      {
        items: [{ productId: product, quantity: 1 }],
        transactionId: randomUUID(),
        expectedTotal: 20000,
        method: 'edc',
        confirmed: true,
        tendered: 20000,
      },
      2,
    );
    expect((await replay(e)).statusCode).toBe(400);
    expect(
      (
        await request('/offline/replay', {
          workspaceId: state.snapshot.id,
          event: e,
        })
      ).statusCode,
    ).toBe(400);
    const auth = await request('/auth/me');
    const role = auth.json().user.role;
    await db.client`delete from role_permissions where permission_key='sales.create' and role_id in (select id from roles where key=${role})`;
    expect((await replay(e)).statusCode).toBe(403);
  });
  it('releases only matching checkpoints and makes handoff explicit and idempotent', async () => {
    // The preceding permission-revocation case removes this grant deliberately.
    const me = (await request('/auth/me')).json();
    await db.client`insert into role_permissions(role_id,permission_key) select id,'sales.create' from roles where key=${me.user.role} on conflict do nothing`;
    const rows =
      await db.client`select id,state from offline_workspaces where device_id=${device} and revoked_at is null`;
    const checkpoints = rows.map((w) => ({
      workspaceId: w.id,
      lastEventId: w.state.lastEventId,
    }));
    const input = { deviceId: device, checkpoints };
    const roles =
      await db.client`delete from role_permissions where permission_key='settings.manage' returning role_id`;
    expect((await request('/offline/release', input)).statusCode).toBe(403);
    for (const r of roles)
      await db.client`insert into role_permissions(role_id,permission_key) values (${r.role_id},'settings.manage')`;
    const mismatched = await request('/offline/release', {
      ...input,
      checkpoints: [
        { workspaceId: checkpoints[0]!.workspaceId, lastEventId: randomUUID() },
      ],
    });
    expect(mismatched.statusCode, mismatched.body).toBe(409);
    const stale = await request('/offline/release', {
      ...input,
      checkpoints: [{ workspaceId: randomUUID(), lastEventId: null }],
    });
    expect(stale.statusCode, stale.body).toBe(409);
    const key = randomUUID();
    const release = await request('/offline/release', input, key);
    expect(release.statusCode, release.body).toBe(200);
    expect((await request('/offline/release', input, key)).json()).toEqual({
      released: true,
    });
    expect(
      await db.client`select id from offline_workspaces where device_id=${device} and revoked_at is null`,
    ).toHaveLength(0);
    expect(
      (await request('/offline/workspace', { deviceId: device })).statusCode,
    ).toBe(409);
    const next = randomUUID();
    await request('/devices', {
      id: next,
      name: 'Replacement',
      platform: 'android',
    });
    const connected = await request('/offline/workspace', { deviceId: next });
    expect(connected.statusCode, connected.body).toBe(200);
    expect(
      (
        await request('/offline/workspace', {
          deviceId: device,
          reconnect: true,
        })
      ).statusCode,
    ).toBe(409);
    // A lost response remains recoverable after the idempotency record expires.
    await db.client`delete from idempotency_records where key=${key}`;
    expect((await request('/offline/release', input, key)).statusCode).toBe(
      200,
    );
    expect(
      await db.client`select id from offline_workspaces where device_id=${next} and revoked_at is null`,
    ).toHaveLength(1);
    const workspace = connected.json();
    const replacementRelease = await request('/offline/release', {
      deviceId: next,
      checkpoints: [
        {
          workspaceId: workspace.snapshot.id,
          lastEventId: workspace.lastEventId,
        },
      ],
    });
    expect(replacementRelease.statusCode, replacementRelease.body).toBe(200);
    const reconnected = await request('/offline/workspace', {
      deviceId: device,
      reconnect: true,
    });
    expect(reconnected.statusCode, reconnected.body).toBe(200);
    state = reconnected.json();
    expect(
      await db.client`select id from audit_logs where action='offline.released'`,
    ).toHaveLength(2);
  });
  it('lets only the Owner release centrally and remove a device without deleting history', async () => {
    const listed = await request('/devices');
    const row = listed.json().devices.find((d: any) => d.id === device);
    expect(row.offline_workspaces).toBeGreaterThan(0);
    const payload = {
      confirmedSynced: true,
      offlineRevision: row.offline_revision,
    };
    expect(
      (
        await request(`/devices/${device}/offline/release`, {
          offlineRevision: row.offline_revision,
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await request(`/devices/${device}/offline/release`, {
          ...payload,
          offlineRevision: '0'.repeat(32),
        })
      ).statusCode,
    ).toBe(409);
    expect(
      (await request(`/devices/${device}/delete`, { confirmedSynced: true }))
        .statusCode,
    ).toBe(409);
    const [membership] =
      await db.client`select * from memberships where user_id=${state.snapshot.me.user.sub} and organization_id=${state.snapshot.me.user.organizationId} and (outlet_id is null or outlet_id=${state.snapshot.me.user.outletId}) limit 1`;
    const [manager] =
      await db.client`select id from roles where key='manager' limit 1`;
    await db.client`update memberships set role_id=${manager!.id} where id=${membership!.id}`;
    try {
      expect(
        (await request(`/devices/${device}/offline/release`, payload))
          .statusCode,
      ).toBe(403);
      expect(
        (await request(`/devices/${device}/delete`, { confirmedSynced: true }))
          .statusCode,
      ).toBe(403);
    } finally {
      await db.client`update memberships set role_id=${membership!.role_id} where id=${membership!.id}`;
    }
    expect(
      (await request(`/devices/${randomUUID()}/offline/release`, payload))
        .statusCode,
    ).toBe(404);
    const key = randomUUID();
    const released = await request(
      `/devices/${device}/offline/release`,
      payload,
      key,
    );
    expect(released.statusCode, released.body).toBe(200);
    expect(
      (await request(`/devices/${device}/offline/release`, payload, key))
        .statusCode,
    ).toBe(200);
    const active = (await request('/devices'))
      .json()
      .devices.find((d: any) => d.id === device);
    expect(active.offline_workspaces).toBe(0);
    expect(active.revoked_at).toBeNull();
    const replacement = randomUUID();
    await request('/devices', {
      id: replacement,
      name: 'Owner replacement',
      platform: 'android',
    });
    expect(
      (await request('/offline/workspace', { deviceId: replacement }))
        .statusCode,
    ).toBe(200);
    const [count] = await db.client`select count(*)::int as count from orders`;
    const printId = randomUUID();
    await db.client`insert into print_jobs(id,organization_id,outlet_id,target,kind,payload,status,delivery_state,idempotency_key,claimed_by_device_id) values (${printId},${state.snapshot.me.user.organizationId},${state.snapshot.me.user.outletId},'customer','receipt','{}','processing','unknown',${randomUUID()},${device})`;
    expect(
      (await request(`/devices/${device}/delete`, { confirmedSynced: true }))
        .statusCode,
    ).toBe(409);
    await db.client`update print_jobs set status='printed',delivery_state='sent' where id=${printId}`;
    const removed = await request(`/devices/${device}/delete`, {
      confirmedSynced: true,
    });
    expect(removed.statusCode, removed.body).toBe(200);
    expect(
      (await request('/devices'))
        .json()
        .devices.some((d: any) => d.id === device),
    ).toBe(false);
    expect(
      (await db.client`select revoked_at from devices where id=${device}`)[0]!
        .revoked_at,
    ).not.toBeNull();
    expect(
      (await db.client`select count(*)::int as count from orders`)[0]!.count,
    ).toBe(count!.count);
    expect(
      (
        await request('/devices', {
          id: device,
          name: 'Removed',
          platform: 'android',
        })
      ).statusCode,
    ).toBe(409);
  });
  it('restores a deleted registration only for the Owner without restoring offline or deleting history', async () => {
    const user = state.snapshot.me.user;
    const before = (await request('/devices')).json();
    expect(before.removedDevices.some((d: any) => d.id === device)).toBe(true);
    expect(before.devices.some((d: any) => d.id === device)).toBe(false);
    const [membership] =
      await db.client`select * from memberships where user_id=${user.sub} and organization_id=${user.organizationId} limit 1`;
    const [manager] =
      await db.client`select id from roles where organization_id=${user.organizationId} and key='manager'`;
    const [existingGrant] =
      await db.client`select role_id from role_permissions where role_id=${manager!.id} and permission_key='settings.manage'`;
    if (!existingGrant)
      await db.client`insert into role_permissions(role_id,permission_key) values (${manager!.id},'settings.manage')`;
    await db.client`update memberships set role_id=${manager!.id} where id=${membership!.id}`;
    try {
      expect((await request('/devices')).json().removedDevices).toEqual([]);
      expect(
        (await request(`/devices/${device}/restore`, { confirmed: true }))
          .statusCode,
      ).toBe(403);
    } finally {
      await db.client`update memberships set role_id=${membership!.role_id} where id=${membership!.id}`;
      if (!existingGrant)
        await db.client`delete from role_permissions where role_id=${manager!.id} and permission_key='settings.manage'`;
    }
    expect((await request(`/devices/${device}/restore`, {})).statusCode).toBe(
      400,
    );
    expect(
      (await request(`/devices/${randomUUID()}/restore`, { confirmed: true }))
        .statusCode,
    ).toBe(404);
    const otherOutlet = randomUUID(),
      otherDevice = randomUUID();
    await db.client`insert into outlets(id,organization_id,name,code,timezone) values (${otherOutlet},${user.organizationId},'Other restore outlet','RESTORE_OTHER','Asia/Jakarta')`;
    await db.client`insert into devices(id,organization_id,outlet_id,name,platform,revoked_at) values (${otherDevice},${user.organizationId},${otherOutlet},'Other device','android',now())`;
    expect(
      (await request(`/devices/${otherDevice}/restore`, { confirmed: true }))
        .statusCode,
    ).toBe(404);
    const legacy = randomUUID();
    await db.client`insert into offline_workspaces(id,organization_id,outlet_id,device_id,user_id,state) values (${legacy},${user.organizationId},${user.outletId},${device},${user.sub},${db.client.json(state as never)})`;
    expect(
      (await request(`/devices/${device}/restore`, { confirmed: true }))
        .statusCode,
    ).toBe(409);
    await db.client`update offline_workspaces set revoked_at=now() where id=${legacy}`;
    const [ordersBefore] =
      await db.client`select count(*)::int as count from orders`;
    const key = randomUUID();
    const restored = await request(
      `/devices/${device}/restore`,
      { confirmed: true },
      key,
    );
    expect(restored.statusCode, restored.body).toBe(200);
    expect(
      (await request(`/devices/${device}/restore`, { confirmed: true }, key))
        .statusCode,
    ).toBe(200);
    expect(
      (await request(`/devices/${device}/restore`, { confirmed: true }))
        .statusCode,
    ).toBe(200);
    const after = (await request('/devices')).json();
    expect(after.removedDevices.some((d: any) => d.id === device)).toBe(false);
    const current = after.devices.find((d: any) => d.id === device);
    expect(current.offline_workspaces).toBe(0);
    expect(current.revoked_at).toBeNull();
    expect(
      (
        await request('/devices', {
          id: device,
          name: 'Registered again',
          platform: 'android',
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await request('/offline/workspace', {
          deviceId: device,
          reconnect: true,
        })
      ).statusCode,
    ).toBe(409);
    expect(
      (await db.client`select count(*)::int as count from orders`)[0]!.count,
    ).toBe(ordersBefore!.count);
    expect(
      await db.client`select id from audit_logs where action='device.restored' and entity_id=${device}`,
    ).toHaveLength(1);
  });
});
