import { randomUUID } from 'node:crypto';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import { audit, fail, id, mutate, permission, routeId } from '../core.js';

export type AutomaticPrintSettings = {
  customerAutoPrint: boolean;
  staffAutoPrint: boolean;
  staffTicketTitle: string;
};

export type PrintJobSpec = {
  target: 'customer' | 'staff';
  kind: 'receipt' | 'ticket';
  idempotencyKey: string;
  payload: Record<string, unknown>;
};

export function buildAutomaticPrintJobs(options: {
  orderId: string;
  orderNumber: string;
  settings: AutomaticPrintSettings;
  customer?: boolean;
  staffItemIds?: string[];
}): PrintJobSpec[] {
  const jobs: PrintJobSpec[] = [];
  const itemIds = [...new Set(options.staffItemIds ?? [])].sort();
  if (options.customer && options.settings.customerAutoPrint)
    jobs.push({
      target: 'customer',
      kind: 'receipt',
      idempotencyKey: `customer:${options.orderId}:paid`,
      payload: {
        orderId: options.orderId,
        orderNumber: options.orderNumber,
      },
    });
  if (itemIds.length && options.settings.staffAutoPrint)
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
  const jobs = buildAutomaticPrintJobs(options);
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
    staff: printerState,
  }),
});

export const printingRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);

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
    return { ok: true, serverTime: new Date().toISOString() };
  });

  app.post('/print-jobs/claim', async (req) => {
    permission(req, 'sales.create');
    const data = z
      .object({
        deviceId: id,
        targets: z
          .array(z.enum(['customer', 'staff']))
          .min(1)
          .max(2),
      })
      .parse(req.body);
    const acceptsCustomer = data.targets.includes('customer');
    const acceptsStaff = data.targets.includes('staff');
    const [device] = await app.sql`
      select d.id from devices d join print_agents a on a.device_id=d.id
      where d.id=${data.deviceId}
        and d.organization_id=${req.user.organizationId}
        and d.outlet_id=${req.user.outletId}
        and d.platform='android'
        and d.revoked_at is null
        and a.last_seen_at > now() - interval '2 minutes'
    `;
    if (!device) fail(403, 'Layanan cetak tablet belum aktif.');
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      const [job] = await tx`
        with candidate as (
          select id from print_jobs
          where organization_id=${req.user.organizationId}
            and outlet_id=${req.user.outletId}
            and available_at <= now()
            and (
              (target='customer' and ${acceptsCustomer})
              or (target='staff' and ${acceptsStaff})
            )
            and (
              status='queued'
              or (status='processing' and claimed_at < now() - interval '2 minutes')
            )
            and attempts < max_attempts
          order by created_at,id
          limit 1
          for update skip locked
        )
        update print_jobs j set
          status='processing',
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
          status='printed',completed_at=now(),last_error='',updated_at=now()
        where id=${routeId(req)}
          and organization_id=${req.user.organizationId}
          and outlet_id=${req.user.outletId}
          and claimed_by_device_id=${data.deviceId}
          and status='processing'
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
      .object({ deviceId: id, error: z.string().trim().min(1).max(500) })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [job] = await tx`
        update print_jobs set
          status=case when attempts >= max_attempts then 'failed' else 'queued' end,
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
        queue: { pending: 0, failed: 0, printed_today: 0 },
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
        count(*) filter (where status in ('queued','processing'))::int as pending,
        count(*) filter (where status='failed')::int as failed,
        count(*) filter (where status='printed' and completed_at > now()-interval '24 hours')::int as printed_today
      from print_jobs
      where organization_id=${req.user.organizationId}
        and outlet_id=${req.user.outletId}
    `;
    const failedJobs = await app.sql`
      select id,target,kind,last_error,attempts,created_at
      from print_jobs
      where organization_id=${req.user.organizationId}
        and outlet_id=${req.user.outletId}
        and status='failed'
      order by updated_at desc
      limit 10
    `;
    return {
      agents,
      queue: counts ?? { pending: 0, failed: 0, printed_today: 0 },
      failedJobs,
    };
  });

  app.post('/print-jobs/test', async (req) => {
    permission(req, 'settings.manage');
    const data = z
      .object({ target: z.enum(['customer', 'staff']) })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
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
    return mutate(app.sql, req, async (tx) => {
      const [job] = await tx`
        update print_jobs set
          status='queued',attempts=0,available_at=now(),last_error='',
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
