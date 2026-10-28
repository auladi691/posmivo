import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import ExcelJS from 'exceljs';
import { csvCell, fail, feature, id, permission } from '../core.js';
const filters = z
  .object({
    from: z.string().date(),
    to: z.string().date(),
    method: z.enum(['cash', 'qris_static', 'edc']).optional(),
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
            else p.method
          end as source
          from payments p where p.order_id=o.id
        ) payment_sources) as payment_sources
      from orders o join users u on u.id=o.cashier_user_id
      where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId}
        and o.status in ('paid','voided','refunded')
        and o.created_at>=${f.from}::date at time zone ${outlet!.timezone}
        and o.created_at<(${f.to}::date+1) at time zone ${outlet!.timezone}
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
      cogs: sum('cost_total'),
      grossProfit: sum('subtotal') - sum('discount_total') - sum('cost_total'),
      reversed: rows
        .filter((r) => r.status === 'voided' || r.status === 'refunded')
        .reduce((s, r) => s + Number(r.grand_total), 0),
    };
    const salesIds = paid.map((r) => r.id);
    const products = salesIds.length
      ? await app.sql`select product_name_snapshot as name,sum(quantity) as quantity,sum(line_total) as total from order_items where order_id in ${app.sql(salesIds)} group by product_name_snapshot order by total desc`
      : [];
    const orderIds = rows.map((r) => r.id);
    const allocations = orderIds.length
      ? await app.sql`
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
      : [];
    const payments = allocations.map((allocation) => ({
      method: allocation.method,
      providerName: allocation.provider_name,
      count: Number(allocation.count ?? 0),
      total: Number(allocation.total ?? 0),
      refundedCount: Number(allocation.refunded_count ?? 0),
      refundedTotal: Number(allocation.refunded_total ?? 0),
    }));
    const waste =
      await app.sql`select i.name,i.base_unit,-sum(m.quantity) as quantity,-sum(m.quantity*i.unit_cost) as estimated_cost from inventory_movements m join ingredients i on i.id=m.ingredient_id where m.organization_id=${req.user.organizationId} and m.outlet_id=${req.user.outletId} and m.type='waste' and m.created_at>=${f.from}::date at time zone ${outlet!.timezone} and m.created_at<(${f.to}::date+1) at time zone ${outlet!.timezone} group by i.id order by estimated_cost desc`;
    if (f.format === 'json')
      return {
        totals,
        products,
        payments,
        waste,
        rows,
        timezone: outlet!.timezone,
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
      'cost_total',
    ];
    const filename = `laporan-${f.from}-${f.to}.${f.format}`;
    reply.header('Content-Disposition', `attachment; filename="${filename}"`);
    if (f.format === 'csv') {
      reply.type('text/csv; charset=utf-8');
      return (
        '\ufeff' +
        [
          columns.map(csvCell).join(','),
          ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(',')),
        ].join('\r\n')
      );
    }
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Transaksi');
    sheet.columns = columns.map((key) => ({ header: key, key, width: 24 }));
    sheet.addRows(
      rows.map((r) => Object.fromEntries(columns.map((c) => [c, r[c]]))),
    );
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    reply.type(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    return Buffer.from(await workbook.xlsx.writeBuffer());
  });
  app.get('/dashboard', async (req) => {
    permission(req, 'reports.read');
    feature(req, 'reports');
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
    const trend = await app.sql`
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
      left join daily s on s.day=d.day::date order by d.day`;
    const [sales] =
      await app.sql`select count(*) as orders,coalesce(sum(grand_total),0) as revenue,coalesce(sum(subtotal-discount_total),0) as net_sales,coalesce(sum(cost_total),0) as cost from orders where outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and status='paid' and created_at>=${periodFrom}::date::timestamp at time zone ${outlet!.timezone} and created_at<(${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}`;
    const [previous] =
      await app.sql`select coalesce(sum(grand_total),0) as revenue from orders where outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and status='paid' and created_at>=${previousFrom}::date::timestamp at time zone ${outlet!.timezone} and created_at<(${previousTo}::date+1)::timestamp at time zone ${outlet!.timezone}`;
    const lowStock = req.user.features.includes('inventory')
      ? await app.sql`select i.id,i.name,i.base_unit,i.reorder_point,coalesce(sum(m.quantity),0) as balance,case when coalesce(sum(m.quantity),0)<=0 then 'empty' else 'low' end as severity from ingredients i left join inventory_movements m on m.ingredient_id=i.id and m.outlet_id=${req.user.outletId} where i.organization_id=${req.user.organizationId} and i.active group by i.id having coalesce(sum(m.quantity),0)<=i.reorder_point order by severity,i.name`
      : [];
    const [menuReadiness] = req.user.features.includes('catalog')
      ? await app.sql`select count(*) filter (where p.active)::int as active,count(*) filter (where p.active and not exists(select 1 from recipes r where r.product_id=p.id and r.active))::int as drafts from products p where p.organization_id=${req.user.organizationId}`
      : [{ active: 0, drafts: 0 }];
    const openShifts = req.user.features.includes('shifts')
      ? await app.sql`select s.id,s.opened_at,s.opening_cash,u.display_name,coalesce((select sum(p.amount) from payments p join orders o on o.id=p.order_id where o.shift_id=s.id and p.method='cash' and p.status='paid'),0) as cash_sales,coalesce((select sum(amount) from cash_movements where shift_id=s.id),0) as cash_movements from shifts s join users u on u.id=s.user_id where s.organization_id=${req.user.organizationId} and s.outlet_id=${req.user.outletId} and s.closed_at is null order by s.opened_at`
      : [];
    const activity =
      await app.sql`select o.id,o.order_number,o.status,o.grand_total,o.created_at,o.customer_name,o.order_type,o.table_number from orders o where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} order by created_at desc limit 12`;
    const topProducts =
      await app.sql`select i.product_id, i.product_name_snapshot as name,
      p.image_url, c.name as category, sum(i.quantity) as quantity
      from order_items i join orders o on o.id=i.order_id
      left join products p on p.id=i.product_id and p.organization_id=o.organization_id
      left join categories c on c.id=p.category_id
      where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId} and o.status='paid'
        and o.created_at >= ${periodFrom}::date::timestamp at time zone ${outlet!.timezone}
        and o.created_at < (${periodTo}::date+1)::timestamp at time zone ${outlet!.timezone}
      group by i.product_id,i.product_name_snapshot,p.image_url,c.name order by quantity desc,i.product_name_snapshot limit 5`;
    return {
      sales,
      trend,
      topProducts,
      periodDays: days,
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
      updatedAt: new Date().toISOString(),
      timezone: outlet!.timezone,
    };
  });
};
