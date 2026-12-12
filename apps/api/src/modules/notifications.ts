import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import type { Role } from '@pos/contracts';
import { z } from 'zod';
import { fail, mutate, routeId } from '../core.js';
import { historicalPrintIssue } from '../print-issues.js';

type NotificationCategory = 'orders' | 'inventory' | 'operations' | 'device';

type NotificationSeed = {
  category: NotificationCategory;
  kind: string;
  title: string;
  message: string;
  route?: string;
  priority?: 'normal' | 'high';
  dedupeKey: string;
  createdAt?: string | Date;
};

const supervisors: Role[] = ['owner', 'manager'];

function rupiah(value: unknown) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));
}

function paymentMethodLabel(value: unknown) {
  const method = String(value ?? '').toLowerCase();
  if (method.startsWith('qris')) return 'QRIS';
  if (method.startsWith('edc')) return 'EDC';
  const labels: Record<string, string> = {
    cash: 'tunai',
    qris: 'QRIS',
    edc: 'EDC',
    bank_transfer: 'transfer bank',
    transfer: 'transfer bank',
  };
  return labels[method] ?? method.toUpperCase();
}

async function upsertNotification(
  sql: Sql,
  req: FastifyRequest,
  seed: NotificationSeed,
) {
  await sql`
    insert into notifications (
      organization_id,outlet_id,recipient_user_id,category,kind,title,message,
      route,priority,dedupe_key,created_at,updated_at
    ) values (
      ${req.user.organizationId},${req.user.outletId},${req.user.sub},
      ${seed.category},${seed.kind},${seed.title},${seed.message},
      ${seed.route ?? ''},${seed.priority ?? 'normal'},${seed.dedupeKey},
      ${seed.createdAt ?? new Date()},now()
    )
    on conflict (recipient_user_id,dedupe_key) do update set
      title=excluded.title,
      message=excluded.message,
      route=excluded.route,
      priority=excluded.priority,
      resolved_at=null,
      read_at=case
        when notifications.resolved_at is not null then null
        else notifications.read_at
      end,
      created_at=case
        when notifications.resolved_at is not null then excluded.created_at
        else notifications.created_at
      end,
      updated_at=now()
  `;
}

