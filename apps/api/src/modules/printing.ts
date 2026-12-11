import { randomUUID } from 'node:crypto';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import { hasBasicSales, printTargets, type PrintTarget } from '@pos/contracts';
import {
  outletSettingsRow, audit, fail, id, mutate, permission, routeId } from '../core.js';
import { historicalPrintIssue } from '../print-issues.js';

export type AutomaticPrintSettings = {
  customerAutoPrint: boolean;
  staffAutoPrint: boolean;
  staffTicketTitle: string;
  productionPrintMode?: 'combined' | 'stations';
  barAutoPrint?: boolean;
  kitchenAutoPrint?: boolean;
  barCategoryIds?: string[];
  kitchenCategoryIds?: string[];
};

export type PrintJobSpec = {
  target: PrintTarget;
  kind: 'receipt' | 'ticket';
  idempotencyKey: string;
  payload: Record<string, unknown>;
};

export async function requireStationPrintSchema(sql: Sql) {
  const [constraint] = await sql`select pg_get_constraintdef(oid) as definition
    from pg_constraint where conrelid=to_regclass('public.print_jobs')
    and conname='print_jobs_target_check'`;
  if (
    !constraint?.definition?.includes("'bar'") ||
    !constraint.definition.includes("'kitchen'")
  )
    fail(
      409,
      'Pembaruan tiga printer belum terpasang pada database. Terapkan migrasi printer sebelum mengaktifkan mode ini.',
    );
}

export function supportsPaymentReceipts(version: string) {
  const parsed = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
  if (!parsed) return false;
  const [major, minor, patch] = parsed.slice(1).map(Number);
  return major! > 0 || minor! > 2 || (minor === 2 && patch! >= 5);
}

export function buildAutomaticPrintJobs(options: {
  orderId: string;
  orderNumber: string;
  settings: AutomaticPrintSettings;
  customer?: boolean;
  paymentId?: string;
  staffItemIds?: string[];
  productionItems?: { id: string; categoryId: string }[];
}): PrintJobSpec[] {
  const jobs: PrintJobSpec[] = [];
  const itemIds = [...new Set(options.staffItemIds ?? [])].sort();
  if (options.customer && options.settings.customerAutoPrint)
    jobs.push({
      target: 'customer',
      kind: 'receipt',
      idempotencyKey: `customer:${options.orderId}:${options.paymentId ?? 'paid'}`,
      payload: {
        orderId: options.orderId,
        orderNumber: options.orderNumber,
        ...(options.paymentId ? { paymentId: options.paymentId } : {}),
      },
    });
  if (options.settings.productionPrintMode === 'stations') {
    for (const target of ['bar', 'kitchen'] as const) {
      if (!options.settings[`${target}AutoPrint`]) continue;
      const categories = new Set(
        options.settings[`${target}CategoryIds`] ?? [],
      );
      const routed = [
        ...new Set(
          (options.productionItems ?? [])
            .filter(
              (item) =>
                itemIds.includes(item.id) && categories.has(item.categoryId),
            )
            .map((item) => item.id),
        ),
      ].sort();
      if (!routed.length) continue;
      jobs.push({
        target,
        kind: 'ticket',
        idempotencyKey: `${target}:${options.orderId}:${routed.join(',')}`,
        payload: {
          orderId: options.orderId,
          orderNumber: options.orderNumber,
          itemIds: routed,
          title: target === 'bar' ? 'TIKET BAR' : 'TIKET DAPUR',
        },
      });
    }
  } else if (itemIds.length && options.settings.staffAutoPrint)
    jobs.push({
      target: 'staff',
      kind: 'ticket',
      idempotencyKey: `staff:${options.orderId}:${itemIds.join(',')}`,
      payload: {
        orderId: options.orderId,
        orderNumber: options.orderNumber,
        itemIds,
        title: options.settings.staffTicketTitle,
      },
    });
  return jobs;
}

