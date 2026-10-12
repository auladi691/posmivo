import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import ExcelJS from 'exceljs';
import { csvCell, fail, feature, id, permission } from '../core.js';
const filters = z
  .object({
    from: z.string().date(),
    to: z.string().date(),
    method: z.enum(['cash', 'qris_static']).optional(),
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
    const rows =
      await app.sql`select o.id,o.order_number,o.created_at,o.status,o.subtotal,o.discount_total,o.tax_total,o.service_total,o.grand_total,o.cost_total,u.display_name,p.method from orders o join users u on u.id=o.cashier_user_id join payments p on p.order_id=o.id where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId} and o.created_at>=${f.from}::date at time zone ${outlet!.timezone} and o.created_at<(${f.to}::date+1) at time zone ${outlet!.timezone} and (${f.method ?? null}::text is null or p.method=${f.method ?? null}) and (${f.cashierId ?? null}::uuid is null or o.cashier_user_id=${f.cashierId ?? null}) order by o.created_at desc`;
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
        .filter((r) => r.status !== 'paid')
        .reduce((s, r) => s + Number(r.grand_total), 0),
    };
    const salesIds = paid.map((r) => r.id);
    const products = salesIds.length
      ? await app.sql`select product_name_snapshot as name,sum(quantity) as quantity,sum(line_total) as total from order_items where order_id in ${app.sql(salesIds)} group by product_name_snapshot order by total desc`
      : [];
    const payments = ['cash', 'qris_static'].map((method) => ({
      method,
      count: paid.filter((r) => r.method === method).length,
      total: paid
        .filter((r) => r.method === method)
        .reduce((s, r) => s + Number(r.grand_total), 0),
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
      'display_name',
      'method',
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
    const [sales] = await app.sql`select count(*) as orders,
                           coalesce(sum(grand_total),0) as revenue,
                           coalesce(sum(subtotal-discount_total),0) as net_sales,
                           coalesce(sum(cost_total),0) as cost,
                           coalesce((select sum(oi.quantity)::int from order_items oi join orders o2 on o2.id=oi.order_id where o2.outlet_id=${req.user.outletId} and o2.organization_id=${req.user.organizationId} and o2.status='paid' and (o2.created_at at time zone ${outlet!.timezone})::date=(now() at time zone ${outlet!.timezone})::date),0) as item_count,
                           coalesce(sum(guest_count)::int,0) as guest_count
                      from orders
                     where outlet_id=${req.user.outletId}
                       and organization_id=${req.user.organizationId}
                       and status='paid'
                       and (created_at at time zone ${outlet!.timezone})::date=(now() at time zone ${outlet!.timezone})::date`;
    const [previous] = await app.sql`select count(*) as orders,
                           coalesce(sum(grand_total),0) as revenue,
                           coalesce((select sum(oi.quantity)::int from order_items oi join orders o2 on o2.id=oi.order_id where o2.outlet_id=${req.user.outletId} and o2.organization_id=${req.user.organizationId} and o2.status='paid' and (o2.created_at at time zone ${outlet!.timezone})::date=((now() at time zone ${outlet!.timezone})::date-1)),0) as item_count,
                           coalesce(sum(guest_count)::int,0) as guest_count
                      from orders
                     where outlet_id=${req.user.outletId}
                       and organization_id=${req.user.organizationId}
                       and status='paid'
                       and (created_at at time zone ${outlet!.timezone})::date=((now() at time zone ${outlet!.timezone})::date-1)`;
    const hourlySales =
      await app.sql`select extract(hour from created_at at time zone ${outlet!.timezone})::int as hour,
                           coalesce(sum(grand_total),0) as revenue,
                           count(*)::int as orders
                      from orders
                     where outlet_id=${req.user.outletId}
                       and organization_id=${req.user.organizationId}
                       and status='paid'
                       and (created_at at time zone ${outlet!.timezone})::date=(now() at time zone ${outlet!.timezone})::date
                     group by hour
                     order by hour`;
    const favoriteProducts = req.user.features.includes('catalog')
      ? await app.sql`select oi.product_name_snapshot as name,
                             coalesce(p.image_url, '') as image_url,
                             coalesce(c.name, 'Menu') as category_name,
                             coalesce(sum(oi.quantity)::int, 0) as count,
                             coalesce(sum(oi.line_total), 0) as total
                        from order_items oi
                        join orders o on o.id=oi.order_id
                        left join products p on p.id=oi.product_id
                        left join categories c on c.id=p.category_id
                       where o.outlet_id=${req.user.outletId}
                         and o.organization_id=${req.user.organizationId}
                         and o.status='paid'
                         and (o.created_at at time zone ${outlet!.timezone})::date=(now() at time zone ${outlet!.timezone})::date
                       group by oi.product_name_snapshot, p.image_url, c.name
                       order by count desc, total desc
                       limit 6`
      : [];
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
      await app.sql`select o.id,o.order_number,o.status,o.grand_total,o.created_at,o.order_type,o.table_number,(select method from payments where order_id=o.id limit 1) as method from orders o where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} order by created_at desc limit 10`;
    return {
      sales,
      previous,
      previousRevenue: previous!.revenue,
      hourlySales,
      favoriteProducts,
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
