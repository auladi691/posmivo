import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import ExcelJS from 'exceljs';
import { csvCell, fail, feature, id, permission } from '../core.js';
import { ingredientStock } from '../inventory-stock.js';
import { ensureTakeawayOnlyColumn } from './catalog.js';
import { hasBasicSales, orderTypeLabel } from '@pos/contracts';
const filters = z
  .object({
    from: z.string().date(),
    to: z.string().date(),
    method: z
      .enum(['cash', 'qris_static', 'edc', 'gofood', 'grabfood'])
      .optional(),
    cashierId: id.optional(),
    format: z.enum(['json', 'csv', 'xlsx']).default('json'),
  })
  .refine((d) => d.from <= d.to, 'Rentang tanggal tidak valid.');
export const reportRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);
  app.get('/reports', async (req, reply) => {
    permission(req, 'reports.read');
    feature(req, 'reports');
    const f = filters.parse(req.query);
    const starter = hasBasicSales(req.user.subscription?.package);
    if (starter && (f.method === 'gofood' || f.method === 'grabfood'))
      fail(403, 'Laporan kanal mitra tidak termasuk paket saat ini.');
    if ((Date.parse(f.to) - Date.parse(f.from)) / 86400000 > 366)
      fail(400, 'Maksimum rentang laporan adalah 366 hari.');
    const [outlet] =
      await app.sql`select timezone from outlets where id=${req.user.outletId}`;
    const rows = await app.sql`
      select o.id,o.order_number,o.created_at,o.status,o.customer_name,o.order_type,o.table_number,o.subtotal,o.discount_total,o.discount_label,o.discount_type,o.discount_value,o.tax_total,o.service_total,o.grand_total,o.cost_total,u.display_name,
        (select case when count(distinct method)>1 then 'mixed' else min(method) end from payments where order_id=o.id) as method,
        (select string_agg(source,', ' order by source) from (
          select distinct case
            when p.method='cash' then 'Tunai'
            when p.method='qris_static' then case
              when nullif(p.provider_name,'') is null then 'QRIS'
              when lower(p.provider_name) like 'qris%' then p.provider_name
              else 'QRIS ' || p.provider_name end
            when p.method='edc' then case
              when nullif(p.provider_name,'') is null then 'EDC'
              when lower(p.provider_name) like 'edc%' then p.provider_name
              else 'EDC ' || p.provider_name end
            when p.method='gofood' then 'GoFood'
            when p.method='grabfood' then 'GrabFood'
            else p.method
          end as source
          from payments p where p.order_id=o.id
        ) payment_sources) as payment_sources
      from orders o join users u on u.id=o.cashier_user_id
      where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId}
        and o.status in ('paid','voided','refunded')
        and o.created_at>=${f.from}::date::timestamp at time zone ${outlet!.timezone}
        and o.created_at<(${f.to}::date+1)::timestamp at time zone ${outlet!.timezone}
        and exists(select 1 from payments p where p.order_id=o.id and (${f.method ?? null}::text is null or p.method=${f.method ?? null}))
        and (${f.cashierId ?? null}::uuid is null or o.cashier_user_id=${f.cashierId ?? null})
      order by o.created_at desc`;
    const paid = rows.filter((r) => r.status === 'paid');
    const sum = (key: string) => paid.reduce((s, r) => s + Number(r[key]), 0);
    const totals = {
      orders: paid.length,
      gross: sum('subtotal'),
      discount: sum('discount_total'),
      net: sum('subtotal') - sum('discount_total'),
      tax: sum('tax_total'),
      service: sum('service_total'),
      revenue: sum('grand_total'),
      ...(!starter && { cogs: sum('cost_total'), grossProfit: sum('subtotal') - sum('discount_total') - sum('cost_total') }),
      reversed: rows
        .filter((r) => r.status === 'voided' || r.status === 'refunded')
        .reduce((s, r) => s + Number(r.grand_total), 0),
    };
    await ensureTakeawayOnlyColumn(app.sql);
    const salesIds = paid.map((r) => r.id);
    const orderIds = rows.map((r) => r.id);
    const materialAccess =
      req.user.permissions.includes('inventory.read') &&
      req.user.features.includes('inventory');
    const [products, [usage, productMaterials], allocations, waste] =
      await Promise.all([
        salesIds.length
          ? app.sql`select product_name_snapshot as name,sum(quantity) as quantity,sum(line_total) as total from order_items where order_id in ${app.sql(salesIds)} group by product_name_snapshot order by total desc`
          : Promise.resolve([]),
        materialAccess && salesIds.length
          ? Promise.all([
              app.sql`select i.id as ingredient_id,i.name,i.base_unit,i.preparation_area,-sum(m.quantity) as quantity
        from inventory_movements m join ingredients i on i.id=m.ingredient_id
        where m.organization_id=${req.user.organizationId} and m.outlet_id=${req.user.outletId} and m.type='sale' and m.reference_type='order' and m.reference_id in ${app.sql(salesIds)}
        group by i.id order by i.name`,
              app.sql`select menu,ingredient_id,name,base_unit,sum(quantity) as quantity,bool_or(estimated) as estimated from (
        select oi.product_name_snapshot as menu,i.id as ingredient_id,i.name,i.base_unit,ri.quantity/r.yield_quantity*oi.quantity as quantity,false as estimated
        from order_items oi join orders o on o.id=oi.order_id join recipes r on r.id=oi.recipe_id join recipe_items ri on ri.recipe_id=r.id join ingredients i on i.id=ri.ingredient_id
        where oi.order_id in ${app.sql(salesIds)} and r.yield_quantity>0 and (not ri.takeaway_only or o.order_type <> 'dine_in')
        union all
        select oi.product_name_snapshot as menu,i.id as ingredient_id,i.name,i.base_unit,
          coalesce((modifier->>'ingredientQuantity')::numeric,po.quantity)*oi.quantity as quantity,not(modifier ? 'ingredientQuantity') as estimated
        from order_items oi cross join lateral jsonb_array_elements(oi.modifiers) modifier
        left join product_options po on po.id=(modifier->>'id')::uuid
        join ingredients i on i.id=coalesce((modifier->>'ingredientId')::uuid,po.ingredient_id)
        where oi.order_id in ${app.sql(salesIds)}
      ) materials group by menu,ingredient_id,name,base_unit order by menu,name`,
            ])
          : Promise.resolve([[], []] as [
              Record<string, unknown>[],
              Record<string, unknown>[],
            ]),
        orderIds.length
          ? app.sql`
          select method,provider_name,
            count(*) filter (where status='paid')::int as count,
            coalesce(sum(amount) filter (where status='paid'),0) as total,
            count(*) filter (where status='refunded')::int as refunded_count,
            coalesce(sum(amount) filter (where status='refunded'),0) as refunded_total
          from payments
          where order_id in ${app.sql(orderIds)}
            and (${f.method ?? null}::text is null or method=${f.method ?? null})
          group by method,provider_name
          order by method,provider_name nulls first`
          : Promise.resolve([]),
        starter ? [] : app.sql`select i.name,i.base_unit,-sum(m.quantity) as quantity,-sum(m.quantity*i.unit_cost) as estimated_cost from inventory_movements m join ingredients i on i.id=m.ingredient_id where m.organization_id=${req.user.organizationId} and m.outlet_id=${req.user.outletId} and m.type='waste' and m.created_at>=${f.from}::date::timestamp at time zone ${outlet!.timezone} and m.created_at<(${f.to}::date+1)::timestamp at time zone ${outlet!.timezone} group by i.id order by estimated_cost desc`,
      ]);
    const payments = allocations.map((allocation) => ({
      method: allocation.method,
      providerName: allocation.provider_name,
      count: Number(allocation.count ?? 0),
      total: Number(allocation.total ?? 0),
      refundedCount: Number(allocation.refunded_count ?? 0),
      refundedTotal: Number(allocation.refunded_total ?? 0),
    }));
    // Active menus with no paid sale in the period, matched by product id (names can change).
    const unsold = await app.sql`
      select p.id,p.name,p.sku,p.price,c.name as category
      from products p left join categories c on c.id=p.category_id
      where p.organization_id=${req.user.organizationId} and p.active
        and not exists (
          select 1 from order_items oi where oi.product_id=p.id
            and oi.order_id in ${salesIds.length ? app.sql(salesIds) : app.sql([null])}
        )
      order by c.sort_order nulls last,p.name`;
    if (f.format === 'json')
      return {
        unsold,
        totals,
        products,
        payments,
        waste,
        rows: starter ? rows.map(({ cost_total, ...row }) => row) : rows,
        timezone: outlet!.timezone,
        usage,
        productMaterials,
        materialAccess,
      };
    const columns = [
      'order_number',
      'created_at',
      'status',
      'customer_name',
      'order_type',
      'table_number',
      'display_name',
      'method',
      'payment_sources',
      'subtotal',
      'discount_total',
      'tax_total',
      'service_total',
      'grand_total',
      ...(!starter ? ['cost_total'] : []),
    ];
    const filename = `laporan-${f.from}-${f.to}.${f.format}`;
    const labels: Record<string, string> = {
      order_number: 'Nomor pesanan',
      created_at: 'Waktu pesanan',
      status: 'Status',
      customer_name: 'Nama pelanggan',
      order_type: 'Jenis pesanan',
      table_number: 'Meja',
      display_name: 'Kasir',
      method: 'Metode pembayaran',
      payment_sources: 'Sumber pembayaran',
      subtotal: 'Penjualan sebelum diskon (Rp)',
      discount_total: 'Diskon (Rp)',
      tax_total: 'Pajak (Rp)',
      service_total: 'Layanan (Rp)',
      grand_total: 'Total tagihan (Rp)',
      cost_total: 'Biaya bahan saat transaksi (Rp)',
    };
    const exportValue = (row: Record<string, any>, key: string) =>
      key === 'status'
        ? ({ paid: 'Lunas', refunded: 'Dikembalikan', voided: 'Dibatalkan' }[
            String(row[key])
          ] ?? row[key])
        : key === 'order_type'
          ? orderTypeLabel(row[key])
          : key === 'method'
            ? ({
                cash: 'Tunai',
                qris_static: 'QRIS',
                edc: 'EDC',
                mixed: 'Campuran',
                gofood: 'GoFood',
                grabfood: 'GrabFood',
              }[String(row[key])] ?? row[key])
            : columns.indexOf(key) >= 9
              ? Number(row[key])
              : row[key];
    reply.header('Content-Disposition', `attachment; filename="${filename}"`);
    if (f.format === 'csv') {
      reply.type('text/csv; charset=utf-8');
      return (
        '\ufeff' +
        [
          columns.map((c) => csvCell(labels[c])).join(','),
          ...rows.map((r) =>
            columns
              .map((c) =>
                csvCell(
                  c === 'created_at'
                    ? new Date(r[c]).toLocaleString('id-ID', {
                        timeZone: outlet!.timezone,
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })
                    : exportValue(r, c),
                ),
              )
              .join(','),
          ),
        ].join('\r\n')
      );
    }
    const workbook = new ExcelJS.Workbook();
    const summary = workbook.addWorksheet('Ringkasan');
    summary.columns = [
      { header: `Periode ${f.from} sampai ${f.to}`, key: 'label', width: 42 },
      { header: 'Nilai', key: 'value', width: 24 },
    ];
    summary.addRows([
      { label: 'Total tagihan lunas (Rp)', value: totals.revenue },
      { label: 'Jumlah tagihan lunas', value: totals.orders },
      { label: 'Penjualan sebelum diskon (Rp)', value: totals.gross },
      { label: 'Diskon (Rp)', value: totals.discount },
      { label: 'Penjualan setelah diskon (Rp)', value: totals.net },
      ...(!starter ? [{ label: 'Biaya bahan saat transaksi (Rp)', value: totals.cogs }, {
        label: 'Laba kotor sebelum biaya operasional (Rp)',
        value: totals.grossProfit,
      }] : []),
    ]);
    summary.getRow(1).font = { bold: true };
    summary.getColumn('value').numFmt = '#,##0';
    const sheet = workbook.addWorksheet('Transaksi');
    sheet.columns = columns.map((key) => ({
      header: labels[key],
      key,
      width: 28,
    }));
    sheet.addRows(
      rows.map((r) =>
        Object.fromEntries(
          columns.map((c) => [
            c,
            c === 'created_at'
              ? new Date(
                  new Intl.DateTimeFormat('sv-SE', {
                    timeZone: outlet!.timezone,
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hourCycle: 'h23',
                  })
                    .format(new Date(r[c]))
                    .replace(' ', 'T') + 'Z',
                )
              : exportValue(r, c),
          ]),
        ),
      ),
    );
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.getColumn('created_at').numFmt = 'dd/mm/yyyy hh:mm';
    for (const key of columns.slice(9)) sheet.getColumn(key).numFmt = '#,##0';
    const addSheet = (
      name: string,
      headers: { header: string; key: string; width: number }[],
      data: Record<string, unknown>[],
    ) => {
      const tab = workbook.addWorksheet(name);
      tab.columns = headers;
      tab.addRows(
        data.map((row) =>
          Object.fromEntries(
            Object.entries(row).map(([key, value]) => [
              key,
              ['quantity', 'total'].includes(key) ? Number(value) : value,
            ]),
          ),
        ),
      );
      tab.getRow(1).font = { bold: true };
      tab.views = [{ state: 'frozen', ySplit: 1 }];
    };
    addSheet(
      'Menu terjual',
      [
        { header: 'Menu', key: 'name', width: 30 },
        { header: 'Jumlah terjual', key: 'quantity', width: 20 },
        { header: 'Penjualan sebelum diskon (Rp)', key: 'total', width: 30 },
      ],
      products,
    );
    if (materialAccess) {
      addSheet(
        'Pemakaian stok',
        [
          { header: 'Bahan', key: 'name', width: 30 },
          { header: 'Satuan', key: 'base_unit', width: 15 },
          { header: 'Jumlah terpakai', key: 'quantity', width: 20 },
        ],
        usage,
      );
      addSheet(
        'Bahan per menu',
        [
          { header: 'Menu', key: 'menu', width: 30 },
          { header: 'Bahan', key: 'name', width: 30 },
          { header: 'Satuan', key: 'base_unit', width: 15 },
          { header: 'Jumlah sesuai resep', key: 'quantity', width: 25 },
        ],
        productMaterials,
      );
    }
    addSheet(
      'Menu tidak terjual',
      [
        { header: 'Menu', key: 'name', width: 30 },
        { header: 'Kategori', key: 'category', width: 20 },
        { header: 'SKU', key: 'sku', width: 18 },
        { header: 'Harga (Rp)', key: 'price', width: 16 },
      ],
      unsold.map((r) => ({ ...r, price: Number(r.price) })),
    );
    reply.type(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    return Buffer.from(await workbook.xlsx.writeBuffer());
  });
  app.get('/dashboard', async (req) => {
    permission(req, 'reports.read');
    feature(req, 'reports');
    const starter = hasBasicSales(req.user.subscription?.package);
    const [outlet] =
      await app.sql`select timezone from outlets where id=${req.user.outletId}`;
    const range = z
      .object({
        days: z.coerce
          .number()
          .int()
          .refine((v) => [1, 7, 30].includes(v))
          .optional(),
        from: z.string().date().optional(),
        to: z.string().date().optional(),
      })
      .superRefine((value, context) => {
        if (Boolean(value.from) !== Boolean(value.to))
          context.addIssue({
            code: 'custom',
            message: 'Isi tanggal awal dan akhir.',
          });
        if (value.from && value.to && value.from > value.to)
          context.addIssue({
            code: 'custom',
            message: 'Rentang tanggal tidak valid.',
          });
      })
      .parse(req.query);
    const [clock] =
      await app.sql`select to_char((now() at time zone ${outlet!.timezone})::date,'YYYY-MM-DD') as today`;
    const toIso = (value: Date) => value.toISOString().slice(0, 10);
    const shiftDate = (value: string, offset: number) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() + offset);
      return toIso(date);
    };
    const periodTo = range.to ?? String(clock!.today);
    const periodFrom =
      range.from ?? shiftDate(periodTo, -(range.days ?? 1) + 1);
    const days =
      Math.round(
        (Date.parse(`${periodTo}T00:00:00Z`) -
          Date.parse(`${periodFrom}T00:00:00Z`)) /
          86_400_000,
      ) + 1;
    if (days > 90)
      fail(
        400,
        'Rentang ringkasan maksimal 90 hari. Gunakan Laporan untuk rentang yang lebih panjang.',
      );
    const previousTo = shiftDate(periodFrom, -1);
    const previousFrom = shiftDate(periodFrom, -days);
    const outletSummary = req.user.role === 'owner' && req.user.subscription?.package === 'custom'
      ? await app.sql<{ id: string; name: string; revenue: string; profit: string }[]>`
        select ot.id, ot.name, coalesce(sum(o.grand_total), 0) as revenue,
          coalesce(sum(o.subtotal-o.discount_total-o.cost_total), 0) as profit
        from outlets ot left join orders o on o.organization_id=ot.organization_id
          and o.outlet_id=ot.id and o.status='paid'
          and o.created_at >= ${periodFrom}::date::timestamp at time zone ot.timezone
          and o.created_at < (${periodTo}::date+1)::timestamp at time zone ot.timezone
        where ot.organization_id=${req.user.organizationId} and ot.active
          and exists (select 1 from memberships m join roles r on r.id=m.role_id
            where m.organization_id=ot.organization_id and m.user_id=${req.user.sub}
              and m.active and r.key='owner' and (m.outlet_id is null or m.outlet_id=ot.id))
          and coalesce((select enabled from feature_flags where organization_id=ot.organization_id
            and key='reports' and (outlet_id is null or outlet_id=ot.id) order by outlet_id nulls last limit 1), false)
        group by ot.id order by ot.name, ot.id`
      : undefined;
    const [
      trend,
      [sales],
      [previous],
      lowStock,
      [menuReadiness],
      openShifts,
      activity,
      topProducts,
      hourly,
      paymentMix,
      channels,
      [reversals],
      openBills,
    ] = await Promise.all([
      app.sql`
      with daily as (
        select (created_at at time zone ${outlet!.timezone})::date as day,
          count(*)::int as orders, sum(grand_total) as revenue,
          sum(subtotal-discount_total-cost_total) as profit
        from orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}
          and status='paid' and created_at >= ${previousFrom}::date::timestamp at time zone ${outlet!.timezone}
          and created_at < (${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}
        group by 1
      )
      select to_char(d.day,'YYYY-MM-DD') as day, coalesce(s.orders,0) as orders,
        coalesce(s.revenue,0) as revenue, coalesce(s.profit,0) as profit
      from generate_series(${previousFrom}::date,${periodTo}::date,interval '1 day') d(day)
      left join daily s on s.day=d.day::date order by d.day`,
      app.sql`select count(*) as orders,coalesce(sum(grand_total),0) as revenue,coalesce(sum(subtotal-discount_total),0) as net_sales,coalesce(sum(cost_total),0) as cost from orders where outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and status='paid' and created_at>=${periodFrom}::date::timestamp at time zone ${outlet!.timezone} and created_at<(${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}`,
      app.sql`select coalesce(sum(grand_total),0) as revenue from orders where outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and status='paid' and created_at>=${previousFrom}::date::timestamp at time zone ${outlet!.timezone} and created_at<(${previousTo}::date+1)::timestamp at time zone ${outlet!.timezone}`,
      req.user.features.includes('inventory')
        ? app.sql`with stock as (${ingredientStock(app.sql, req.user.organizationId, req.user.outletId)}) select id,name,base_unit,reorder_point,usable_balance as balance,case when usable_balance<=0 then 'empty' else 'low' end as severity from stock where active and usable_balance<=reorder_point order by severity,name`
        : Promise.resolve([]),
      req.user.features.includes('catalog')
        ? app.sql`select count(*) filter (where p.active)::int as active,count(*) filter (where p.active and p.temperature_variants is null and not exists(select 1 from recipes r where r.product_id=p.id and r.active))::int as drafts from products p where p.organization_id=${req.user.organizationId}`
        : Promise.resolve([{ active: 0, drafts: 0 }]),
      req.user.features.includes('shifts')
        ? app.sql`select s.id,s.opened_at,s.opening_cash,u.display_name,coalesce((select sum(p.amount) from payments p join orders o on o.id=p.order_id where o.shift_id=s.id and p.method='cash' and p.status='paid'),0) as cash_sales,coalesce((select sum(amount) from cash_movements where shift_id=s.id),0) as cash_movements from shifts s join users u on u.id=s.user_id where s.organization_id=${req.user.organizationId} and s.outlet_id=${req.user.outletId} and s.closed_at is null order by s.opened_at`
        : Promise.resolve([]),
      app.sql`select o.id,o.order_number,o.status,o.grand_total,o.created_at,o.customer_name,o.order_type,o.table_number,u.display_name as cashier_name,
        (select case when count(distinct method)>1 then 'mixed' else min(method) end from payments where order_id=o.id) as method,
        (select case when count(distinct concat(method,':',coalesce(provider_name,'')))>1 then null else min(provider_name) end from payments where order_id=o.id) as provider_name
        from orders o left join users u on u.id=o.cashier_user_id where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId} order by o.created_at desc limit 6`,
      app.sql`select i.product_id, i.product_name_snapshot as name,
      p.image_url, c.name as category, sum(i.quantity) as quantity, coalesce(sum(i.line_total),0) as revenue
      from order_items i join orders o on o.id=i.order_id
      left join products p on p.id=i.product_id and p.organization_id=o.organization_id
      left join categories c on c.id=p.category_id
      where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId} and o.status='paid'
        and o.created_at >= ${periodFrom}::date::timestamp at time zone ${outlet!.timezone}
        and o.created_at < (${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}
      group by i.product_id,i.product_name_snapshot,p.image_url,c.name order by quantity desc,i.product_name_snapshot limit 5`,
      app.sql`select extract(hour from created_at at time zone ${outlet!.timezone})::int as hour,count(*)::int as orders,coalesce(sum(grand_total),0) as revenue
        from orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='paid'
          and created_at>=${periodFrom}::date::timestamp at time zone ${outlet!.timezone} and created_at<(${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}
        group by 1 order by 1`,
      app.sql`select p.method,p.provider_name as provider,count(*)::int as count,coalesce(sum(p.amount),0) as total
        from payments p join orders o on o.id=p.order_id
        where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId} and o.status='paid' and p.status='paid'
          and o.created_at>=${periodFrom}::date::timestamp at time zone ${outlet!.timezone} and o.created_at<(${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}
        group by p.method,p.provider_name order by total desc`,
      app.sql`select order_type,count(*)::int as orders,coalesce(sum(grand_total),0) as revenue
        from orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='paid'
          and created_at>=${periodFrom}::date::timestamp at time zone ${outlet!.timezone} and created_at<(${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}
        group by order_type order by orders desc`,
      app.sql`select count(*) filter (where status in ('voided','refunded'))::int as count,
          coalesce(sum(grand_total) filter (where status in ('voided','refunded')),0) as total,
          coalesce(sum(discount_total) filter (where status='paid'),0) as discount
        from orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}
          and created_at>=${periodFrom}::date::timestamp at time zone ${outlet!.timezone} and created_at<(${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}`,
      app.sql`select id,order_number,order_type,table_number,customer_name,grand_total,created_at
        from orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='open'
        order by created_at`,
    ]);
    return {
      sales: starter ? { orders: sales?.orders, revenue: sales?.revenue, net_sales: sales?.net_sales } : sales,
      trend: starter ? trend.map(({ profit, ...day }) => day) : trend,
      topProducts,
      periodDays: days,
      ...(outletSummary && {
        outletSummary: {
          outlets: outletSummary,
          revenue: outletSummary.reduce((total, outlet) => total + Number(outlet.revenue), 0),
          profit: outletSummary.reduce((total, outlet) => total + Number(outlet.profit), 0),
        },
      }),
      periodFrom,
      periodTo,
      previousFrom,
      previousTo,
      previousRevenue: previous!.revenue,
      menuReadiness: {
        active: menuReadiness!.active,
        drafts: menuReadiness!.drafts,
        ready: Number(menuReadiness!.active) - Number(menuReadiness!.drafts),
      },
      openShifts,
      lowStock,
      activity,
      hourly,
      paymentMix,
      channels: starter ? [] : channels,
      reversals,
      openBills: starter ? [] : openBills,
      ...(!starter && { cost: sales!.cost }),
      updatedAt: new Date().toISOString(),
      timezone: outlet!.timezone,
    };
  });
};
