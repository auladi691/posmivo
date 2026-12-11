import { createHash, randomUUID } from 'node:crypto';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import { hasBasicSales } from '@pos/contracts';
import {
  applyOfflineEvent,
  offlineDate,
  offlineEventSchema,
  OfflineError,
  type OfflineState,
  type OfflineRow,
  type OfflineEffect,
} from '@pos/contracts/offline';
import {
  outletSettingsRow,
  audit,
  fail,
  id,
  mutate,
  permission,
  feature,
  settingsSchema,
} from '../core.js';
import { ingredientStock } from '../inventory-stock.js';
import { consumeProductStock } from '../product-stock.js';
import { ensureTakeawayOnlyColumn } from './catalog.js';

function checksum(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
async function orderRows(tx: Sql, req: FastifyRequest, orderId?: string) {
  const rows = orderId
    ? await tx`select o.*,u.display_name,ot.name as outlet_name from orders o join users u on u.id=o.cashier_user_id join outlets ot on ot.id=o.outlet_id where o.id=${orderId} and o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId}`
    : await tx`select o.*,u.display_name,ot.name as outlet_name from orders o join users u on u.id=o.cashier_user_id join outlets ot on ot.id=o.outlet_id where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId} and (o.status='open' or o.id in (select id from orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} order by created_at desc limit 50)) order by o.created_at desc`;
  const result: OfflineRow[] = [];
  for (const row of rows) {
    const items =
      await tx`select oi.*,p.category_id from order_items oi join products p on p.id=oi.product_id where oi.order_id=${row.id} order by oi.id`;
    const payments =
      await tx`select * from payments where order_id=${row.id} order by paid_at,id`;
    const fingerprint = checksum([row, items, payments]);
    // QRIS pictures and account configuration are not used on printed receipts.
    const receiptKeys = [
      'name',
      'address',
      'mapsUrl',
      'receiptHeader',
      'receiptPhone',
      'receiptPaidTitle',
      'receiptBillTitle',
      'splitReceiptTitle',
      'receiptFooter',
      'receiptUnpaidFooter',
      'receiptShowLogo',
      'receiptShowAddress',
      'receiptShowCashier',
      'receiptShowCustomer',
      'receiptShowOrderType',
      'receiptShowItemNotes',
      'receiptShowPaymentBreakdown',
      'splitShowRemaining',
      'logoUrl',
      'accentColor',
      'servicePercent',
      'taxPercent',
      'staffTicketTitle',
      'kitchenTicketTitle',
      'barTicketTitle',
      'ticketFooter',
      'ticketShowCashier',
      'ticketShowCustomer',
      'ticketShowTableGuests',
      'ticketShowOrderNote',
      'productionPrintMode',
      'barCategoryIds',
      'kitchenCategoryIds',
    ];
    const receiptSettings = (settings: OfflineRow) =>
      Object.fromEntries(
        receiptKeys
          .filter((key) => key in settings)
          .map((key) => [key, settings[key]]),
      );
    row.receipt_settings = receiptSettings(row.receipt_settings ?? {});
    for (const payment of payments)
      if (payment.receipt_snapshot?.order?.receipt_settings)
        payment.receipt_snapshot.order.receipt_settings = receiptSettings(
          payment.receipt_snapshot.order.receipt_settings,
        );
    result.push(
      JSON.parse(
        JSON.stringify({
          ...row,
          items,
          payments,
          serverFingerprint: fingerprint,
        }),
      ),
    );
  }
  return result;
}
async function shiftRows(tx: Sql, req: FastifyRequest) {
  return JSON.parse(
    JSON.stringify(
      await tx`select s.*,u.display_name,
    coalesce((select sum(p.amount) from payments p join orders o on o.id=p.order_id where o.shift_id=s.id and p.method='cash' and p.status='paid'),0) as cash_sales,
    coalesce((select sum(amount) from cash_movements where shift_id=s.id),0) as cash_movements,
    (select jsonb_build_object('paidOrders',count(*) filter(where status='paid'),'refundedOrders',count(*) filter(where status='refunded'),'voidedOrders',count(*) filter(where status='voided'),'paidTotal',coalesce(sum(grand_total) filter(where status='paid'),0),'refundedTotal',coalesce(sum(grand_total) filter(where status='refunded'),0)) from orders where shift_id=s.id) as order_summary,
    (select jsonb_build_object('soldQuantity',coalesce(sum(oi.quantity) filter(where o.status='paid'),0),'refundedQuantity',coalesce(sum(oi.quantity) filter(where o.status='refunded'),0)) from order_items oi join orders o on o.id=oi.order_id where o.shift_id=s.id) as item_summary,
    coalesce((select jsonb_agg(t) from (select p.method,p.provider_name,count(*) filter(where p.status='paid') as count,coalesce(sum(p.amount) filter(where p.status='paid'),0) as total,count(*) filter(where p.status='refunded') as refunded_count,coalesce(sum(p.amount) filter(where p.status='refunded'),0) as refunded_total from payments p join orders o on o.id=p.order_id where o.shift_id=s.id group by p.method,p.provider_name) t),'[]'::jsonb) as payment_summary,
    coalesce((select jsonb_agg(t) from (select oi.product_name_snapshot as name,coalesce(sum(oi.quantity) filter(where o.status='paid'),0) as sold_quantity,coalesce(sum(oi.quantity) filter(where o.status='refunded'),0) as refunded_quantity,coalesce(sum(oi.line_total) filter(where o.status='paid'),0) as total from order_items oi join orders o on o.id=oi.order_id where o.shift_id=s.id group by oi.product_name_snapshot) t),'[]'::jsonb) as product_summary
    from shifts s join users u on u.id=s.user_id where s.organization_id=${req.user.organizationId} and s.outlet_id=${req.user.outletId} order by opened_at desc limit 100`,
    ),
  ) as OfflineRow[];
}
async function dataRevision(sql: Sql, organizationId: string) {
  const [latest] =
    await sql`select id from audit_logs where organization_id=${organizationId} and action <> 'offline.prepared' order by created_at desc,id desc limit 1`;
  return latest?.id ?? '';
}
export const offlineRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);
  app.get('/offline/cash-reviews', async (req) => {
    if (req.user.role !== 'owner') fail(403, 'Hanya Pemilik dapat memeriksa konflik kas.');
    const reviews = await app.sql`select r.event_id as id, r.amount, o.order_number as "orderNumber", u.display_name as cashier, r.created_at as "createdAt" from offline_duplicate_cash_reviews r
      join offline_workspaces w on w.id=r.workspace_id join users u on u.id=w.user_id join orders o on o.id=r.order_id
      where w.organization_id=${req.user.organizationId} and w.outlet_id=${req.user.outletId} and r.returned_at is null order by r.created_at`;
    return { reviews };
  });
  app.post('/offline/cash-reviews/:eventId/return', async (req) => {
    if (req.user.role !== 'owner') fail(403, 'Hanya Pemilik dapat mengonfirmasi pengembalian uang.');
    const { eventId } = z.object({ eventId: id }).parse(req.params);
    const { amount } = z.object({ returned: z.literal(true), amount: z.number().int().positive() }).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [row] = await tx`update offline_duplicate_cash_reviews r set returned_at=now(), confirmed_by=${req.user.sub} from offline_workspaces w
        where w.id=r.workspace_id and w.organization_id=${req.user.organizationId} and w.outlet_id=${req.user.outletId}
        and r.event_id=${eventId} and r.amount=${amount} and r.returned_at is null returning r.order_id, w.user_id`;
      if (!row) fail(409, 'Konflik atau jumlah uang tidak sesuai. Muat ulang daftar.');
      await audit(tx, req, 'offline.duplicate_cash_returned', 'order', row.order_id, { eventId, amount, cashierId: row.user_id });
      return { returned: true };
    });
  });
  app.get('/offline/version', async (req) => {
    permission(req, 'sales.create');
    feature(req, 'offline_sales');
    return { revision: await dataRevision(app.sql, req.user.organizationId) };
  });
  app.post('/offline/workspace', async (req) => {
    permission(req, 'sales.create');
    permission(req, 'catalog.read');
    feature(req, 'offline_sales');
    // Rollout switch: no existing production terminal changes before APK/UAT is complete.
    if (app.config.POSMIVO_OFFLINE_OPERATIONS !== '1')
      fail(409, 'Mode offline penuh belum diaktifkan pada server ini.');
    const input = z
      .object({
        deviceId: id,
        reconnect: z.boolean().default(false),
        previousWorkspaceId: id.optional(),
        previousLastEventId: id.nullable().optional(),
        receiptOrderIds: z.array(id).max(100).default([]),
      })
      .parse(req.body);
    const prepared = (await mutate(app.sql, req, async (tx) => {
      await ensureTakeawayOnlyColumn(tx);
      const [device] =
        await tx`select id from devices where id=${input.deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null and platform='android' for share`;
      if (!device)
        fail(403, 'Daftarkan tablet Android sebelum menyiapkan data offline.');
      const [released] =
        await tx`select id from offline_workspaces where device_id=${input.deviceId} and outlet_id=${req.user.outletId} and revoked_at is not null and not exists (select 1 from offline_workspaces where device_id=${input.deviceId} and outlet_id=${req.user.outletId} and revoked_at is null) limit 1`;
      if (released) {
        if (!input.reconnect)
          fail(
            409,
            'Offline perangkat ini sudah dilepas. Pilih Hubungkan offline untuk mengaktifkannya kembali.',
          );
        permission(req, 'settings.manage');
      }
      const [otherTablet] =
        await tx`select w.id from offline_workspaces w join devices d on d.id=w.device_id where w.outlet_id=${req.user.outletId} and w.device_id<>${input.deviceId} and w.revoked_at is null and d.revoked_at is null`;
      if (otherTablet)
        fail(
          409,
          'Mode offline outlet ini sudah terikat ke tablet lain. Hubungi Pemilik.',
        );
      const [previous] = input.previousWorkspaceId
        ? await tx`select * from offline_workspaces where id=${input.previousWorkspaceId} and outlet_id=${req.user.outletId} and user_id=${req.user.sub} and revoked_at is null for update`
        : await tx`select * from offline_workspaces where outlet_id=${req.user.outletId} and user_id=${req.user.sub} and activated_at is not null and revoked_at is null for update`;
      if (input.previousWorkspaceId && !previous)
        fail(
          409,
          'Data offline sebelumnya tidak ditemukan. Catatan lokal perlu diperiksa.',
        );
      if (previous) {
        if (
          previous.device_id !== input.deviceId ||
          previous.user_id !== req.user.sub
        )
          fail(
            409,
            'Mode offline outlet ini sudah terikat ke tablet atau akun lain. Hubungi Pemilik.',
          );
        if (
          input.previousWorkspaceId !== previous.id ||
          input.previousLastEventId !== previous.state.lastEventId
        )
          fail(
            409,
            'Selesaikan sinkronisasi tablet sebelum memperbarui data offline.',
          );
      }
      const organization =
        await outletSettingsRow(tx, req.user.organizationId, req.user.outletId);
      const [resetRow] =
        await tx`select settings->>'operationalResetAt' as at from organizations where id=${req.user.organizationId}`;
      const operationalResetAt = resetRow?.at ?? null;
      const settings = settingsSchema.parse({
        name: organization!.name,
        ...organization!.settings,
      });
      const starter = hasBasicSales(req.user.subscription?.package);
      const outlets =
        await tx`select id,name,code,timezone from outlets where id=${req.user.outletId}`;
      const products =
        await tx`select p.*,r.id as recipe_id,
          (select sum(quantity) from product_stock_movements where outlet_id=${req.user.outletId} and product_id=p.id) as stock_quantity
          from products p left join recipes r on not ${starter} and r.product_id=p.id and r.active where p.organization_id=${req.user.organizationId} and p.active`;
      const categories =
        await tx`select * from categories where organization_id=${req.user.organizationId} order by sort_order,name`;
      const options =
        await tx`select po.* from product_options po join products p on p.id=po.product_id where p.organization_id=${req.user.organizationId} and po.active and (not ${starter} or po.ingredient_id is null)`;
      const recipes = starter ? [] :
        await tx`select r.* from recipes r join products p on p.id=r.product_id where p.organization_id=${req.user.organizationId}`;
      const recipeItems = starter ? [] :
        await tx`select ri.* from recipe_items ri join recipes r on r.id=ri.recipe_id join products p on p.id=r.product_id where p.organization_id=${req.user.organizationId}`;
      const ingredients = starter ? [] :
        await tx`select * from ingredients where organization_id=${req.user.organizationId}`;
      const inventory = starter ? [] : await ingredientStock(
        tx,
        req.user.organizationId,
        req.user.outletId,
      );
      const batches = starter ? [] :
        await tx`select id,ingredient_id,remaining_quantity,expires_at from inventory_batches where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and remaining_quantity>0 order by expires_at,id`;
      const orders = await orderRows(tx, req),
        shifts = await shiftRows(tx, req);
      // Keep documents still awaiting a local print check even after they leave
      // the normal recent-order window. Always obtain their canonical server data.
      for (const orderId of input.receiptOrderIds) {
        if (!orders.some((o) => o.id === orderId)) {
          const rows = await orderRows(tx, req, orderId);
          if (rows[0]) orders.push(rows[0]);
        }
      }
      const movements =
        await tx`select cm.* from cash_movements cm join shifts s on s.id=cm.shift_id where s.organization_id=${req.user.organizationId} and s.outlet_id=${req.user.outletId}`;
      const issuedAt = new Date().toISOString();
      const state: OfflineState = JSON.parse(
        JSON.stringify({
          version: 1,
          lastEventId: null,
          lastOccurredAt: issuedAt,
          orders,
          shifts,
          cashMovements: movements,
          snapshot: {
            id: randomUUID(),
            deviceId: input.deviceId,
            issuedAt,
            serverRevision: await dataRevision(tx, req.user.organizationId),
            parentWorkspaceId: previous
              ? previous.activated_at
                ? previous.id
                : (previous.state.snapshot.parentWorkspaceId ?? null)
              : null,
            parentLastEventId: previous
              ? previous.activated_at
                ? previous.state.lastEventId
                : (previous.state.snapshot.parentLastEventId ?? null)
              : null,
            resetVersion: String(operationalResetAt ?? ''),
            timezone: outlets[0]!.timezone,
            me: {
              user: req.user,
              outlets,
              operationalResetAt,
              organization: {
                id: req.user.organizationId,
                name: organization!.name,
                settings,
              },
            },
            settings,
            catalog: {
              products: products.map((p) => ({
                ...p,
                ...(starter ? { temperature_variants: null } : {}),
                options: options.filter((o) => o.product_id === p.id),
              })),
              categories,
              options,
            },
            recipes,
            recipeItems,
            ingredients,
            stocks: inventory.map((i) => ({
              ingredient_id: i.id,
              quantity: Number(i.usable_balance),
              batches: batches.filter((b) => b.ingredient_id === i.id),
            })),
          },
        }),
      );
      await tx`insert into offline_workspaces (id,organization_id,outlet_id,device_id,user_id,state) values (${state.snapshot.id},${req.user.organizationId},${req.user.outletId},${input.deviceId},${req.user.sub},${tx.json(state as never)})`;
      await audit(tx, req, 'offline.prepared', 'device', input.deviceId, {
        workspaceId: state.snapshot.id,
        products: products.length,
      });
      return { workspaceId: state.snapshot.id };
    })) as { workspaceId: string };
    // Persist only the pointer in the idempotency record; photos/catalog are
    // already stored in the immutable workspace and must not be duplicated.
    const [workspace] =
      await app.sql`select state from offline_workspaces where id=${prepared.workspaceId} and organization_id=${req.user.organizationId} and user_id=${req.user.sub} and revoked_at is null`;
    if (!workspace) fail(409, 'Data tablet perlu disiapkan kembali.');
    return workspace.state;
  });
  app.post('/offline/release', async (req) => {
    permission(req, 'settings.manage');
    const input = z
      .object({
        deviceId: id,
        checkpoints: z
          .array(z.object({ workspaceId: id, lastEventId: id.nullable() }))
          .min(1)
          .max(100),
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [device] =
        await tx`select id from devices where id=${input.deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null and platform='android'`;
      if (!device)
        fail(403, 'Perangkat aktif tidak ditemukan pada outlet ini.');
      const workspaces =
        await tx`select id,state,activated_at from offline_workspaces where device_id=${input.deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null for update`;

      for (const checkpoint of input.checkpoints) {
        const workspace =
          workspaces.find((w) => w.id === checkpoint.workspaceId) ??
          (
            await tx`select state from offline_workspaces where id=${checkpoint.workspaceId} and device_id=${input.deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is not null`
          )[0];
        if (
          !workspace ||
          workspace.state.lastEventId !== checkpoint.lastEventId
        )
          fail(
            409,
            'Data offline berubah. Sinkronkan perangkat lama sebelum melepas offline.',
          );
      }
      if (!workspaces.length) return { released: true };
      if (
        !input.checkpoints.some((c) =>
          workspaces.some((w) => w.id === c.workspaceId),
        )
      )
        fail(
          409,
          'Ikatan offline sudah berubah. Jangan hapus data perangkat; hubungi Pemilik.',
        );
      for (const workspace of workspaces) {
        if (
          workspace.activated_at &&
          !input.checkpoints.some((c) => c.workspaceId === workspace.id)
        )
          fail(
            409,
            'Masih ada data offline akun lain. Sinkronkan semua akun di perangkat lama terlebih dahulu.',
          );
      }
      await tx`update offline_workspaces set revoked_at=now(),updated_at=now() where device_id=${input.deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null`;
      await audit(tx, req, 'offline.released', 'device', input.deviceId);
      return { released: true };
    });
  });
  app.post('/offline/replay', async (req) => {
    permission(req, 'sales.create');
    const data = z
      .object({ workspaceId: id, event: offlineEventSchema })
      .parse(req.body);
    if (req.headers['idempotency-key'] !== data.event.id)
      fail(400, 'Kunci sinkronisasi harus tetap sama dengan nomor operasi.');
    const outcome = await mutate(app.sql, req, async (tx) => {
      const [workspace] =
        await tx`select * from offline_workspaces where id=${data.workspaceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and user_id=${req.user.sub} and revoked_at is null for update`;
      if (!workspace)
        fail(
          409,
          'Data offline tidak lagi sesuai akun, outlet, atau periode operasional. Catatan di tablet tetap tersimpan untuk ditinjau.',
        );
      const [device] =
        await tx`select id from devices where id=${workspace.device_id} and revoked_at is null`;
      if (!device)
        fail(
          403,
          'Akses tablet telah dicabut. Catatan tetap tersimpan untuk ditinjau.',
        );
      const [resetRow] =
        await tx`select settings->>'operationalResetAt' as at from organizations where id=${req.user.organizationId}`;
      const before: OfflineState = workspace.state;
      if (!workspace.activated_at) {
        const parentId = before.snapshot.parentWorkspaceId;
        if (parentId) {
          const [parent] =
            await tx`select * from offline_workspaces where id=${parentId} and organization_id=${req.user.organizationId} and user_id=${req.user.sub} and device_id=${workspace.device_id} and revoked_at is null for update`;
          if (
            !parent ||
            parent.state.lastEventId !== before.snapshot.parentLastEventId
          )
            fail(
              409,
              'Ada transaksi baru pada data offline sebelumnya. Jangan hapus catatan tablet; sinkronisasi perlu ditinjau.',
            );
          await tx`update offline_workspaces set revoked_at=now() where id=${parent.id}`;
        }
        await tx`update offline_workspaces set activated_at=now() where id=${workspace.id}`;
      }
      if (
        before.snapshot.resetVersion !==
        String(resetRow?.at ?? '')
      )
        fail(
          409,
          'Data operasional telah direset setelah tablet disiapkan. Hubungi Pemilik; jangan hapus transaksi lokal.',
        );
      const occurred = Date.parse(data.event.occurredAt);
      if (
        occurred < Date.parse(before.snapshot.issuedAt) ||
        occurred > Date.now() + 300000
      )
        fail(400, 'Tanggal operasi tidak sesuai waktu tablet disiapkan.');
      // Current grants remain authoritative even when prices use the issued snapshot.
      before.snapshot.me.user.permissions = req.user.permissions;
      before.snapshot.me.user.role = req.user.role;
      before.snapshot.me.user.features = req.user.features;
      let applied: ReturnType<typeof applyOfflineEvent>;
      try {
        applied = applyOfflineEvent(before, data.event);
      } catch (error) {
        if (error instanceof OfflineError) fail(error.status, error.message);
        throw error;
      }
      if (data.event.path.endsWith('/pay') && data.event.body.method === 'cash' && applied.effect.order) {
        const orderId = applied.effect.order.id;
        const [current] = await orderRows(tx, req, orderId);
        if (current?.status === 'paid' && current.payments.some((p: OfflineRow) => p.status === 'paid') && !current.payments.some((p: OfflineRow) => p.id === data.event.id)) {
          const amount = Number(applied.result.paidAmount);
          await tx`insert into offline_duplicate_cash_reviews(event_id,event,workspace_id,order_id,amount) values (${data.event.id},${tx.json(data.event as never)},${workspace.id},${orderId},${amount}) on conflict do nothing`;
          const [review] = await tx`select returned_at from offline_duplicate_cash_reviews where event_id=${data.event.id} and workspace_id=${workspace.id} and event=${tx.json(data.event as never)}::jsonb`;
          if (!review) fail(409, 'Data penerimaan tidak sesuai catatan awal. Hubungi Pemilik.');
          if (!review.returned_at) return { awaitingCashReturn: true };
          before.orders = before.orders.map((o) => o.id === orderId ? current : o);
          before.lastEventId = data.event.id;
          before.lastOccurredAt = data.event.occurredAt;
          await tx`update offline_workspaces set state=${tx.json(before as never)}, updated_at=now() where id=${workspace.id}`;
          return { eventId: data.event.id, cashReturned: true };
        }
      }
      await persistEffect(
        tx,
        req,
        before,
        applied.state,
        applied.effect,
        data.event.id,
        data.event.occurredAt,
      );
      await tx`update offline_workspaces set state=${tx.json(applied.state as never)},updated_at=now() where id=${workspace.id}`;
      await audit(tx, req, 'offline.synced', 'device', workspace.device_id, {
        workspaceId: workspace.id,
        eventId: data.event.id,
        path: data.event.path,
        occurredAt: data.event.occurredAt,
      });
      return { eventId: data.event.id, result: applied.result };
    }, (value) => !(value as OfflineRow).awaitingCashReturn) as OfflineRow;
    if (outcome.awaitingCashReturn) fail(409, 'Tagihan sudah dibayar. Cocokkan uang kedua dengan Pemilik. Setelah uang dikembalikan, Pemilik dapat mengonfirmasi di Pengaturan outlet.');
    return outcome;
  });
};
async function persistEffect(
  tx: Sql,
  req: FastifyRequest,
  before: OfflineState,
  after: OfflineState,
  effect: OfflineEffect,
  key: string,
  time: string,
) {
  const u = req.user;
  if (effect.shift) {
    const s = effect.shift,
      old = before.shifts.find((r) => r.id === s.id);
    if (old) {
      const current = (await shiftRows(tx, req)).find((r) => r.id === s.id);
      // A remote payment/close/cash movement must not be overwritten by an old local shift.
      const changed =
        !current ||
        String(current.closed_at ?? '') !== String(old.closed_at ?? '') ||
        ['opening_cash', 'closing_cash', 'cash_sales', 'cash_movements'].some(
          (field) =>
            (current[field] == null) !== (old[field] == null) ||
            Number(current[field] ?? 0) !== Number(old[field] ?? 0),
        );
      if (changed)
        fail(
          409,
          'Shift berubah di perangkat lain. Periksa transaksi lokal sebelum sinkronisasi dilanjutkan.',
        );
      await tx`update shifts set expected_cash=${s.expected_cash ?? null},closing_cash=${s.closing_cash ?? null},closed_at=${s.closed_at ?? null},note=${s.note ?? ''} where id=${s.id}`;
    } else {
      const active =
        await tx`select id from shifts where outlet_id=${u.outletId} and closed_at is null`;
      if (active.length)
        fail(
          409,
          'Shift baru telah dibuka di perangkat lain. Catatan lokal perlu ditinjau.',
        );
      await tx`insert into shifts (id,organization_id,outlet_id,user_id,opening_cash,opened_at,note) values (${s.id},${u.organizationId},${u.outletId},${u.sub},${s.opening_cash},${time},${s.note ?? ''})`;
    }
  }
  if (effect.cashMovement) {
    const m = effect.cashMovement;
    await tx`insert into cash_movements (id,shift_id,actor_user_id,amount,reason,created_at) values (${m.id},${m.shift_id},${u.sub},${m.amount},${m.reason},${time})`;
  }
  if (effect.order) {
    const o = effect.order,
      old = before.orders.find((r) => r.id === o.id);
    const current = (await orderRows(tx, req, o.id))[0];
    if (
      old &&
      (!current || old.serverFingerprint !== current.serverFingerprint)
    )
      fail(
        409,
        'Tagihan berubah di perangkat lain. Uang yang diterima di tablet tetap tercatat; Pemilik perlu meninjau sinkronisasinya.',
      );
    if (!old && current)
      fail(409, 'Nomor transaksi sudah dipakai oleh transaksi lain.');
    if (!old) {
      if (o.order_type === 'dine_in') {
        const duplicate =
          await tx`select id from orders where outlet_id=${u.outletId} and table_number=${o.table_number} and order_type='dine_in' and status='open'`;
        if (duplicate.length)
          fail(
            409,
            'Meja telah dibuka di perangkat lain. Catatan lokal perlu ditinjau.',
          );
      }
      await tx`insert into orders (id,organization_id,outlet_id,device_id,cashier_user_id,order_number,status,subtotal,discount_total,discount_label,discount_type,discount_value,tax_total,service_total,grand_total,cost_total,idempotency_key,client_created_at,shift_id,order_type,table_number,guest_count,customer_name,note,receipt_settings,created_at,updated_at) values (${o.id},${u.organizationId},${u.outletId},${before.snapshot.deviceId},${u.sub},${o.order_number},${o.status},${o.subtotal},${o.discount_total},${o.discount_label},${o.discount_type},${o.discount_value},${o.tax_total},${o.service_total},${o.grand_total},${o.cost_total},${key},${o.client_created_at},${o.shift_id},${o.order_type},${o.table_number},${o.guest_count},${o.customer_name},${o.note},${tx.json(o.receipt_settings)},${o.created_at},${time})`;
    } else
      await tx`update orders set status=${o.status},fulfillment=${o.fulfillment},subtotal=${o.subtotal},discount_total=${o.discount_total},discount_label=${o.discount_label},discount_type=${o.discount_type},discount_value=${o.discount_value},tax_total=${o.tax_total},service_total=${o.service_total},grand_total=${o.grand_total},cost_total=${o.cost_total},shift_id=${o.shift_id},cashier_user_id=${o.cashier_user_id},guest_count=${o.guest_count},customer_name=${o.customer_name},note=${o.note},updated_at=${time} where id=${o.id}`;
    for (const i of o.items) {
      if (old?.items.some((item: OfflineRow) => item.id === i.id))
        await tx`update order_items set paid_quantity=${i.paid_quantity} where id=${i.id} and order_id=${o.id}`;
      else
        await tx`insert into order_items (id,order_id,product_id,recipe_id,product_name_snapshot,quantity,paid_quantity,unit_price,line_total,modifiers,note) values (${i.id},${o.id},${i.product_id},${i.recipe_id},${i.product_name_snapshot},${i.quantity},${i.paid_quantity},${i.unit_price},${i.line_total},${tx.json(i.modifiers)},${i.note})`;
    }
    for (const p of o.payments)
      if (!old?.payments.some((payment: OfflineRow) => payment.id === p.id)) {
        await tx`insert into payments (id,order_id,method,status,amount,tendered,provider_name,external_reference,split_mode,split_note,split_items,receipt_snapshot,idempotency_key,paid_at,created_at,updated_at) values (${p.id},${o.id},${p.method ?? 'cash'},'paid',${p.amount},${p.tendered},${p.provider_name ?? ''},${p.external_reference ?? ''},${p.split_mode},${p.split_note},${tx.json(p.split_items)},${tx.json(p.receipt_snapshot)},${p.idempotency_key},${p.paid_at},${p.created_at},${p.created_at})`;
      }
    for (const material of effect.usage ?? [])
      await consumeOfflineStock(
        tx,
        req,
        material,
        o.id,
        time,
        before.snapshot.settings.allowNegativeStock,
        before.snapshot.timezone,
      );
    if (o.status === 'paid' && old?.status !== 'paid' &&
      (before.snapshot.me.user.subscription?.package === 'free' || u.subscription?.activeUntil)) {
      await consumeProductStock(tx, u.outletId, o.id, o.items.map((item: OfflineRow) => ({
        productId: item.product_id, quantity: Number(item.quantity), name: item.product_name_snapshot,
      })), before.snapshot.settings.allowNegativeStock);
    }
    o.serverFingerprint = (
      await orderRows(tx, req, o.id)
    )[0]!.serverFingerprint;
    // Native tablet owns these print jobs; replay never creates a second server print.
  }
}
async function consumeOfflineStock(
  tx: Sql,
  req: FastifyRequest,
  item: { ingredientId: string; quantity: number; name: string },
  orderId: string,
  time: string,
  allowNegative: boolean,
  timezone: string,
) {
  const [ingredient] =
    await tx`select requires_expiry from ingredients where id=${item.ingredientId} and organization_id=${req.user.organizationId}`;
  if (!ingredient) fail(409, 'Bahan transaksi offline sudah tidak tersedia.');
  if (ingredient.requires_expiry) {
    const date = offlineDate({ timezone } as OfflineState['snapshot'], time);
    const batches =
      await tx`select * from inventory_batches where outlet_id=${req.user.outletId} and ingredient_id=${item.ingredientId} and remaining_quantity>0 and expires_at>=${date}::date order by expires_at,id for update`;
    if (
      !allowNegative &&
      batches.reduce((n, b) => n + Number(b.remaining_quantity), 0) + 0.00001 <
        item.quantity
    )
      fail(
        409,
        `Stok batch ${item.name} berubah. Pembayaran offline tersimpan dan perlu ditinjau, jangan menerima uang lagi.`,
      );
    let remaining = item.quantity;
    for (const batch of batches) {
      const quantity = Math.min(remaining, Number(batch.remaining_quantity));
      if (quantity <= 0) break;
      await tx`update inventory_batches set remaining_quantity=remaining_quantity-${quantity},updated_at=now() where id=${batch.id}`;
      await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,batch_id,type,quantity,reference_type,reference_id,actor_user_id,occurred_at) values (${req.user.organizationId},${req.user.outletId},${item.ingredientId},${batch.id},'sale',${-quantity},'order',${orderId},${req.user.sub},${time})`;
      remaining -= quantity;
    }
    if (remaining > 0.00001)
      await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,type,quantity,reference_type,reference_id,actor_user_id,occurred_at) values (${req.user.organizationId},${req.user.outletId},${item.ingredientId},'sale',${-remaining},'order',${orderId},${req.user.sub},${time})`;
  } else {
    const [stock] =
      await tx`select coalesce(sum(quantity),0) as quantity from inventory_movements where outlet_id=${req.user.outletId} and ingredient_id=${item.ingredientId}`;
    if (!allowNegative && Number(stock!.quantity) + 0.00001 < item.quantity)
      fail(
        409,
        `Stok ${item.name} berubah. Pembayaran offline perlu ditinjau; catatan di tablet tidak dihapus.`,
      );
    await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,type,quantity,reference_type,reference_id,actor_user_id,occurred_at) values (${req.user.organizationId},${req.user.outletId},${item.ingredientId},'sale',${-item.quantity},'order',${orderId},${req.user.sub},${time})`;
  }
}