export async function enqueueAutomaticPrintJobs(
  tx: Sql,
  req: FastifyRequest,
  options: Parameters<typeof buildAutomaticPrintJobs>[0],
) {
  if (hasBasicSales(req.user.subscription?.package)) options = { ...options, staffItemIds: [] };
  let productionItems: { id: string; categoryId: string }[] = [];
  if (
    options.settings.productionPrintMode === 'stations' &&
    options.staffItemIds?.length
  ) {
    productionItems =
      (await tx`select oi.id,p.category_id as "categoryId" from order_items oi
      join products p on p.id=oi.product_id where oi.order_id=${options.orderId}
      and oi.id in ${tx(options.staffItemIds)}`) as typeof productionItems;
  }
  const jobs = buildAutomaticPrintJobs({ ...options, productionItems });
  if (!jobs.length) return 0;
  const [table] = await tx`select to_regclass('public.print_jobs') as name`;
  if (!table?.name) return 0;
  for (const job of jobs)
    await tx`
      insert into print_jobs (
        organization_id,outlet_id,order_id,target,kind,payload,idempotency_key
      ) values (
        ${req.user.organizationId},${req.user.outletId},${options.orderId},
        ${job.target},${job.kind},${tx.json(job.payload as never)},
        ${job.idempotencyKey}
      ) on conflict (organization_id,idempotency_key) do nothing
    `;
  return jobs.length;
}

const printerState = z.object({
  configured: z.boolean(),
  name: z.string().trim().max(100).default(''),
  connection: z.enum(['lan', 'bluetooth', 'system', 'none']),
  status: z.enum(['ready', 'offline', 'error', 'unconfigured']),
  paperWidth: z.enum(['58', '80']).optional(),
});

const agentSchema = z.object({
  deviceId: id,
  appVersion: z.string().trim().max(40).default(''),
  status: z.enum(['ready', 'degraded', 'offline']),
  lastError: z.string().trim().max(500).default(''),
  printers: z.object({
    customer: printerState,
    staff: printerState.optional(),
    bar: printerState.optional(),
    kitchen: printerState.optional(),
  }),
});