export function notificationEventForRole(
  row: Record<string, unknown>,
  role: Role,
) {
  const action = String(row.action ?? '');
  const metadata = (row.metadata ?? {}) as Record<string, unknown>;
  const table = String(row.table_number ?? metadata.tableNumber ?? '');
  const customer = String(row.customer_name ?? metadata.customerName ?? '');
  const orderType = String(row.order_type ?? metadata.orderType ?? 'takeaway');
  const orderLabel = table
    ? `Pesanan meja ${table}${customer ? ` atas nama ${customer}` : ''}`
    : customer
      ? `Pesanan atas nama ${customer}`
      : orderType === 'dine_in'
        ? 'Pesanan makan di sini'
        : 'Pesanan bawa pulang';
  const orderContext = `${orderLabel.charAt(0).toLowerCase()}${orderLabel.slice(1)}`;
  const actor = String(row.display_name ?? 'Anggota tim');

  const isNewOrder = ['table_order.opened', 'table_order.items_added'].includes(
    action,
  );
  if (
    (isNewOrder && ['owner', 'manager', 'staff'].includes(role)) ||
    (action === 'sale.paid' && role === 'staff')
  ) {
    return {
      category: 'orders' as const,
      kind: 'order_new',
      title:
        action === 'table_order.items_added'
          ? 'Menu ditambahkan ke pesanan'
          : 'Pesanan baru masuk',
      message:
        action === 'table_order.items_added'
          ? `${orderLabel} mendapat tambahan menu dari ${actor}.`
          : `${orderLabel} dibuat oleh ${actor}.`,
      route: 'orders',
      priority: 'normal' as const,
    };
  }

  if (
    ['sale.paid', 'table_order.paid', 'table_order.split_paid'].includes(
      action,
    ) &&
    supervisors.includes(role)
  ) {
    const paid = metadata.paidAmount ?? metadata.total;
    const remaining = Number(metadata.remainingTotal ?? 0);
    const method = paymentMethodLabel(metadata.method);
    const partial = action === 'table_order.split_paid';
    return {
      category: 'operations' as const,
      kind: partial ? 'payment_partial' : 'payment_paid',
      title: partial ? 'Pembayaran sebagian tercatat' : 'Pembayaran lunas',
      message: `${rupiah(paid)} diterima untuk ${orderContext}${method ? ` melalui ${method}` : ''}.${partial ? ` Sisa tagihan ${rupiah(remaining)}.` : ''}`,
      route: 'orders',
      priority: 'normal' as const,
    };
  }

  if (action === 'order.fulfillment') {
    const status = String(metadata.status ?? '');
    if (
      status === 'ready' &&
      ['owner', 'manager', 'cashier', 'waiter'].includes(role)
    )
      return {
        category: 'orders' as const,
        kind: 'order_ready',
        title: 'Pesanan siap disajikan',
        message: `${orderLabel} siap disajikan. Konfirmasi setelah pesanan diterima pelanggan.`,
        route: 'orders',
        priority: 'high' as const,
      };
    if (status === 'served' && supervisors.includes(role))
      return {
        category: 'orders' as const,
        kind: 'order_served',
        title: 'Pesanan telah diserahkan',
        message: `${orderLabel} diserahkan kepada pelanggan oleh ${actor}.`,
        route: 'orders',
        priority: 'normal' as const,
      };
    return null;
  }

  if (
    ['sale.void', 'sale.refund', 'table_order.cancelled'].includes(action) &&
    supervisors.includes(role)
  ) {
    const message =
      action === 'sale.refund'
        ? `Pembayaran untuk ${orderContext} dikembalikan oleh ${actor}. Lihat alasannya di riwayat transaksi.`
        : `${orderLabel} dibatalkan oleh ${actor}. Lihat alasannya di riwayat transaksi.`;
    return {
      category: 'operations' as const,
      kind: 'sale_reversal',
      title:
        action === 'sale.refund'
          ? 'Pengembalian uang dicatat'
          : 'Pesanan dibatalkan',
      message,
      route: 'orders',
      priority: 'high' as const,
    };
  }

  if (action.startsWith('shift.') && supervisors.includes(role)) {
    const titles: Record<string, string> = {
      'shift.opened': 'Shift dibuka',
      'shift.closed': 'Shift ditutup',
      'shift.cash_movement': 'Kas shift berubah',
    };
    const messages: Record<string, string> = {
      'shift.opened': `${actor} membuka shift outlet.`,
      'shift.closed': `${actor} menutup shift outlet.`,
      'shift.cash_movement': `${actor} mencatat perubahan kas shift.`,
    };
    return {
      category: 'operations' as const,
      kind: action,
      title: titles[action] ?? 'Aktivitas shift',
      message: messages[action] ?? `${actor} memperbarui shift outlet.`,
      route: 'shifts',
      priority:
        action === 'shift.cash_movement'
          ? ('high' as const)
          : ('normal' as const),
    };
  }

  return null;
}

async function syncAuditNotifications(sql: Sql, req: FastifyRequest) {
  const rows = await sql`
    select a.id,a.action,a.metadata,a.created_at,a.actor_user_id,
      u.display_name,o.order_number,o.order_type,o.table_number,o.customer_name
    from audit_logs a
    left join users u on u.id=a.actor_user_id
    left join orders o on a.entity_type='order' and o.id::text=a.entity_id
    where a.organization_id=${req.user.organizationId}
      and a.outlet_id=${req.user.outletId}
      and a.created_at>=now()-interval '24 hours'
      and a.actor_user_id is distinct from ${req.user.sub}::uuid
    order by a.created_at desc
    limit 150
  `;
  for (const row of rows) {
    const event = notificationEventForRole(row, req.user.role);
    if (!event) continue;
    await upsertNotification(sql, req, {
      ...event,
      dedupeKey: `audit:${row.id}`,
      createdAt: row.created_at,
    });
  }
}

async function resolveInactiveState(
  sql: Sql,
  req: FastifyRequest,
  kind: string,
  activeKeys: Set<string>,
) {
  const rows = await sql`
    select id,dedupe_key from notifications
    where recipient_user_id=${req.user.sub}
      and organization_id=${req.user.organizationId}
      and outlet_id=${req.user.outletId}
      and kind=${kind}
      and resolved_at is null
  `;
  for (const row of rows)
    if (!activeKeys.has(String(row.dedupe_key)))
      await sql`update notifications set resolved_at=now(),updated_at=now() where id=${row.id}`;
}

