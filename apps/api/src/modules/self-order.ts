import { createHash, randomUUID } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import { hasBasicSales } from '@pos/contracts';
import { audit, fail, id, money, mutate, name, outletSettings, permission } from '../core.js';
import { ensureSplitBillColumns } from '../payment.js';
import { checkoutSchema, recordPaidSale } from './sales.js';

const submitSchema = z.object({
  channel: z.enum(['qr', 'whatsapp']),
  customerName: name,
  customerPhone: z.string().trim().max(32).optional(),
  orderType: z.enum(['dine_in', 'takeaway']).default('dine_in'),
  tableNumber: z.coerce.number().int().positive().max(200).optional(),
  note: z.string().trim().max(240).optional(),
  items: z.array(z.object({
    productId: id,
    quantity: z.coerce.number().int().positive().max(50),
    note: z.string().trim().max(120).optional(),
  })).min(1).max(30),
}).strict();

const confirmSchema = z.object({
  deviceId: id,
  collectionShiftId: id.optional(),
  method: z.enum(['cash', 'qris_static', 'edc']).default('cash'),
  confirmed: z.boolean().default(false),
  accountId: id.optional(),
  paidAmount: money.optional(),
  reference: z.string().trim().max(80).optional(),
}).strict();

const rejectSchema = z.object({
  reason: z.string().trim().min(3).max(200),
}).strict();