export const printingRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);
  const requireReprintConfirmation = (state: unknown, confirmed: boolean) => {
    if (state === 'unknown' && !confirmed)
      throw Object.assign(
        new Error(
          'Hasil cetak sebelumnya belum pasti. Periksa kertas sebelum mencetak ulang agar tidak menggandakan struk.',
        ),
        { statusCode: 409, publicCode: 'PRINT_RESULT_UNCERTAIN' },
      );
  };
  app.get('/print-jobs/:id', async (req) => {
    permission(req, 'sales.create');
    const [job] =
      await app.sql`select id,status,delivery_state from print_jobs where id=${routeId(req)} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}`;
    if (!job) fail(404, 'Tugas cetak tidak ditemukan.');
    return job;
  });

  app.post('/sales/:id/print', async (req) => {
    permission(req, 'sales.create');
    const data = z
      .object({
        target: z.enum(printTargets),
        itemIds: z.array(id).max(200).default([]),
        confirmDuplicate: z.boolean().default(false),
        paymentId: id.optional(),
      })
      .parse(req.body);
    if (hasBasicSales(req.user.subscription?.package) && data.target !== 'customer')
      fail(403, 'Cetak tiket produksi tidak termasuk paket saat ini.');
    return mutate(app.sql, req, async (tx) => {
      const [order] =
        await tx`select id,order_number from orders where id=${routeId(req)}
        and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}`;
      if (!order) fail(404, 'Pesanan tidak ditemukan.');
      if (data.paymentId) {
        if (data.target !== 'customer')
          fail(400, 'Pilih struk pelanggan untuk pembayaran.');
        const [payment] =
          await tx`select id from payments where id=${data.paymentId} and order_id=${order.id}`;
        if (!payment) fail(404, 'Pembayaran tidak ditemukan pada pesanan ini.');
      }
      if (data.target === 'bar' || data.target === 'kitchen')
        await requireStationPrintSchema(tx);
      const organization =
        await outletSettingsRow(tx, req.user.organizationId, req.user.outletId);
      const settings = (organization?.settings ?? {}) as AutomaticPrintSettings;
      const stationMode = settings.productionPrintMode === 'stations';
      if ((data.target === 'bar' || data.target === 'kitchen') && !stationMode)
        fail(
          409,
          'Aktifkan pemisahan bar dan dapur pada pengaturan printer terlebih dahulu.',
        );
      if (data.target === 'staff' && stationMode)
        fail(400, 'Pilih tiket bar atau tiket dapur untuk pesanan ini.');
      if (data.target === 'customer' && data.itemIds.length)
        fail(400, 'Struk pelanggan mencakup seluruh pesanan.');
      let itemIds: string[] = [];
      if (data.target !== 'customer') {
        const items = await tx`select oi.id,p.category_id from order_items oi
          join products p on p.id=oi.product_id where oi.order_id=${order.id}`;
        const categories = new Set(
          data.target === 'staff'
            ? []
            : (settings[`${data.target}CategoryIds`] ?? []),
        );
        const eligible = items.filter(
          (item) =>
            data.target === 'staff' ||
            categories.has(item.category_id as string),
        );
        const selected = new Set(data.itemIds);
        itemIds = eligible
          .filter((item) => !selected.size || selected.has(item.id as string))
          .map((item) => item.id as string)
          .sort();
        if (selected.size && itemIds.length !== selected.size)
          fail(
            400,
            'Item cetak harus berasal dari pesanan dan kategori tujuan yang dipilih.',
          );
        if (!itemIds.length)
          fail(409, 'Tidak ada menu pada kategori tujuan cetak ini.');
      }
      const agents =
        await tx`select a.device_id,a.app_version from print_agents a join devices d on d.id=a.device_id
        where a.organization_id=${req.user.organizationId} and a.outlet_id=${req.user.outletId}
        and d.revoked_at is null and a.last_seen_at > now()-interval '45 seconds'
        and coalesce((a.printer_summary->${data.target}->>'configured')::boolean,false)
        and a.printer_summary->${data.target}->>'connection' in ('bluetooth','lan')`;
      const agent = agents.find(
        (agent) =>
          !data.paymentId ||
          supportsPaymentReceipts(agent.app_version as string),
      );
      if (!agent)
        fail(
          409,
          data.paymentId
            ? 'Perbarui tablet printer ke Posmivo APK 0.2.5 atau lebih baru untuk mencetak struk per pembayaran.'
            : req.user.permissions.includes('settings.manage')
              ? 'Printer belum siap. Buka Posmivo Android pada tablet printer, lalu periksa koneksinya melalui Pengaturan.'
              : 'Printer belum siap. Pastikan Posmivo Android terbuka pada tablet printer. Minta Pemilik atau Manager memeriksa pengaturan printer.',
        );
      const [existing] =
        await tx`select id,status,delivery_state from print_jobs
        where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}
        and order_id=${order.id} and target=${data.target} and kind in ('receipt','ticket')
        and coalesce(payload->>'paymentId','')=${data.paymentId ?? ''}
        and status in ('queued','processing','failed')
        and (${data.target === 'customer'} or coalesce(payload->'itemIds','[]'::jsonb)=${tx.json(itemIds)} or delivery_state='unknown')
        order by case when delivery_state='unknown' then 0 when status='processing' then 1 when status='queued' then 2 else 3 end,created_at,id
        limit 1 for update`;
      if (existing) {
        requireReprintConfirmation(
          existing.delivery_state,
          data.confirmDuplicate,
        );
        if (existing.status === 'failed')
          await tx`update print_jobs set status='queued',delivery_state='not_sent',payload=payload-'reviewedAt'-'historicalHold',attempts=0,
          available_at=now(),last_error='',claimed_by_device_id=null,claimed_at=null,updated_at=now() where id=${existing.id}`;
        await audit(tx, req, 'printer.manual_requested', 'order', order.id, {
          target: data.target,
          jobId: existing.id,
          reused: true,
        });
        return {
          jobId: existing.id,
          status: existing.status === 'processing' ? 'processing' : 'queued',
          target: data.target,
          reused: true,
        };
      }
      const jobId = randomUUID();
      const payload = {
        orderId: order.id,
        orderNumber: order.order_number,
        ...(data.paymentId ? { paymentId: data.paymentId } : {}),
        ...(data.target === 'customer'
          ? {}
          : {
              itemIds,
              title:
                data.target === 'bar'
                  ? 'TIKET BAR'
                  : data.target === 'kitchen'
                    ? 'TIKET DAPUR'
                    : (settings.staffTicketTitle ?? 'TIKET STAF'),
            }),
      };
      await tx`insert into print_jobs (id,organization_id,outlet_id,order_id,target,kind,payload,idempotency_key)
        values (${jobId},${req.user.organizationId},${req.user.outletId},${order.id},${data.target},
        ${data.target === 'customer' ? 'receipt' : 'ticket'},${tx.json(payload)},${`manual:${String(req.headers['idempotency-key'])}`})`;
      await audit(tx, req, 'printer.manual_requested', 'order', order.id, {
        target: data.target,
        jobId,
        reused: false,
      });
      return { jobId, status: 'queued', target: data.target, reused: false };
    });
  });

  app.post('/print-agent/heartbeat', async (req) => {
    permission(req, 'sales.create');
    const data = agentSchema.parse(req.body);
    const [device] = await app.sql`
      select id from devices
      where id=${data.deviceId}
        and organization_id=${req.user.organizationId}
        and outlet_id=${req.user.outletId}
        and platform='android'
        and revoked_at is null
    `;
    if (!device)
      fail(403, 'Daftarkan tablet Android sebelum menjalankan layanan cetak.');
    await app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`
        insert into print_agents (
          device_id,organization_id,outlet_id,app_version,status,
          printer_summary,last_error,last_seen_at
        ) values (
          ${data.deviceId},${req.user.organizationId},${req.user.outletId},
          ${data.appVersion},${data.status},${tx.json(data.printers as never)},
          ${data.lastError},now()
        ) on conflict (device_id) do update set
          app_version=excluded.app_version,
          status=excluded.status,
          printer_summary=excluded.printer_summary,
          last_error=excluded.last_error,
          last_seen_at=now(),
          updated_at=now()
      `;
      await tx`update devices set last_seen_at=now(),updated_at=now() where id=${data.deviceId}`;
    });
    return {
      ok: true,
      deliveryProtocol: 2,
      serverTime: new Date().toISOString(),
    };
  });

  app.post('/print-jobs/claim', async (req) => {
    permission(req, 'sales.create');
    const data = z
      .object({
        deviceId: id,
        targets: z.array(z.enum(printTargets)).min(1).max(4),
      })
      .parse(req.body);
    const acceptsCustomer = data.targets.includes('customer');
    const organization =
      await outletSettingsRow(app.sql, req.user.organizationId, req.user.outletId);
    const acceptsStaff =
      req.user.subscription?.package !== 'starter' && data.targets.includes('staff') &&
      organization?.settings?.productionPrintMode !== 'stations';
    const acceptsBar = req.user.subscription?.package !== 'starter' && data.targets.includes('bar');
    const acceptsKitchen = req.user.subscription?.package !== 'starter' && data.targets.includes('kitchen');
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      const [device] = await tx`
      select d.id,a.app_version from devices d join print_agents a on a.device_id=d.id
      where d.id=${data.deviceId}
        and d.organization_id=${req.user.organizationId}
        and d.outlet_id=${req.user.outletId}
        and d.platform='android'
        and d.revoked_at is null
        and a.last_seen_at > now() - interval '2 minutes'
      for share of d`;
      if (!device) fail(403, 'Layanan cetak tablet belum aktif.');
      await tx`update print_jobs set status='failed',delivery_state='unknown',
        last_error='Tablet terputus saat mencetak. Periksa hasil kertas sebelum mencetak ulang.',updated_at=now()
        where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}
        and status='processing' and claimed_at < now()-interval '2 minutes'`;
      const [job] = await tx`
        with candidate as (
          select id from print_jobs
          where organization_id=${req.user.organizationId}
            and outlet_id=${req.user.outletId}
            and available_at <= now()
            and (payload->>'paymentId' is null or ${supportsPaymentReceipts(String(device.app_version))})
            and (
              (target='customer' and ${acceptsCustomer})
              or (target='staff' and ${acceptsStaff})
              or (target='bar' and ${acceptsBar})
              or (target='kitchen' and ${acceptsKitchen})
            )
            and (
              status='queued'
            )
            and attempts < max_attempts
          order by created_at,id
          limit 1
          for update skip locked
        )
        update print_jobs j set
          status='processing',
          delivery_state='sending',
          claimed_by_device_id=${data.deviceId},
          claimed_at=now(),
          attempts=j.attempts+1,
          last_error='',
          updated_at=now()
        from candidate c
        where j.id=c.id
        returning j.*
      `;
      return { job: job ?? null };
    });
  });

  app.post('/print-jobs/:id/complete', async (req) => {
    permission(req, 'sales.create');
    const data = z.object({ deviceId: id }).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [job] = await tx`
        update print_jobs set
          status='printed',delivery_state='sent',completed_at=now(),last_error='',updated_at=now()
        where id=${routeId(req)}
          and organization_id=${req.user.organizationId}
          and outlet_id=${req.user.outletId}
          and claimed_by_device_id=${data.deviceId}
          and (status='processing' or (status='failed' and delivery_state='unknown'))
        returning *
      `;
      if (!job)
        fail(409, 'Tugas cetak sudah selesai atau diambil perangkat lain.');
      return { ok: true };
    });
  });

  app.post('/print-jobs/:id/fail', async (req) => {
    permission(req, 'sales.create');
    const data = z
      .object({
        deviceId: id,
        error: z.string().trim().min(1).max(500),
        deliveryState: z.enum(['not_sent', 'unknown']).default('unknown'),
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [job] = await tx`
        update print_jobs set
          status=case when ${data.deliveryState === 'unknown'} or attempts >= max_attempts then 'failed' else 'queued' end,
          delivery_state=${data.deliveryState},
          available_at=case
            when attempts >= max_attempts then available_at
            else now() + make_interval(secs => least(60, attempts * 5))
          end,
          claimed_by_device_id=null,
          claimed_at=null,
          last_error=${data.error},
          updated_at=now()
        where id=${routeId(req)}
          and organization_id=${req.user.organizationId}
          and outlet_id=${req.user.outletId}
          and claimed_by_device_id=${data.deviceId}
          and status='processing'
        returning *
      `;
      if (!job)
        fail(409, 'Tugas cetak sudah selesai atau diambil perangkat lain.');
      return { ok: true, status: job.status };
    });
  });

  app.get('/print-agent/status', async (req) => {
    permission(req, 'settings.manage');
    const [tables] = await app.sql`
      select
        to_regclass('public.print_agents') as agents_table,
        to_regclass('public.print_jobs') as jobs_table
    `;
    if (!tables?.agents_table || !tables?.jobs_table) {
      return {
        agents: [],
        queue: { pending: 0, failed: 0, history: 0, printed_today: 0 },
        failedJobs: [],
      };
    }
    const agents = await app.sql`
      select a.*,d.name as device_name,
        case when a.last_seen_at > now() - interval '45 seconds'
          then a.status else 'offline' end as live_status
      from print_agents a join devices d on d.id=a.device_id
      where a.organization_id=${req.user.organizationId}
        and a.outlet_id=${req.user.outletId}
        and d.revoked_at is null
      order by a.last_seen_at desc nulls last
    `;
    const [counts] = await app.sql`
      select
        count(*) filter (where j.status in ('queued','processing'))::int as pending,
        count(*) filter (where j.status='failed' and not ${historicalPrintIssue(app.sql)})::int as failed,
        count(*) filter (where j.status='failed' and ${historicalPrintIssue(app.sql)})::int as history,
        count(*) filter (where j.status='printed' and j.completed_at > now()-interval '24 hours')::int as printed_today
      from print_jobs j where j.organization_id=${req.user.organizationId} and j.outlet_id=${req.user.outletId}
    `;
    const failedJobs = await app.sql`
      select j.id,j.target,j.kind,j.last_error,j.attempts,j.created_at,j.delivery_state
      from print_jobs j where j.organization_id=${req.user.organizationId} and j.outlet_id=${req.user.outletId}
        and j.status='failed' and not ${historicalPrintIssue(app.sql)}
      order by j.updated_at desc,j.id limit 3
    `;
    return {
      agents,
      queue: counts ?? { pending: 0, failed: 0, history: 0, printed_today: 0 },
      failedJobs,
    };
  });

  app.get('/print-jobs/issues', async (req) => {
    permission(req, 'settings.manage');
    const query = z
      .object({
        scope: z.enum(['active', 'history']).default('active'),
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(10).default(8),
      })
      .parse(req.query);
    const history = query.scope === 'history';
    const [count] =
      await app.sql`select count(*)::int as total from print_jobs j
      where j.organization_id=${req.user.organizationId} and j.outlet_id=${req.user.outletId}
      and j.status='failed' and ${historicalPrintIssue(app.sql)}=${history}`;
    const jobs =
      await app.sql`select j.id,j.order_id,j.target,j.kind,j.last_error,j.delivery_state,j.created_at,
      j.payload->>'reviewedAt' as reviewed_at,o.order_type,o.table_number,o.customer_name,
      ${historicalPrintIssue(app.sql)} as historical
      from print_jobs j left join orders o on o.id=j.order_id
      where j.organization_id=${req.user.organizationId} and j.outlet_id=${req.user.outletId}
      and j.status='failed' and ${historicalPrintIssue(app.sql)}=${history}
      order by j.updated_at desc,j.id limit ${query.limit} offset ${(query.page - 1) * query.limit}`;
    const total = Number(count?.total ?? 0);
    return {
      jobs,
      total,
      page: query.page,
      limit: query.limit,
      hasMore: query.page * query.limit < total,
    };
  });

  app.post('/print-jobs/:id/review', async (req) => {
    permission(req, 'settings.manage');
    return mutate(app.sql, req, async (tx) => {
      const [job] =
        await tx`select id,payload from print_jobs where id=${routeId(req)}
        and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='failed' for update`;
      if (!job) fail(404, 'Catatan cetak tidak ditemukan atau sudah diproses.');
      if (job.payload?.reviewedAt) return { ok: true };
      await tx`update print_jobs set payload=payload || ${tx.json({ reviewedAt: new Date().toISOString() })},updated_at=now() where id=${job.id}`;
      await audit(tx, req, 'printer.reviewed', 'print_job', job.id);
      return { ok: true };
    });
  });

  app.post('/print-jobs/test', async (req) => {
    permission(req, 'settings.manage');
    const data = z.object({ target: z.enum(printTargets) }).parse(req.body);
    if (hasBasicSales(req.user.subscription?.package) && data.target !== 'customer')
      fail(403, 'Cetak tiket produksi tidak termasuk paket saat ini.');
    return mutate(app.sql, req, async (tx) => {
      if (data.target === 'bar' || data.target === 'kitchen')
        await requireStationPrintSchema(tx);
      const jobId = randomUUID();
      await tx`
        insert into print_jobs (
          id,organization_id,outlet_id,target,kind,payload,idempotency_key
        ) values (
          ${jobId},${req.user.organizationId},${req.user.outletId},
          ${data.target},'test',
          ${tx.json({
            message: 'Tes printer berhasil',
            createdAt: new Date().toISOString(),
          } as never)},
          ${`test:${jobId}`}
        )
      `;
      await audit(tx, req, 'printer.test_queued', 'device', jobId, data);
      return { id: jobId, status: 'queued' };
    });
  });

  app.post('/print-jobs/:id/retry', async (req) => {
    permission(req, 'settings.manage');
    const data = z
      .object({ confirmDuplicate: z.boolean().default(false) })
      .parse(req.body ?? {});
    return mutate(app.sql, req, async (tx) => {
      const [existing] =
        await tx`select delivery_state,target from print_jobs where id=${routeId(req)}
        and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='failed' for update`;
      if (!existing) fail(404, 'Tugas cetak gagal tidak ditemukan.');
      const organization =
        await outletSettingsRow(tx, req.user.organizationId, req.user.outletId);
      if (
        existing.target === 'staff' &&
        organization?.settings?.productionPrintMode === 'stations'
      )
        fail(
          409,
          'Tiket staf lama tidak dikirim lagi setelah bar/dapur dipisahkan. Buka Pesanan dan pilih Tiket bar atau Tiket dapur.',
        );
      requireReprintConfirmation(
        existing.delivery_state,
        data.confirmDuplicate,
      );
      const [job] = await tx`
        update print_jobs set
          status='queued',delivery_state='not_sent',payload=payload-'reviewedAt'-'historicalHold',attempts=0,available_at=now(),last_error='',
          claimed_by_device_id=null,claimed_at=null,updated_at=now()
        where id=${routeId(req)}
          and organization_id=${req.user.organizationId}
          and outlet_id=${req.user.outletId}
          and status='failed'
        returning id
      `;
      if (!job) fail(404, 'Tugas cetak gagal tidak ditemukan.');
      return { ok: true };
    });
  });
};