async function syncInventoryNotifications(sql: Sql, req: FastifyRequest) {
  if (!['owner', 'manager', 'staff'].includes(req.user.role)) return;
  const lowStock = await sql`
    select i.id,i.name,i.base_unit,i.reorder_point,
      coalesce(sum(m.quantity),0) as balance
    from ingredients i
    left join inventory_movements m
      on m.ingredient_id=i.id and m.outlet_id=${req.user.outletId}
    where i.organization_id=${req.user.organizationId}
      and i.active and coalesce(i.reorder_point,0)>0
    group by i.id
    having coalesce(sum(m.quantity),0)<=i.reorder_point
    order by i.name
  `;
  const lowKeys = new Set<string>();
  for (const item of lowStock) {
    const key = `stock-low:${req.user.outletId}:${item.id}`;
    lowKeys.add(key);
    await upsertNotification(sql, req, {
      category: 'inventory',
      kind: 'stock_low',
      title: `Stok ${item.name} menipis`,
      message: `Tersisa ${Number(item.balance).toLocaleString('id-ID')} ${item.base_unit}; batas minimum ${Number(item.reorder_point).toLocaleString('id-ID')} ${item.base_unit}.`,
      route: 'inventory',
      priority: 'high',
      dedupeKey: key,
    });
  }
  await resolveInactiveState(sql, req, 'stock_low', lowKeys);

  const expiring = await sql`
    select b.id,b.expires_at,b.remaining_quantity,i.name,i.base_unit
    from inventory_batches b
    join ingredients i on i.id=b.ingredient_id
    where b.organization_id=${req.user.organizationId}
      and b.outlet_id=${req.user.outletId}
      and b.remaining_quantity>0
      and b.expires_at between current_date and current_date+3
    order by b.expires_at,i.name
  `;
  const expiryKeys = new Set<string>();
  for (const batch of expiring) {
    const key = `stock-expiry:${req.user.outletId}:${batch.id}`;
    expiryKeys.add(key);
    const expires = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${batch.expires_at}T00:00:00Z`));
    await upsertNotification(sql, req, {
      category: 'inventory',
      kind: 'stock_expiry',
      title: `${batch.name} segera kedaluwarsa`,
      message: `${Number(batch.remaining_quantity).toLocaleString('id-ID')} ${batch.base_unit} perlu digunakan sebelum ${expires}.`,
      route: 'inventory',
      priority: 'high',
      dedupeKey: key,
    });
  }
  await resolveInactiveState(sql, req, 'stock_expiry', expiryKeys);
}

async function syncDeviceNotifications(sql: Sql, req: FastifyRequest) {
  const maySeeCustomer = ['owner', 'manager', 'cashier'].includes(
    req.user.role,
  );
  const maySeeStaff = ['owner', 'manager', 'staff'].includes(req.user.role);
  if (!maySeeCustomer && !maySeeStaff) return;
  const failed = await sql`
    select j.target,count(*)::int as count,max(j.updated_at) as updated_at from print_jobs j
    where j.organization_id=${req.user.organizationId} and j.outlet_id=${req.user.outletId}
      and j.status='failed' and not ${historicalPrintIssue(sql)}
      and j.updated_at>=now()-interval '24 hours'
    group by j.target
  `;
  const failedKeys = new Set<string>();
  for (const job of failed) {
    if (
      (job.target === 'customer' && !maySeeCustomer) ||
      (job.target !== 'customer' && !maySeeStaff)
    )
      continue;
    const key = `print-failed:${job.target}`;
    failedKeys.add(key);
    await upsertNotification(sql, req, {
      category: 'device',
      kind: 'print_failed',
      title:
        job.target === 'customer'
          ? 'Periksa cetak struk pelanggan'
          : job.target === 'bar'
            ? 'Periksa cetak tiket bar'
            : job.target === 'kitchen'
              ? 'Periksa cetak tiket dapur'
              : 'Periksa cetak tiket staf',
      message: `${job.count} ${job.target === 'customer' ? 'struk pelanggan' : job.target === 'bar' ? 'tiket bar' : job.target === 'kitchen' ? 'tiket dapur' : 'tiket staf'} perlu diperiksa. Lihat hasil kertas sebelum mencetak ulang agar tidak menggandakan struk.`,
      route: supervisors.includes(req.user.role) ? 'settings' : 'orders',
      priority: 'high',
      dedupeKey: key,
      createdAt: job.updated_at,
    });
  }
  await resolveInactiveState(sql, req, 'print_failed', failedKeys);

  if (!supervisors.includes(req.user.role)) return;
  const agents = await sql`
    select count(*)::int as count from print_agents pa join devices d on d.id=pa.device_id
    where pa.organization_id=${req.user.organizationId}
      and pa.outlet_id=${req.user.outletId} and d.revoked_at is null
      and (pa.status<>'ready' or pa.last_seen_at is null or pa.last_seen_at<now()-interval '2 minutes')
  `;
  const agentKeys = new Set<string>();
  if (Number(agents[0]?.count) > 0) {
    const key = 'print-agent-offline';
    agentKeys.add(key);
    await upsertNotification(sql, req, {
      category: 'device',
      kind: 'print_agent_offline',
      title: 'Tablet printer belum siap',
      message:
        'Buka Posmivo pada tablet yang dipakai mencetak. Pastikan akun masih masuk dan kedua koneksi printer sudah diatur.',
      route: 'settings',
      priority: 'high',
      dedupeKey: key,
    });
  }
  await resolveInactiveState(sql, req, 'print_agent_offline', agentKeys);
}

async function syncSelfOrderNotifications(sql: Sql, req: FastifyRequest) {
  if (!['owner', 'manager', 'cashier', 'waiter'].includes(req.user.role)) return;
  const rows = await sql`
    select id,order_code,customer_name,table_number,order_type,grand_total,created_at
    from self_orders
    where organization_id=${req.user.organizationId}
      and outlet_id=${req.user.outletId}
      and status='pending_confirmation'
    order by created_at desc limit 50
  `;
  const active = new Set<string>();
  for (const row of rows) {
    const dedupeKey = `self_order:${row.id}`;
    active.add(dedupeKey);
    const place = row.order_type === 'dine_in'
      ? row.table_number ? `meja ${row.table_number}` : 'makan di sini'
      : 'bawa pulang';
    await upsertNotification(sql, req, {
      category: 'orders',
      kind: 'self_order_new',
      title: 'Pesanan mandiri masuk',
      message: `${row.order_code} · ${row.customer_name} · ${place} · ${rupiah(row.grand_total)}. Datangi pelanggan untuk konfirmasi pesanan.`,
      route: 'orders',
      priority: 'high',
      dedupeKey,
      createdAt: row.created_at,
    });
  }
  await resolveInactiveState(sql, req, 'self_order_new', active);
}

async function syncNotifications(sql: Sql, req: FastifyRequest) {
  await syncAuditNotifications(sql, req);
  await syncSelfOrderNotifications(sql, req);
  await syncInventoryNotifications(sql, req);
  await syncDeviceNotifications(sql, req);
}

export const notificationRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get('/notifications', async (req) => {
    const query = z
      .object({
        category: z
          .enum(['all', 'orders', 'inventory', 'operations', 'device'])
          .default('all'),
        unread: z.enum(['true', 'false']).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(50),
      })
      .parse(req.query);
    await syncNotifications(app.sql, req);
    const category = query.category === 'all' ? null : query.category;
    const unread = query.unread === 'true' ? true : null;
    const [items, count] = await Promise.all([
      app.sql`
        select id,category,kind,title,message,route,priority,read_at,created_at
        from notifications
        where organization_id=${req.user.organizationId}
          and outlet_id=${req.user.outletId}
          and recipient_user_id=${req.user.sub}
          and resolved_at is null
          and (${category}::text is null or category=${category})
          and (${unread}::boolean is null or read_at is null)
        order by (read_at is null) desc,
          case when priority='high' then 0 else 1 end,
          created_at desc
        limit ${query.limit}
      `,
      app.sql`
        select count(*)::int as count from notifications
        where organization_id=${req.user.organizationId}
          and outlet_id=${req.user.outletId}
          and recipient_user_id=${req.user.sub}
          and resolved_at is null and read_at is null
      `,
    ]);
    return { notifications: items, unreadCount: Number(count[0]?.count ?? 0) };
  });

  app.post('/notifications/read-all', async (req) =>
    mutate(app.sql, req, async (tx) => {
      await tx`
        update notifications set read_at=coalesce(read_at,now()),updated_at=now()
        where organization_id=${req.user.organizationId}
          and outlet_id=${req.user.outletId}
          and recipient_user_id=${req.user.sub}
          and resolved_at is null
      `;
      return { ok: true };
    }),
  );

  app.post('/notifications/:id/read', async (req) =>
    mutate(app.sql, req, async (tx) => {
      const [notification] = await tx`
        update notifications set read_at=coalesce(read_at,now()),updated_at=now()
        where id=${routeId(req)}
          and organization_id=${req.user.organizationId}
          and outlet_id=${req.user.outletId}
          and recipient_user_id=${req.user.sub}
        returning id
      `;
      if (!notification) fail(404, 'Notifikasi tidak ditemukan.');
      return { ok: true };
    }),
  );
};
