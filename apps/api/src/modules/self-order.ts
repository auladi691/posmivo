import { createHash, randomUUID } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import { hasBasicSales } from '@pos/contracts';
import { audit, fail, id, money, mutate, name, outletSettings, permission, permissionAny } from '../core.js';
import { ensureSplitBillColumns } from '../payment.js';
import { menuAvailability } from '../product-stock.js';
import { ensureTakeawayOnlyColumn } from './catalog.js';
import { checkoutSchema, openTableOrder, recordPaidSale, tableOrderSchema } from './sales.js';

const submitSchema = z.object({
  channel: z.literal('qr').default('qr'),
  customerName: name,
  customerPhone: z.string().trim().max(32).optional(),
  orderType: z.enum(['dine_in', 'takeaway']).default('dine_in'),
  tableNumber: z.coerce.number().int().positive().max(200).optional(),
  note: z.string().trim().max(240).optional(),
  items: z.array(z.object({
    productId: id,
    quantity: z.coerce.number().int().positive().max(50),
    temperature: z.enum(['hot', 'ice']).optional(),
    note: z.string().trim().max(120).optional(),
  })).min(1).max(30),
}).strict();

const confirmSchema = z.object({
  deviceId: id,
  collectionShiftId: id.optional(),
  // pay_later: pesanan masuk tagihan aktif meja (open bill), dibayar nanti dari Kasir/Pesanan.
  mode: z.enum(['pay_now', 'pay_later']).default('pay_now'),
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
  // Sama dengan katalog kasir (catalog.ts): Pro hanya menjual menu dengan resep aktif, varian Hot/Ice, atau stok barang jadi.
  const sellableProducts = (sql: Sql, organizationId: string, outletId: string, starter: boolean, productIds?: string[]) => sql`
    select p.id, p.name, p.sku, p.price::int as price, c.name as "categoryName", p.category_id as "categoryId", p.image_url as "imageUrl", p.temperature_variants as variants
    from products p left join categories c on c.id=p.category_id
    where p.organization_id=${organizationId} and p.active
      ${productIds ? sql`and p.id = any(${productIds}::uuid[])` : sql``}
      and (${starter} or exists (select 1 from recipes r where r.product_id=p.id and r.active) or p.temperature_variants is not null
        or exists (select 1 from product_stock_movements m where m.outlet_id=${outletId} and m.product_id=p.id))
    order by c.name nulls last, p.name`;
  // Hanya harga per suhu yang publik; resep varian tidak ikut dikirim.
  const temperaturePrices = (variants: Record<string, { price: number }> | null, starter: boolean) =>
    starter || !variants ? null : Object.fromEntries((['hot', 'ice'] as const).filter((key) => variants[key]).map((key) => [key, Number(variants[key]!.price)]));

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
    const tables = await usesTables(app.sql, outlet.organizationId);
    await ensureTakeawayOnlyColumn(app.sql);
    const [settings, rows, availability, categoryRows] = await Promise.all([
      outletSettings(app.sql, outlet.organizationId, outlet.id),
      sellableProducts(app.sql, outlet.organizationId, outlet.id, !tables),
      menuAvailability(app.sql, outlet.organizationId, outlet.id, !tables),
      app.sql`select id, name from categories where organization_id=${outlet.organizationId} order by sort_order, name`,
    ]);
    const products = rows
      .map((p) => ({ id: p.id as string, name: p.name as string, sku: p.sku as string | null, price: Number(p.price), categoryName: p.categoryName as string | null, categoryId: p.categoryId as string | null, imageUrl: p.imageUrl as string | null, temperatures: temperaturePrices(p.variants, !tables), soldOut: availability.get(p.id)?.soldOut ?? false, soldOutTemperatures: availability.get(p.id)?.soldOutTemperatures ?? [] }))
      .filter((product) => product.temperatures || product.price > 0);
    return {
      outlet: { id: outlet.id, name: settings.name, code: outlet.code, taxPercent: settings.taxPercent, servicePercent: settings.servicePercent, usesTables: tables, tableCount: tables ? settings.tableCount : 0, selfOrderEnabled: settings.selfOrderEnabled },
      products,
      // Urutan kategori sama dengan Kasir; hanya kategori yang punya menu.
      categories: categoryRows.filter((c) => products.some((p) => p.categoryId === c.id)).map((c) => ({ id: c.id as string, name: c.name as string })),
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
      if (!settings.selfOrderEnabled) fail(404, 'Outlet tidak menerima pesanan mandiri saat ini.');
      if (body.orderType === 'dine_in') {
        const needsTable = await usesTables(tx, outlet.organizationId);
        if (needsTable && !body.tableNumber) fail(400, 'Scan QR di meja untuk pesanan makan di sini.');
        if (needsTable && body.tableNumber! > settings.tableCount) fail(400, 'Nomor meja tidak terdaftar di outlet ini. Scan ulang QR di meja.');
        if (!needsTable && body.tableNumber) fail(400, 'Outlet ini menerima pesanan tanpa nomor meja.');
      }
      const productIds = [...new Set(body.items.map((item) => item.productId))];
      const starter = !(await usesTables(tx, outlet.organizationId));
      const products = await sellableProducts(tx, outlet.organizationId, outlet.id, starter, productIds);
      const availability = await menuAvailability(tx, outlet.organizationId, outlet.id, starter);
      const byId = new Map(products.map((p) => [p.id as string, p]));
      const validated = body.items.map((item) => {
        const product = byId.get(item.productId);
        if (!product) fail(400, 'Menu tidak tersedia di outlet ini. Muat ulang menu.');
        const temperatures = temperaturePrices(product.variants, starter);
        if (temperatures && !(item.temperature && temperatures[item.temperature]))
          fail(400, `Pilih Hot atau Ice untuk ${product.name}.`);
        if (!temperatures && item.temperature) fail(400, `${product.name} tidak memiliki pilihan Hot atau Ice.`);
        const stock = availability.get(product.id);
        if (stock?.soldOut || (item.temperature && stock?.soldOutTemperatures.includes(item.temperature)))
          fail(400, `${product.name}${item.temperature ? ` ${item.temperature === 'hot' ? 'Hot' : 'Ice'}` : ''} sedang habis. Hapus dari pesanan.`);
        const price = temperatures ? temperatures[item.temperature!]! : Number(product.price);
        if (price <= 0) fail(400, 'Menu tidak tersedia di outlet ini. Muat ulang menu.');
        return {
          productId: product.id as string,
          name: temperatures ? `${product.name} · ${item.temperature === 'hot' ? 'Hot' : 'Ice'}` : (product.name as string),
          price,
          quantity: item.quantity,
          ...(temperatures ? { temperature: item.temperature } : {}),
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

  // Public status for the customer who holds the order code (id alone is not enough).
  app.get('/public/self-orders/:selfOrderId', async (req) => {
    const { selfOrderId } = z.object({ selfOrderId: id }).parse(req.params);
    const { code } = z.object({ code: z.string().trim().max(20) }).parse(req.query);
    const [row] = await app.sql`select s.order_code as "orderCode", s.status, s.rejected_reason as "rejectedReason",
        s.grand_total::int as "grandTotal", o.fulfillment, o.order_number as "orderNumber"
      from self_orders s left join orders o on o.id=s.confirmed_order_id
      where s.id=${selfOrderId} and s.order_code=${code}`;
    if (!row) fail(404, 'Pesanan tidak ditemukan. Periksa kode pesanan.');
    const fulfillmentLabels: Record<string, string> = { preparing: 'Sedang disiapkan', ready: 'Siap diambil', served: 'Sudah disajikan' };
    const statusLabel = row.status === 'pending_confirmation' ? 'Menunggu konfirmasi'
      : row.status === 'rejected' ? 'Ditolak kasir'
      : fulfillmentLabels[String(row.fulfillment)] ?? 'Diterima kasir';
    return { ...row, statusLabel };
  });

  // Cashier queue for current outlet only
  app.get('/self-orders', { preHandler: app.authenticate }, async (req) => {
    permissionAny(req, ['sales.create', 'orders.create']);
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
      permissionAny(req, ['sales.create', 'orders.create']);
      const [so] = await tx`select * from self_orders
        where id=${selfOrderId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} for update`;
      if (!so) fail(404, 'Pesanan mandiri tidak ditemukan.');
      if (so.status !== 'pending_confirmation') fail(409, 'Pesanan mandiri ini sudah diproses sebelumnya.');
      if (body.collectionShiftId) {
        const [shift] = await tx`select id from shifts where id=${body.collectionShiftId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and closed_at is null for update`;
        if (!shift) fail(409, 'Shift saat uang diterima sudah ditutup. Hubungi Pemilik untuk mencocokkan penerimaan.');
      }

      const note = so.note ?? `Pesanan mandiri (QR ${so.order_code})`;
      if (body.mode === 'pay_later') {
        if (hasBasicSales(req.user.subscription?.package)) fail(403, 'Bayar nanti (tagihan meja) tersedia di paket Pro.');
        if (so.order_type !== 'dine_in' || !so.table_number) fail(400, 'Bayar nanti hanya untuk pesanan makan di sini dengan nomor meja.');
        // Bila meja sudah punya tagihan aktif, pesanan ditambahkan dan nama pemesan pertama dipertahankan.
        const [openBill] = await tx`select id from orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}
          and order_type='dine_in' and table_number=${String(so.table_number)} and status='open'`;
        const bill = await openTableOrder(tx, req, tableOrderSchema.parse({
          deviceId: body.deviceId, items: so.items, orderType: 'dine_in', tableNumber: String(so.table_number),
          customerName: openBill ? '' : so.customer_name, note: openBill ? '' : note,
        }));
        await tx`update self_orders set status='confirmed', confirmed_order_id=${bill.id}, confirmed_by=${req.user.sub}, confirmed_at=now() where id=${selfOrderId}`;
        await audit(tx, req, 'self_order.confirmed', 'order', bill.id, { selfOrderId, orderCode: so.order_code, mode: 'pay_later', tableNumber: so.table_number, total: Number(so.grand_total) });
        return { selfOrderId, orderId: bill.id, orderNumber: bill.order_number, total: Number(so.grand_total), change: 0, payLater: true, tableNumber: String(so.table_number) };
      }

      // Pelayan boleh konfirmasi di meja (bayar nanti), tetapi menerima uang hanya peran kasir.
      permission(req, 'sales.create');
      const orderId = randomUUID();
      const sale = await recordPaidSale(tx, req, checkoutSchema.parse({
        transactionId: orderId, deviceId: body.deviceId, createdAt: new Date().toISOString(),
        items: so.items, expectedTotal: Number(so.grand_total), tendered: body.paidAmount ?? Number(so.grand_total),
        method: body.method, confirmed: body.confirmed, accountId: body.accountId, reference: body.reference,
        orderType: so.order_type, tableNumber: String(so.table_number ?? ''), customerName: so.customer_name,
        note,
      }));

      await tx`update self_orders set status='confirmed', confirmed_order_id=${orderId}, confirmed_by=${req.user.sub}, confirmed_at=now() where id=${selfOrderId}`;
      await audit(tx, req, 'self_order.confirmed', 'order', orderId, { selfOrderId, orderCode: so.order_code, mode: 'pay_now', total: Number(so.grand_total) });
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
      permissionAny(req, ['sales.create', 'orders.create']);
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