export const selfOrderRoutes: FastifyPluginAsync = async (app) => {
  async function usesTables(sql: Sql, organizationId: string) {
    const [plan] = await sql`select coalesce((select package from subscription_payments where organization_id=i.organization_id order by sequence desc limit 1), case when i.free_plan then 'free' end) as package from owner_invitations i where i.organization_id=${organizationId}`;
    return !hasBasicSales(plan?.package);
  }
  // Public per-outlet menu (isolated strictly to active outlet + organization)
  app.get('/public/outlets/:outletId/menu', async (req) => {
    const { outletId } = z.object({ outletId: id }).parse(req.params);
    const [outlet] = await app.sql`select o.id, o.organization_id as "organizationId", o.name, o.code, o.timezone, g.closed_at as "closedAt", g.suspended_at as "suspendedAt"
      from outlets o join organizations g on g.id=o.organization_id where o.id=${outletId} and o.active`;
    if (!outlet || outlet.closedAt || (outlet.suspendedAt && new Date(outlet.suspendedAt).getTime() <= Date.now()))
      fail(404, 'Outlet tidak tersedia untuk pemesanan mandiri.');
    const [settings, products] = await Promise.all([
      outletSettings(app.sql, outlet.organizationId, outlet.id),
      app.sql`select p.id, p.name, p.sku, p.price::int as price, c.name as "categoryName"
        from products p left join categories c on c.id=p.category_id
        where p.organization_id=${outlet.organizationId} and p.active and p.price > 0
        order by c.name nulls last, p.name`,
    ]);
    return {
      outlet: { id: outlet.id, name: settings.name, code: outlet.code, taxPercent: settings.taxPercent, servicePercent: settings.servicePercent, usesTables: await usesTables(app.sql, outlet.organizationId) },
      products,
    };
  });

  // Public submit: server validates prices/products, creates Menunggu konfirmasi (no stock/print until cashier confirms & pays)
  app.post('/public/outlets/:outletId/self-orders', { config: { rateLimit: { max: 30, timeWindow: '5 minutes' } } }, async (req) => {
    const { outletId } = z.object({ outletId: id }).parse(req.params);
    const body = submitSchema.parse(req.body);
    const attempt = id.optional().parse(req.headers['idempotency-key']);
    const key = `self-order:${outletId}:${attempt}`;
    const hash = createHash('sha256').update(JSON.stringify(body)).digest('hex');
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      const [outlet] = await tx`select o.id, o.organization_id as "organizationId", g.closed_at as "closedAt", g.suspended_at as "suspendedAt"
        from outlets o join organizations g on g.id=o.organization_id where o.id=${outletId} and o.active`;
      if (!outlet || outlet.closedAt || (outlet.suspendedAt && new Date(outlet.suspendedAt).getTime() <= Date.now()))
        fail(404, 'Outlet tidak menerima pesanan mandiri saat ini.');

      if (attempt) {
        await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`;
        const [prior] = await tx`select request_hash, response from idempotency_records where organization_id=${outlet.organizationId} and key=${key}`;
        if (prior) {
          if (prior.request_hash !== hash) fail(409, 'Isi pesanan berubah. Periksa pesanan sebelumnya dengan kasir.');
          return prior.response;
        }
      }
      const settings = await outletSettings(tx, outlet.organizationId, outlet.id);
      if (body.orderType === 'dine_in') {
        const needsTable = await usesTables(tx, outlet.organizationId);
        if (needsTable && !body.tableNumber) fail(400, 'Isi nomor meja untuk pesanan makan di tempat.');
        if (!needsTable && body.tableNumber) fail(400, 'Outlet ini menerima pesanan tanpa nomor meja.');
      }
      const productIds = [...new Set(body.items.map((item) => item.productId))];
      const products = await tx`select id, name, price::int as price from products
        where organization_id=${outlet.organizationId} and active and id = any(${productIds}::uuid[])`;
      const byId = new Map(products.map((p) => [p.id as string, p]));
      const validated = body.items.map((item) => {
        const product = byId.get(item.productId);
        if (!product || product.price <= 0) fail(400, 'Produk tidak ditemukan atau tidak aktif pada outlet ini.');
        return {
          productId: product.id as string,
          name: product.name as string,
          price: Number(product.price),
          quantity: item.quantity,
          note: item.note ?? '',
        };
      });
      const subtotal = validated.reduce((sum, line) => sum + line.price * line.quantity, 0);
      const serviceTotal = Math.round((subtotal * (settings.servicePercent ?? 0)) / 100);
      const taxTotal = Math.round(((subtotal + serviceTotal) * (settings.taxPercent ?? 0)) / 100);
      const grandTotal = subtotal + serviceTotal + taxTotal;
      const orderCode = `SO-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`;

      const [created] = await tx`insert into self_orders
        (organization_id, outlet_id, order_code, channel, customer_name, customer_phone, table_number, order_type, note, items, subtotal, tax_total, service_total, grand_total, status)
        values (${outlet.organizationId}, ${outlet.id}, ${orderCode}, ${body.channel}, ${body.customerName}, ${body.customerPhone ?? null},
          ${body.orderType === 'dine_in' ? (body.tableNumber ?? null) : null}, ${body.orderType}, ${body.note ?? null},
          ${tx.json(validated)}, ${subtotal}, ${taxTotal}, ${serviceTotal}, ${grandTotal}, 'pending_confirmation')
        returning id, order_code as "orderCode", status, subtotal::int as subtotal, tax_total as "taxTotal",
          service_total as "serviceTotal", grand_total::int as "grandTotal", created_at as "createdAt"`;
      const response = {
        ...created,
        statusLabel: 'Menunggu konfirmasi',
        outletName: settings.name,
        items: validated,
      };
      if (attempt) await tx`insert into idempotency_records (organization_id,key,request_hash,status_code,response,expires_at) values (${outlet.organizationId},${key},${hash},200,${tx.json(response)},now()+interval '90 days')`;
      return response;
    });
  });

  // Cashier queue for current outlet only
  app.get('/self-orders', { preHandler: app.authenticate }, async (req) => {
    permission(req, 'sales.create');
    const rows = await app.sql`select id, order_code as "orderCode", channel, customer_name as "customerName",
      customer_phone as "customerPhone", table_number as "tableNumber", order_type as "orderType", note, items,
      subtotal::int as subtotal, tax_total::int as "taxTotal", service_total::int as "serviceTotal", grand_total::int as "grandTotal",
      status, confirmed_order_id as "confirmedOrderId", confirmed_at as "confirmedAt", rejected_reason as "rejectedReason", created_at as "createdAt"
      from self_orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}
      order by case when status='pending_confirmation' then 0 else 1 end, created_at desc limit 50`;
    return { selfOrders: rows };
  });

  // Cashier confirms & collects payment upfront — produces real order, stock deduction & kitchen/bar ticket strictly once
  app.post('/self-orders/:selfOrderId/confirm', { preHandler: app.authenticate }, async (req) => {
    const { selfOrderId } = z.object({ selfOrderId: id }).parse(req.params);
    const body = confirmSchema.parse(req.body);
    await ensureSplitBillColumns(app.sql);
    return mutate(app.sql, req, async (tx) => {
      permission(req, 'sales.create');
      const [so] = await tx`select * from self_orders
        where id=${selfOrderId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} for update`;
      if (!so) fail(404, 'Pesanan mandiri tidak ditemukan.');
      if (so.status !== 'pending_confirmation') fail(409, 'Pesanan mandiri ini sudah diproses sebelumnya.');
      if (body.collectionShiftId) {
        const [shift] = await tx`select id from shifts where id=${body.collectionShiftId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and closed_at is null for update`;
        if (!shift) fail(409, 'Shift saat uang diterima sudah ditutup. Hubungi Pemilik untuk mencocokkan penerimaan.');
      }

      const orderId = randomUUID();
      const sale = await recordPaidSale(tx, req, checkoutSchema.parse({
        transactionId: orderId, deviceId: body.deviceId, createdAt: new Date().toISOString(),
        items: so.items, expectedTotal: Number(so.grand_total), tendered: body.paidAmount ?? Number(so.grand_total),
        method: body.method, confirmed: body.confirmed, accountId: body.accountId, reference: body.reference,
        orderType: so.order_type, tableNumber: String(so.table_number ?? ''), customerName: so.customer_name,
        note: so.note ?? `Pesanan mandiri (${so.channel.toUpperCase()} ${so.order_code})`,
      }));

      await tx`update self_orders set status='confirmed', confirmed_order_id=${orderId}, confirmed_by=${req.user.sub}, confirmed_at=now() where id=${selfOrderId}`;
      await audit(tx, req, 'self_order.confirmed', 'order', orderId, { selfOrderId, orderCode: so.order_code, channel: so.channel, total: Number(so.grand_total) });
      return {
        selfOrderId,
        orderId,
        orderNumber: sale.orderNumber,
        total: sale.total,
        change: sale.change,
      };
    });
  });

  app.post('/self-orders/:selfOrderId/reject', { preHandler: app.authenticate }, async (req) => {
    const { selfOrderId } = z.object({ selfOrderId: id }).parse(req.params);
    const { reason } = rejectSchema.parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      permission(req, 'sales.create');
      const [so] = await tx`select id, status from self_orders
        where id=${selfOrderId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} for update`;
      if (!so) fail(404, 'Pesanan mandiri tidak ditemukan.');
      if (so.status !== 'pending_confirmation') fail(409, 'Pesanan mandiri ini sudah diproses.');
      await tx`update self_orders set status='rejected', rejected_reason=${reason} where id=${selfOrderId}`;
      await audit(tx, req, 'self_order.rejected', 'self_order', selfOrderId, { reason });
      return { ok: true };
    });
  });
};
