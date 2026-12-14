import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import { isHttpsImageUrl, isImageDataUrl, monthlyOutletPrices, posmivoSupportWhatsapp, salesAccessEnded } from '@pos/contracts';
import { fail, id } from '../core.js';
import { enforceProAccountLimit } from './admin.js';
import { authenticatorCode } from './platform-auth.js';
import { FREE_PILOT_LIMIT, freeSlotUsage, promoteFreeWaitlist } from './platform.js';

const confirmedAction = z.object({
  confirmed: z.literal(true),
  reason: z.string().trim().min(8).max(200),
  code: authenticatorCode,
});

const suspensionAction = z.discriminatedUnion('action', [
  confirmedAction.extend({ action: z.literal('suspend'), type: z.enum(['standard', 'security']) }).strict(),
  confirmedAction.extend({ action: z.literal('unsuspend') }).strict(),
  confirmedAction.extend({ action: z.literal('close_by_owner') }).strict(),
]);

const issuePatch = z.object({
  status: z.enum(['open', 'in_progress', 'resolved']),
  note: z.string().trim().max(400).optional(),
}).strict();

const correctionBody = confirmedAction.extend({
  package: z.enum(['starter', 'bisnis', 'pro', 'custom']),
  outletLimit: z.number().int().min(1).max(9999),
  amount: z.number().int().positive().max(2_147_483_647),
  activeUntil: z.string().datetime(),
  reduceConfirmed: z.boolean().optional(),
}).strict();

const createUpgradeInvoiceBody = z.object({
  outletLimit: z.number().int().min(1).max(3),
}).strict();

const submitReferenceBody = z.object({
  transferReference: z.string().trim().min(3).max(120),
  transferNote: z.string().trim().max(300).optional(),
}).strict();

const submitProofBody = z.object({
  proofImageUrl: z.string().trim().min(1).max(2_000_000),
  transferNote: z.string().trim().max(300).optional(),
}).strict();

const billingQrisBody = z.object({
  qrisImageUrl: z.string().trim().max(2_000_000),
  qrisLabel: z.string().trim().min(1).max(120).default('QRIS Posmivo Pro'),
}).strict();

const isValidProofImage = (value: string) =>
  isImageDataUrl(value, 2_000_000) || isHttpsImageUrl(value);

const isValidBillingQris = (value: string) =>
  value === '' ||
  isImageDataUrl(value, 2_000_000) ||
  isHttpsImageUrl(value) ||
  /^\/images\/billing\/[a-z0-9._-]+\.(png|jpe?g|webp)$/i.test(value);

async function readBillingQris(app: FastifyInstance) {
  const [row] = await app.sql`select qris_image_url as "qrisImageUrl", qris_label as "qrisLabel",
    updated_by as "updatedBy", updated_at as "updatedAt"
    from platform_billing_settings where id='default'`;
  const envFallback = app.config.PRO_QRIS_IMAGE_URL ?? '';
  return {
    qrisImageUrl: row ? String(row.qrisImageUrl ?? '') : envFallback,
    qrisLabel: row?.qrisLabel ? String(row.qrisLabel) : 'QRIS Posmivo Pro',
    updatedBy: row?.updatedBy ? String(row.updatedBy) : null,
    updatedAt: row?.updatedAt ? new Date(row.updatedAt).toISOString() : null,
  };
}

const reviewUpgradeBody = z.discriminatedUnion('action', [
  z.object({ action: z.literal('approve'), reviewNote: z.string().trim().max(300).optional() }).strict(),
  z.object({ action: z.literal('reject'), reviewNote: z.string().trim().min(4).max(300) }).strict(),
]);

export type PlatformIssueItem = {
  organizationId: string;
  businessName: string;
  issueKey: string;
  category: 'setup_stuck' | 'sync_failure' | 'payment_failure' | 'device_issue' | 'billing_due' | 'upgrade_pending' | 'support_ticket';
  title: string;
  source: string;
  impact: string;
  count: number;
  lastOccurredAt: string;
  status: 'open' | 'in_progress' | 'resolved';
  reopened: boolean;
  note: string | null;
  updatedBy: string | null;
  updatedAt: string | null;
};

const analyticsDates = z.object({ from: z.iso.date(), until: z.iso.date() }).strict();

function analyticsPeriod({ from, until }: z.infer<typeof analyticsDates>) {
  const days = (Date.parse(until) - Date.parse(from)) / 86_400_000;
  if (days <= 0 || days > 366) fail(400, 'Pilih periode 1 sampai 366 hari. Tanggal akhir tidak termasuk.');
  return { from, until };
}

export function registerPlatformOperations(
  app: FastifyInstance,
  requireAdmin: (request: FastifyRequest) => Promise<void>,
  verifyAction: (request: FastifyRequest, code: string) => Promise<void>,
) {
  app.post('/platform/promotions/preview', { preHandler: requireAdmin }, async (request) => {
    const { organizationId, outletLimit, benefit } = z.object({
      organizationId: id.optional(),
      outletLimit: createUpgradeInvoiceBody.shape.outletLimit,
      benefit: z.discriminatedUnion('type', [
        z.object({ type: z.literal('percent'), value: z.number().int().min(1).max(100) }).strict(),
        z.object({ type: z.literal('amount'), value: z.number().int().positive().max(2_147_483_647) }).strict(),
        z.object({ type: z.literal('days'), value: z.number().int().min(1).max(366) }).strict(),
      ]),
    }).strict().parse(request.body);
    let usage: 'new' | 'renewal' | null = null;
    if (organizationId) {
      const [target] = await app.sql`select p.package,
        p.active_until > statement_timestamp() as "paidActive",
        (select count(*)::int from outlets o where o.organization_id=g.id and o.active) as "activeOutlets"
        from organizations g join owner_invitations i on i.organization_id=g.id
        left join lateral (select package, active_until from subscription_payments where organization_id=g.id order by sequence desc limit 1) p on true
        where g.id=${organizationId} and g.closed_at is null`;
      if (!target) fail(404, 'Organisasi langganan tidak ditemukan.');
      if (target.package === 'custom') fail(409, 'Simulasi ini hanya untuk paket Pro.');
      if (target.paidActive && ['starter', 'bisnis'].includes(target.package)) fail(409, 'Paket historis masih aktif.');
      if (target.activeOutlets > outletLimit) fail(409, 'Jumlah outlet aktif melebihi kuota Pro yang dipilih.');
      usage = target.package === 'pro' ? 'renewal' : 'new';
    }
    const subtotal = monthlyOutletPrices.pro * outletLimit;
    const discount = benefit.type === 'percent' ? subtotal * benefit.value / 100
      : benefit.type === 'amount' ? Math.min(subtotal, benefit.value) : 0;
    return { subtotal, discount, payable: subtotal - discount, extensionDays: benefit.type === 'days' ? benefit.value : 0, usage, simulation: true };
  });

  app.post('/platform/clients/:organizationId/subscription-contracts', { preHandler: requireAdmin }, async (request, reply) => {
    const { organizationId } = z.object({ organizationId: id }).parse(request.params);
    const terms = confirmedAction.omit({ confirmed: true }).extend({
      reference: z.string().trim().min(1).max(120),
      startsOn: z.iso.date(), endsOn: z.iso.date(),
      billingIntervalMonths: z.union([z.literal(1), z.literal(12)]),
      recurringAmount: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
      oneTimeAmount: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).default(0),
    }).strict().parse(request.body);
    if (terms.endsOn <= terms.startsOn) fail(400, 'Tanggal akhir harus setelah tanggal mulai.');
    await verifyAction(request, terms.code);
    return app.sql.begin(async tx => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))`;
      const [target] = await tx`select 1 from organizations g join owner_invitations i on i.organization_id=g.id where g.id=${organizationId} and g.closed_at is null`;
      if (!target) fail(404, 'Organisasi langganan tidak ditemukan.');
      const [overlap] = await tx`select 1 from subscription_contract_terms where organization_id=${organizationId}
        and (reference=${terms.reference} or daterange(starts_on, ends_on, '[)') && daterange(${terms.startsOn}::date, ${terms.endsOn}::date, '[)'))`;
      if (overlap) fail(409, 'Referensi sudah dipakai atau periode bertumpang tindih.');
      const [contract] = await tx`insert into subscription_contract_terms
        (organization_id, reference, starts_on, ends_on, billing_interval_months, recurring_amount, one_time_amount)
        values (${organizationId}, ${terms.reference}, ${terms.startsOn}, ${terms.endsOn}, ${terms.billingIntervalMonths}, ${terms.recurringAmount}, ${terms.oneTimeAmount}) returning id`;
      await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
        values (${organizationId}, 'platform.subscription_contract_recorded', 'subscription_contract', ${contract!.id},
          ${tx.json({ actor: request.platformAdmin!.email, reason: terms.reason, reference: terms.reference, startsOn: terms.startsOn, endsOn: terms.endsOn,
            billingIntervalMonths: terms.billingIntervalMonths, recurringAmount: terms.recurringAmount, oneTimeAmount: terms.oneTimeAmount })})`;
      reply.code(201);
      return contract;
    });
  });

  app.get('/platform/analytics/revenue', { preHandler: requireAdmin }, async (request, reply) => {
    const query = analyticsDates.extend({ includeSources: z.enum(['true']).optional() }).parse(request.query);
    const { from, until } = analyticsPeriod(query);
    reply.header('Cache-Control', 'no-store');
    const [receipts] = await app.sql`with recursive originals as (
      select p.sequence, p.organization_id, p.amount
      from subscription_payments p join owner_invitations i on i.organization_id=p.organization_id
      where p.correction_of_sequence is null
        and p.paid_at >= (${from}::date::timestamp at time zone 'Asia/Jakarta')
        and p.paid_at < (${until}::date::timestamp at time zone 'Asia/Jakarta')
        and (${app.config.NODE_ENV === 'test'} or coalesce(lower(i.email), '') !~ '@[^@]+[.](test|invalid|example|localhost)$')
    ), history as (
      select sequence as original, sequence, organization_id, amount from originals
      union all
      select h.original, p.sequence, p.organization_id, p.amount
      from history h join subscription_payments p
        on p.organization_id=h.organization_id and p.correction_of_sequence=h.sequence and p.sequence>h.sequence
    ), latest as (
      select distinct on (original) original, sequence, amount from history order by original, sequence desc
    ), contract_snapshot as (
      select count(t.id)::int as "contractCount",
        count(*) filter (where t.id is null)::int as "missingContracts",
        coalesce(sum(t.recurring_amount::numeric * (12 / t.billing_interval_months)), 0) as annual
      from organizations g join owner_invitations i on i.organization_id=g.id
      left join lateral (select active_until from subscription_payments where organization_id=g.id order by sequence desc limit 1) p on true
      left join subscription_contract_terms t on t.organization_id=g.id
        and daterange(t.starts_on, t.ends_on, '[)') @> (statement_timestamp() at time zone 'Asia/Jakarta')::date
      where g.closed_at is null and (t.id is not null or p.active_until > statement_timestamp())
        and (${app.config.NODE_ENV === 'test'} or coalesce(lower(i.email), '') !~ '@[^@]+[.](test|invalid|example|localhost)$')
    ), recurring as (
      select "contractCount", "missingContracts", (statement_timestamp() at time zone 'Asia/Jakarta')::date as "asOf",
        case when "missingContracts"=0 then round(annual / 12, 2)::text end as mrr,
        case when "missingContracts"=0 then round(annual, 2)::text end as arr
      from contract_snapshot
    ), sources as (
      select o.organization_id as "organizationId", o.sequence::text as "paymentSequence", o.amount::text as "originalAmount",
        l.sequence::text as "effectiveSequence", l.amount::text as "correctedAmount"
      from originals o join latest l on l.original=o.sequence
      where ${Boolean(query.includeSources)} order by o.sequence desc limit 25
    )
    select count(*)::int as count,
      coalesce(sum(o.amount), 0)::text as "originalAmount",
      coalesce(sum(l.amount), 0)::text as "correctedAmount",
      count(*) filter (where l.sequence<>o.sequence)::int as "correctedCount",
      statement_timestamp() as "observedAt",
      (select to_jsonb(r) from recurring r) as recurring,
      (select coalesce(jsonb_agg(s order by s."paymentSequence"::bigint desc), '[]') from sources s) as sources
    from originals o join latest l on l.original=o.sequence`;
    const { observedAt, recurring, sources, ...amounts } = receipts!;
    return { from, until, timezone: 'Asia/Jakarta', currency: 'IDR', observedAt, recurring, receipts: amounts,
      ...(query.includeSources ? { sources, sourceLimit: 25 } : {}) };
  });

  app.get('/platform/analytics/activation', { preHandler: requireAdmin }, async (request, reply) => {
    const { from, until } = analyticsPeriod(analyticsDates.parse(request.query));
    reply.header('Cache-Control', 'no-store');
    const now = new Date();
    const [counts] = await app.sql`with cohort as (
      select i.organization_id, i.setup_step
      from owner_invitations i join organizations g on g.id=i.organization_id
      where i.self_registered and i.email is not null
        and g.created_at >= (${from}::date::timestamp at time zone 'Asia/Jakarta')
        and g.created_at < (${until}::date::timestamp at time zone 'Asia/Jakarta')
        and (${app.config.NODE_ENV === 'test'} or lower(i.email) !~ '@[^@]+[.](test|invalid|example|localhost)$')
    ) select count(*)::int as registered,
      count(*) filter (where setup_step >= 1)::int as outlet,
      count(*) filter (where setup_step >= 2)::int as product,
      count(*) filter (where exists (select 1 from orders o where o.organization_id=c.organization_id and o.status in ('paid', 'refunded')))::int as "firstSale",
      count(*) filter (where exists (select 1 from subscription_payments p where p.organization_id=c.organization_id and p.package='pro' and p.correction_of_sequence is null))::int as "upgradedPro",
      count(*) filter (where (select count(*) from subscription_payments p where p.organization_id=c.organization_id and p.package='pro' and p.correction_of_sequence is null) >= 2)::int as "renewedPro"
    from cohort c`;
    return { ...counts, from, until, timezone: 'Asia/Jakarta', observedAt: now.toISOString(), cohort: 'self_registered_email' };
  });

  app.get('/platform/monitoring', { preHandler: requireAdmin }, async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const started = performance.now();
    const database = await app.sql`select 1`.then(
      () => ({ status: 'available', latencyMs: Math.round(performance.now() - started) }),
      () => ({ status: 'unavailable', latencyMs: null }),
    );
    return {
      observedAt: new Date().toISOString(),
      database,
      process: { uptimeSeconds: Math.floor(process.uptime()), residentMemoryBytes: process.memoryUsage.rss() },
      backup: { status: 'not_connected' },
      restore: { status: 'not_connected' },
    };
  });

  // Ticket 24: Unified grouped issue queue with status persistence & auto-reopen
  app.get('/platform/issues', { preHandler: requireAdmin }, async () => {
    const [setupRows, signalRows, ticketRows, upgradeRows, billingRows, deviceRows, states] = await Promise.all([
      app.sql`select g.id as "organizationId", g.name as "businessName", i.setup_step as "setupStep", i.accepted_at as "acceptedAt", g.created_at as "createdAt"
        from owner_invitations i join organizations g on g.id=i.organization_id
        where i.self_registered and i.setup_step < 2 and g.closed_at is null
          and coalesce(i.accepted_at, g.created_at) <= clock_timestamp() - interval '30 minutes'`,
      app.sql`select s.organization_id as "organizationId", g.name as "businessName", s.category,
          count(*)::int as count, max(s.detected_at) as "lastAt"
        from support_failure_signals s join organizations g on g.id=s.organization_id
        where s.detected_at >= clock_timestamp() - interval '24 hours' and g.closed_at is null
        group by s.organization_id, g.name, s.category`,
      app.sql`select t.organization_id as "organizationId", g.name as "businessName",
          count(*)::int as count, max(t.updated_at) as "lastAt"
        from support_tickets t join organizations g on g.id=t.organization_id
        where t.status in ('new', 'in_progress', 'waiting') and g.closed_at is null
        group by t.organization_id, g.name`,
      app.sql`select u.organization_id as "organizationId", g.name as "businessName",
          count(*)::int as count, max(coalesce(u.submitted_at, u.created_at)) as "lastAt"
        from upgrade_invoices u join organizations g on g.id=u.organization_id
        where u.status='submitted' and g.closed_at is null
        group by u.organization_id, g.name`,
      app.sql`select g.id as "organizationId", g.name as "businessName", p.active_until as "activeUntil"
        from owner_invitations i join organizations g on g.id=i.organization_id
        join lateral (select active_until from subscription_payments where organization_id=g.id order by sequence desc limit 1) p on true
        where g.closed_at is null and p.active_until <= clock_timestamp() + interval '7 days'`,
      app.sql`select d.organization_id as "organizationId", g.name as "businessName",
          count(*)::int as count, max(coalesce(d.last_seen_at, d.created_at)) as "lastAt"
        from devices d join organizations g on g.id=d.organization_id
        where d.revoked_at is null and g.closed_at is null
          and d.last_seen_at is not null and d.last_seen_at <= clock_timestamp() - interval '24 hours'
          and exists (select 1 from print_jobs pj where pj.organization_id=d.organization_id and pj.claimed_by_device_id=d.id and pj.status in ('failed','processing'))
        group by d.organization_id, g.name`,
      app.sql`select organization_id as "organizationId", issue_key as "issueKey", status, note,
          updated_by as "updatedBy", resolved_at as "resolvedAt", updated_at as "updatedAt"
        from platform_issues`,
    ]);

    const stateMap = new Map<string, (typeof states)[number]>();
    for (const s of states) stateMap.set(`${s.organizationId}:${s.issueKey}`, s);

    const items: PlatformIssueItem[] = [];
    const pushIssue = (raw: Omit<PlatformIssueItem, 'status' | 'reopened' | 'note' | 'updatedBy' | 'updatedAt'>) => {
      const saved = stateMap.get(`${raw.organizationId}:${raw.issueKey}`);
      const occurredMs = Date.parse(raw.lastOccurredAt);
      const resolvedMs = saved?.resolvedAt ? Date.parse(String(saved.resolvedAt)) : 0;
      const reopened = Boolean(saved?.status === 'resolved' && occurredMs > resolvedMs);
      const status: PlatformIssueItem['status'] = reopened ? 'open' : (saved?.status as PlatformIssueItem['status'] ?? 'open');
      items.push({
        ...raw,
        status,
        reopened,
        note: saved?.note ?? null,
        updatedBy: saved?.updatedBy ?? null,
        updatedAt: saved?.updatedAt ? new Date(saved.updatedAt).toISOString() : null,
      });
    };

    for (const r of setupRows) {
      pushIssue({
        organizationId: r.organizationId,
        businessName: r.businessName,
        issueKey: 'setup_stuck',
        category: 'setup_stuck',
        title: `Setup outlet belum selesai (tahap ${r.setupStep}/2)`,
        source: 'Setup mandiri',
        impact: 'Kasir belum bisa transaksi pertama',
        count: 1,
        lastOccurredAt: new Date(r.acceptedAt ?? r.createdAt).toISOString(),
      });
    }
    for (const r of signalRows) {
      const isSync = r.category === 'sync';
      pushIssue({
        organizationId: r.organizationId,
        businessName: r.businessName,
        issueKey: `signal:${r.category}`,
        category: isSync ? 'sync_failure' : 'payment_failure',
        title: isSync ? `Kegagalan sinkronisasi (${r.count}x)` : `Kegagalan ${r.category} (${r.count}x)`,
        source: 'Sinyal aplikasi',
        impact: isSync ? 'Antrean offline perlu diperiksa' : 'Operasional outlet terganggu',
        count: r.count,
        lastOccurredAt: new Date(r.lastAt).toISOString(),
      });
    }
    for (const r of deviceRows) {
      pushIssue({
        organizationId: r.organizationId,
        businessName: r.businessName,
        issueKey: 'device_issue',
        category: 'device_issue',
        title: `${r.count} perangkat dengan antrean cetak tertahan`,
        source: 'Perangkat & cetak',
        impact: 'Struk atau tiket dapur/bar belum tuntas',
        count: r.count,
        lastOccurredAt: new Date(r.lastAt).toISOString(),
      });
    }
    for (const r of billingRows) {
      const restricted = salesAccessEnded(new Date(r.activeUntil).toISOString(), Date.now());
      pushIssue({
        organizationId: r.organizationId,
        businessName: r.businessName,
        issueKey: 'billing_due',
        category: 'billing_due',
        title: restricted ? 'Masa tenggang berakhir (penjualan baru dibatasi)' : 'Langganan segera jatuh tempo / masa tenggang',
        source: 'Langganan',
        impact: restricted ? 'Transaksi baru ditolak server' : 'Perlu perpanjangan sebelum masa tenggang habis',
        count: 1,
        lastOccurredAt: new Date(r.activeUntil).toISOString(),
      });
    }
    for (const r of upgradeRows) {
      pushIssue({
        organizationId: r.organizationId,
        businessName: r.businessName,
        issueKey: 'upgrade_pending',
        category: 'upgrade_pending',
        title: `${r.count} transfer upgrade Pro menunggu verifikasi`,
        source: 'Upgrade manual',
        impact: 'Pemilik menunggu aktivasi Pro setelah transfer',
        count: r.count,
        lastOccurredAt: new Date(r.lastAt).toISOString(),
      });
    }
    for (const r of ticketRows) {
      pushIssue({
        organizationId: r.organizationId,
        businessName: r.businessName,
        issueKey: 'support_ticket',
        category: 'support_ticket',
        title: `${r.count} tiket bantuan terbuka`,
        source: 'Tiket bantuan',
        impact: 'Klien menunggu respons tim Posmivo',
        count: r.count,
        lastOccurredAt: new Date(r.lastAt).toISOString(),
      });
    }

    const order = { open: 0, in_progress: 1, resolved: 2 };
    items.sort((a, b) => order[a.status] - order[b.status] || b.lastOccurredAt.localeCompare(a.lastOccurredAt));
    return { issues: items };
  });

  app.patch('/platform/issues/:organizationId/:issueKey', { preHandler: requireAdmin }, async (request) => {
    const params = z.object({ organizationId: id, issueKey: z.string().trim().min(1).max(80) }).parse(request.params);
    const body = issuePatch.parse(request.body);
    return app.sql.begin(async (tx) => {
      const [org] = await tx`select id from organizations where id=${params.organizationId}`;
      if (!org) fail(404, 'Organisasi tidak ditemukan.');
      const resolvedAt = body.status === 'resolved' ? new Date() : null;
      const [row] = await tx`insert into platform_issues (organization_id, issue_key, status, note, updated_by, resolved_at, updated_at)
        values (${params.organizationId}, ${params.issueKey}, ${body.status}, ${body.note ?? null}, ${request.platformAdmin!.email}, ${resolvedAt}, clock_timestamp())
        on conflict (organization_id, issue_key) do update set
          status=excluded.status, note=coalesce(excluded.note, platform_issues.note),
          updated_by=excluded.updated_by, resolved_at=excluded.resolved_at, updated_at=clock_timestamp()
        returning organization_id as "organizationId", issue_key as "issueKey", status, note, updated_by as "updatedBy", resolved_at as "resolvedAt", updated_at as "updatedAt"`;
      await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
        values (${params.organizationId}, 'platform.issue_updated', 'organization', ${params.organizationId},
          ${tx.json({ actor: request.platformAdmin!.email, issueKey: params.issueKey, status: body.status, note: body.note ?? null })})`;
      return row;
    });
  });

  // Ticket 24: Organization suspension (standard 24h / security immediate), unsuspend, owner-requested close
  app.post('/platform/clients/:organizationId/suspension', { preHandler: requireAdmin }, async (request) => {
    const { organizationId } = z.object({ organizationId: id }).parse(request.params);
    const input = suspensionAction.parse(request.body);
    await verifyAction(request, input.code);
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`select pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))`;
      const [org] = await tx`select id, suspension_type, suspended_at, closed_at from organizations where id=${organizationId} for update`;
      if (!org) fail(404, 'Klien tidak ditemukan.');

      if (input.action === 'suspend') {
        if (org.closed_at) fail(409, 'Organisasi sudah ditutup.');
        const immediate = input.type === 'security';
        const [updated] = await tx`update organizations
          set suspension_type=${input.type}, suspension_reason=${input.reason},
            suspension_notice_at=clock_timestamp(),
            suspended_at=${immediate ? tx`clock_timestamp()` : tx`clock_timestamp() + interval '24 hours'`}
          where id=${organizationId}
          returning suspension_type as "type", suspension_reason as "reason", suspension_notice_at as "noticeAt", suspended_at as "effectiveAt"`;
        let revokedSessions = 0;
        if (immediate) {
          const revoked = await tx`update sessions set revoked_at=now() where organization_id=${organizationId} and revoked_at is null returning id`;
          revokedSessions = revoked.length;
        }
        await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
          values (${organizationId}, 'platform.organization_suspended', 'organization', ${organizationId},
            ${tx.json({ actor: request.platformAdmin!.email, reason: input.reason, type: input.type, effectiveAt: updated!.effectiveAt, revokedSessions })})`;
        return { ...updated, revokedSessions, offlineNote: 'Tablet offline belum menerima status penangguhan sampai kembali terhubung; transaksi offline sah tetap dapat disinkronkan.' };
      }

      if (input.action === 'unsuspend') {
        await tx`update organizations set suspension_type=null, suspension_reason=null, suspension_notice_at=null, suspended_at=null where id=${organizationId}`;
        await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
          values (${organizationId}, 'platform.organization_unsuspended', 'organization', ${organizationId},
            ${tx.json({ actor: request.platformAdmin!.email, reason: input.reason })})`;
        return { ok: true };
      }

      // close_by_owner: releases Free slot without deleting historical data
      if (org.closed_at) return { ok: true, promoted: [] };
      await tx`update organizations set closed_at=clock_timestamp(), suspension_type=null, suspension_reason=${input.reason}, suspended_at=clock_timestamp() where id=${organizationId}`;
      const promoted = await promoteFreeWaitlist(tx);
      await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
        values (${organizationId}, 'platform.organization_closed', 'organization', ${organizationId},
          ${tx.json({ actor: request.platformAdmin!.email, reason: input.reason, promotedWaitlist: promoted.length })})`;
      return { ok: true, promoted };
    });
  });

  // Ticket 26: Linked audited payment correction (append-only, never overwrites history)
  app.post('/platform/clients/:organizationId/payments/:sequence/correct', { preHandler: requireAdmin }, async (request) => {
    const params = z.object({ organizationId: id, sequence: z.coerce.number().int().positive() }).parse(request.params);
    const input = correctionBody.parse(request.body);
    const requestId = id.parse(request.headers['idempotency-key']);
    await verifyAction(request, input.code);
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`select pg_advisory_xact_lock(hashtextextended(${params.organizationId}, 0))`;
      const [existing] = await tx`select sequence::int as sequence, package, outlet_limit as "outletLimit", amount::int as amount,
        paid_at as "paidAt", active_until as "activeUntil", correction_of_sequence::int as "correctionOfSequence", correction_note as "correctionNote"
        from subscription_payments where organization_id=${params.organizationId} and request_id=${requestId}`;
      if (existing) return existing;

      const [original] = await tx`select sequence::int as sequence, active_until from subscription_payments
        where organization_id=${params.organizationId} and sequence=${params.sequence}`;
      if (!original) fail(404, 'Catatan pembayaran asli tidak ditemukan.');
      const nextUntil = new Date(input.activeUntil);
      if (nextUntil.getTime() < new Date(original.active_until).getTime() && !input.reduceConfirmed)
        fail(409, 'Koreksi mengurangi masa aktif yang sudah dibayar. Konfirmasi peninjauan pengurangan akses terlebih dahulu.');

      if (input.package === 'pro' && input.outletLimit > 3) fail(400, 'Paket Pro maksimal 3 outlet.');
      if (input.package === 'starter' && input.outletLimit !== 1) fail(400, 'Paket Starter hanya 1 outlet.');

      const [corrected] = await tx`insert into subscription_payments
        (organization_id, request_id, package, outlet_limit, amount, paid_at, active_until, correction_of_sequence, correction_note)
        values (${params.organizationId}, ${requestId}, ${input.package}, ${input.outletLimit}, ${input.amount}, clock_timestamp(), ${nextUntil}, ${params.sequence}, ${input.reason})
        returning sequence::int as sequence, package, outlet_limit as "outletLimit", amount::int as amount,
          paid_at as "paidAt", active_until as "activeUntil", correction_of_sequence::int as "correctionOfSequence", correction_note as "correctionNote"`;
      await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
        values (${params.organizationId}, 'platform.payment_corrected', 'organization', ${params.organizationId},
          ${tx.json({ actor: request.platformAdmin!.email, reason: input.reason, correctionOfSequence: params.sequence, newSequence: corrected!.sequence, package: input.package, outletLimit: input.outletLimit, amount: input.amount, activeUntil: nextUntil.toISOString() })})`;
      return corrected;
    });
  });

  // Ticket 25: Waitlist management (FIFO 40-slot pilot cap + 24h claim resend without duplicate reservation)
  app.get('/platform/waitlist', { preHandler: requireAdmin }, async () => {
    const [used, rows] = await app.sql.begin(async (tx) => {
      const count = await freeSlotUsage(tx as unknown as Sql);
      const list = await tx`select email, queued_at as "queuedAt", invited_at as "invitedAt",
        claim_expires_at as "claimExpiresAt", claimed_at as "claimedAt", notify_failed_at as "notifyFailedAt"
        from free_waitlist order by queued_at asc, email asc limit 200`;
      return [count, list] as const;
    });
    return { limit: FREE_PILOT_LIMIT, used, available: Math.max(0, FREE_PILOT_LIMIT - used), waitlist: rows };
  });

  app.post('/platform/waitlist/promote', { preHandler: requireAdmin }, async (request) => {
    return app.sql.begin(async (tx) => {
      const promoted = await promoteFreeWaitlist(tx as unknown as Sql);
      if (promoted.length) {
        await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
          select id, 'platform.waitlist_promoted', 'platform', 'free_waitlist',
            ${tx.json({ actor: request.platformAdmin!.email, count: promoted.length, emails: promoted.map((p) => p.email) })}
          from organizations order by created_at asc limit 1`;
      }
      return { promoted };
    });
  });

  app.post('/platform/waitlist/resend', { preHandler: requireAdmin }, async (request) => {
    const { email } = z.object({ email: z.string().trim().toLowerCase().email() }).parse(request.body);
    return app.sql.begin(async (tx) => {
      await freeSlotUsage(tx as unknown as Sql);
      const [row] = await tx`select email, claim_token as "claimToken", claim_expires_at as "claimExpiresAt"
        from free_waitlist where email=${email} and claimed_at is null and claim_expires_at > clock_timestamp() for update`;
      if (!row) fail(404, 'Reservasi klaim aktif tidak ditemukan untuk email ini.');
      // Resends existing reservation without duplicating slot or changing claim_token
      await tx`update free_waitlist set notify_failed_at=null where email=${email}`;
      return { email: row.email, claimToken: row.claimToken, claimExpiresAt: row.claimExpiresAt, resent: true };
    });
  });

  // Ticket 26: Super Admin billing QRIS configuration & Owner manual Pro upgrade endpoints
  app.get('/platform/billing-settings', { preHandler: requireAdmin }, async () => readBillingQris(app));

  app.put('/platform/billing-settings', { preHandler: requireAdmin }, async (request) => {
    const body = billingQrisBody.parse(request.body);
    if (!isValidBillingQris(body.qrisImageUrl)) {
      fail(400, 'Unggah gambar QRIS berformat PNG, JPG, atau WebP.');
    }
    return app.sql.begin(async (tx) => {
      const [saved] = await tx`insert into platform_billing_settings (id, qris_image_url, qris_label, updated_by, updated_at)
        values ('default', ${body.qrisImageUrl}, ${body.qrisLabel}, ${request.platformAdmin!.email}, clock_timestamp())
        on conflict (id) do update set
          qris_image_url=excluded.qris_image_url,
          qris_label=excluded.qris_label,
          updated_by=excluded.updated_by,
          updated_at=clock_timestamp()
        returning qris_image_url as "qrisImageUrl", qris_label as "qrisLabel", updated_by as "updatedBy", updated_at as "updatedAt"`;
      await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
        select id, 'platform.billing_qris_updated', 'platform', 'billing_settings',
          ${tx.json({ actor: request.platformAdmin!.email, hasImage: Boolean(body.qrisImageUrl), qrisLabel: body.qrisLabel })}
        from organizations order by created_at asc limit 1`;
      return {
        qrisImageUrl: String(saved?.qrisImageUrl ?? ''),
        qrisLabel: String(saved?.qrisLabel ?? 'QRIS Posmivo Pro'),
        updatedBy: saved?.updatedBy ? String(saved.updatedBy) : null,
        updatedAt: saved?.updatedAt ? new Date(saved.updatedAt).toISOString() : null,
      };
    });
  });

  app.get('/billing/upgrade', { preHandler: app.authenticate }, async (request) => {
    if (request.user.role !== 'owner') fail(403, 'Hanya Pemilik yang dapat mengelola paket dan upgrade.');
    const orgId = request.user.organizationId;
    await app.sql`update upgrade_invoices set status='expired'
      where organization_id=${orgId} and status='pending' and expires_at <= clock_timestamp()`;
    const [invoices, [org], qris] = await Promise.all([
      app.sql`select id, request_id as "requestId", package, outlet_limit as "outletLimit", amount::int as amount,
          status, transfer_reference as "transferReference", proof_image_url as "proofImageUrl", transfer_note as "transferNote",
          submitted_at as "submittedAt", expires_at as "expiresAt", reviewed_at as "reviewedAt",
          review_note as "reviewNote", payment_sequence::int as "paymentSequence", created_at as "createdAt"
        from upgrade_invoices where organization_id=${orgId} order by created_at desc limit 20`,
      app.sql`select suspension_type as "suspensionType", suspension_reason as "suspensionReason",
          suspended_at as "suspendedAt", closed_at as "closedAt"
        from organizations where id=${orgId}`,
      readBillingQris(app),
    ]);
    return {
      subscription: request.user.subscription,
      proMonthlyPricePerOutlet: monthlyOutletPrices.pro,
      maxProOutlets: 3,
      customWhatsapp: app.config.SUPPORT_WHATSAPP_NUMBER ?? posmivoSupportWhatsapp.international,
      proQrisImageUrl: qris.qrisImageUrl,
      proQrisLabel: qris.qrisLabel,
      invoices,
      organizationStatus: org ?? null,
    };
  });

  app.post('/billing/upgrade/invoices', { preHandler: app.authenticate }, async (request) => {
    if (request.user.role !== 'owner') fail(403, 'Hanya Pemilik yang dapat membuat tagihan upgrade.');
    const orgId = request.user.organizationId;
    const data = createUpgradeInvoiceBody.parse(request.body);
    const requestId = id.parse(request.headers['idempotency-key']);
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`select pg_advisory_xact_lock(hashtextextended(${orgId}, 0))`;
      const [invite] = await tx`select free_plan from owner_invitations where organization_id=${orgId}`;
      if (!invite) fail(409, 'Organisasi Beli putus tidak memerlukan upgrade bulanan.');
      await tx`update upgrade_invoices set status='expired'
        where organization_id=${orgId} and status='pending' and expires_at <= clock_timestamp()`;
      const [same] = await tx`select id, request_id as "requestId", package, outlet_limit as "outletLimit", amount::int as amount,
          status, expires_at as "expiresAt", created_at as "createdAt"
        from upgrade_invoices where organization_id=${orgId} and request_id=${requestId}`;
      if (same) {
        if (same.outletLimit !== data.outletLimit) fail(409, 'Kunci tagihan sudah dipakai untuk jumlah outlet berbeda.');
        return same;
      }
      const [active] = await tx`select id from upgrade_invoices where organization_id=${orgId} and status in ('pending', 'submitted') limit 1`;
      if (active) fail(409, 'Sudah ada satu tagihan upgrade yang aktif. Selesaikan atau batalkan tagihan tersebut terlebih dahulu.');

      const [outlets] = await tx`select count(*)::int as count from outlets where organization_id=${orgId} and active`;
      if (outlets!.count > data.outletLimit) fail(409, 'Jumlah outlet aktif saat ini melebihi kuota Pro yang dipilih.');
      const [current] = await tx`select package, active_until > now() as is_paid from subscription_payments where organization_id=${orgId} order by sequence desc limit 1`;
      if (current?.package === 'custom') fail(409, 'Paket Custom dikelola melalui konsultasi tim Posmivo.');
      if (current?.is_paid && ['starter', 'bisnis'].includes(current.package))
        fail(409, 'Tunggu periode paket aktif saat ini berakhir sebelum berpindah ke Pro.');

      const amount = monthlyOutletPrices.pro * data.outletLimit;
      const [created] = await tx`insert into upgrade_invoices
        (organization_id, request_id, package, outlet_limit, amount, status, expires_at, created_by)
        values (${orgId}, ${requestId}, 'pro', ${data.outletLimit}, ${amount}, 'pending', clock_timestamp() + interval '24 hours', ${request.user.sub})
        returning id, request_id as "requestId", package, outlet_limit as "outletLimit", amount::int as amount,
          status, expires_at as "expiresAt", created_at as "createdAt"`;
      await tx`insert into audit_logs (organization_id, outlet_id, actor_user_id, action, entity_type, entity_id, metadata)
        values (${orgId}, ${request.user.outletId}, ${request.user.sub}, 'billing.upgrade_invoice_created', 'upgrade_invoice', ${created!.id},
          ${tx.json({ outletLimit: data.outletLimit, amount })})`;
      return created;
    });
  });

  app.post('/billing/upgrade/invoices/:invoiceId/cancel', { preHandler: app.authenticate }, async (request) => {
    if (request.user.role !== 'owner') fail(403, 'Hanya Pemilik yang dapat membatalkan tagihan upgrade.');
    const { invoiceId } = z.object({ invoiceId: id }).parse(request.params);
    return app.sql.begin(async (tx) => {
      const [row] = await tx`select id, status from upgrade_invoices where id=${invoiceId} and organization_id=${request.user.organizationId} for update`;
      if (!row) fail(404, 'Tagihan upgrade tidak ditemukan.');
      if (row.status !== 'pending') fail(409, 'Hanya tagihan sebelum kirim referensi yang dapat dibatalkan.');
      await tx`update upgrade_invoices set status='cancelled' where id=${invoiceId}`;
      await tx`insert into audit_logs (organization_id, outlet_id, actor_user_id, action, entity_type, entity_id)
        values (${request.user.organizationId}, ${request.user.outletId}, ${request.user.sub}, 'billing.upgrade_invoice_cancelled', 'upgrade_invoice', ${invoiceId})`;
      return { ok: true };
    });
  });

  app.post('/billing/upgrade/invoices/:invoiceId/reference', { preHandler: app.authenticate }, async (request) => {
    if (request.user.role !== 'owner') fail(403, 'Hanya Pemilik yang dapat mengirim referensi transfer.');
    const { invoiceId } = z.object({ invoiceId: id }).parse(request.params);
    const body = submitReferenceBody.parse(request.body);
    return app.sql.begin(async (tx) => {
      const [row] = await tx`select id, status, expires_at from upgrade_invoices where id=${invoiceId} and organization_id=${request.user.organizationId} for update`;
      if (!row) fail(404, 'Tagihan upgrade tidak ditemukan.');
      if (!['pending', 'expired'].includes(row.status)) fail(409, 'Referensi transfer tidak dapat dikirim untuk status tagihan ini.');
      const late = new Date(row.expires_at).getTime() <= Date.now();
      const note = late
        ? `[Transfer terlambat setelah 24 jam] ${body.transferNote ?? ''}`.trim()
        : (body.transferNote ?? null);
      const [updated] = await tx`update upgrade_invoices
        set status='submitted', transfer_reference=${body.transferReference}, transfer_note=${note}, submitted_at=clock_timestamp()
        where id=${invoiceId}
        returning id, status, transfer_reference as "transferReference", transfer_note as "transferNote", submitted_at as "submittedAt"`;
      await tx`insert into audit_logs (organization_id, outlet_id, actor_user_id, action, entity_type, entity_id, metadata)
        values (${request.user.organizationId}, ${request.user.outletId}, ${request.user.sub}, 'billing.upgrade_reference_submitted', 'upgrade_invoice', ${invoiceId},
          ${tx.json({ transferReference: body.transferReference, late })})`;
      return { ...updated, late };
    });
  });

  app.post('/billing/upgrade/invoices/:invoiceId/proof', { preHandler: app.authenticate }, async (request) => {
    if (request.user.role !== 'owner') fail(403, 'Hanya Pemilik yang dapat mengirim bukti bayar.');
    const { invoiceId } = z.object({ invoiceId: id }).parse(request.params);
    const body = submitProofBody.parse(request.body);
    if (!isValidProofImage(body.proofImageUrl)) {
      fail(400, 'Unggah screenshot bukti bayar berformat PNG, JPG, atau WebP.');
    }
    return app.sql.begin(async (tx) => {
      const [row] = await tx`select id, status, expires_at from upgrade_invoices where id=${invoiceId} and organization_id=${request.user.organizationId} for update`;
      if (!row) fail(404, 'Tagihan upgrade tidak ditemukan.');
      if (!['pending', 'expired'].includes(row.status)) fail(409, 'Bukti bayar tidak dapat dikirim untuk status tagihan ini.');
      const late = new Date(row.expires_at).getTime() <= Date.now();
      const note = late
        ? `[Transfer terlambat setelah 24 jam] ${body.transferNote ?? ''}`.trim()
        : (body.transferNote ?? null);
      const [updated] = await tx`update upgrade_invoices
        set status='submitted', proof_image_url=${body.proofImageUrl}, transfer_note=${note}, submitted_at=clock_timestamp()
        where id=${invoiceId}
        returning id, status, proof_image_url as "proofImageUrl", transfer_note as "transferNote", submitted_at as "submittedAt"`;
      await tx`insert into audit_logs (organization_id, outlet_id, actor_user_id, action, entity_type, entity_id, metadata)
        values (${request.user.organizationId}, ${request.user.outletId}, ${request.user.sub}, 'billing.upgrade_proof_submitted', 'upgrade_invoice', ${invoiceId},
          ${tx.json({ late, hasNote: Boolean(body.transferNote) })})`;
      return { ...updated, late };
    });
  });

  // Ticket 26: Super Admin upgrade invoice verification queue & idempotent approval
  app.get('/platform/upgrade-invoices', { preHandler: requireAdmin }, async (request) => {
    const { status, organizationId, page, pageSize } = z.object({
      status: z.enum(['pending', 'submitted', 'approved', 'rejected', 'expired', 'cancelled']).optional(),
      organizationId: id.optional(), page: z.coerce.number().int().min(1).max(2147483647).default(1),
      pageSize: z.coerce.number().int().min(0).max(100).default(100),
    }).strict().parse(request.query);
    return app.sql.begin('isolation level repeatable read read only', async transaction => {
      const sql = transaction as unknown as Sql;
      const invoiceStatus = sql`(case when u.status='pending' and u.expires_at <= transaction_timestamp() then 'expired' else u.status end)`;
      const filter = sql`where (${status ?? null}::text is null or ${invoiceStatus}=${status ?? null}) and (${organizationId ?? null}::uuid is null or u.organization_id=${organizationId ?? null})`;
      const [summary] = await sql`select count(*)::int as total, transaction_timestamp() as "syncedAt" from upgrade_invoices u ${filter}`;
      const invoices = pageSize === 0 ? [] : await sql`select u.id, u.organization_id as "organizationId", g.name as "businessName",
        u.request_id as "requestId", u.package, u.outlet_limit as "outletLimit", u.amount::int as amount,
        ${invoiceStatus} as status, u.transfer_reference as "transferReference", u.proof_image_url as "proofImageUrl", u.transfer_note as "transferNote",
        u.submitted_at as "submittedAt", u.expires_at as "expiresAt",
        (u.submitted_at is not null and u.submitted_at > u.expires_at) as "lateTransfer",
        u.reviewed_by as "reviewedBy", u.reviewed_at as "reviewedAt", u.review_note as "reviewNote",
        u.payment_sequence::int as "paymentSequence", u.created_at as "createdAt",
        owner_user.display_name as "ownerName", owner_user.phone as "ownerPhone", owner_user.email as "ownerEmail"
      from upgrade_invoices u join organizations g on g.id=u.organization_id
      left join lateral (
        select usr.display_name, usr.phone, usr.email
        from memberships m
        join roles r on r.id=m.role_id and r.organization_id=m.organization_id
        join users usr on usr.id=m.user_id
        where m.organization_id=u.organization_id and m.active and usr.active and r.key='owner'
        order by m.created_at asc limit 1
      ) owner_user on true
      ${filter}
      order by case ${invoiceStatus} when 'submitted' then 0 when 'pending' then 1 else 2 end, u.created_at desc, u.id desc
      limit ${pageSize} offset ${(page - 1) * pageSize}`;
      return { invoices, total: Number(summary!.total), page, pageSize, syncedAt: summary!.syncedAt };
    });
  });

  app.post('/platform/upgrade-invoices/:invoiceId/review', { preHandler: requireAdmin }, async (request) => {
    const { invoiceId } = z.object({ invoiceId: id }).parse(request.params);
    const input = reviewUpgradeBody.parse(request.body);
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      const [target] = await tx`select organization_id from upgrade_invoices where id=${invoiceId}`;
      if (!target) fail(404, 'Tagihan upgrade tidak ditemukan.');
      await tx`select pg_advisory_xact_lock(hashtextextended(${target.organization_id}, 0))`;
      const [inv] = await tx`select * from upgrade_invoices where id=${invoiceId} and organization_id=${target.organization_id} for update`;
      if (!inv) fail(404, 'Tagihan upgrade tidak ditemukan.');
      const [orgInfo] = await tx`select g.name as "businessName",
        (select usr.display_name from memberships m join roles r on r.id=m.role_id and r.organization_id=m.organization_id join users usr on usr.id=m.user_id
         where m.organization_id=g.id and m.active and usr.active and r.key='owner' order by m.created_at asc limit 1) as "ownerName",
        (select usr.phone from memberships m join roles r on r.id=m.role_id and r.organization_id=m.organization_id join users usr on usr.id=m.user_id
         where m.organization_id=g.id and m.active and usr.active and r.key='owner' order by m.created_at asc limit 1) as "ownerPhone"
        from organizations g where g.id=${inv.organization_id}`;
      const ownerMeta = {
        businessName: String(orgInfo?.businessName ?? ''),
        outletLimit: Number(inv.outlet_limit),
        amount: Number(inv.amount),
        ownerName: orgInfo?.ownerName ? String(orgInfo.ownerName) : null,
        ownerPhone: orgInfo?.ownerPhone ? String(orgInfo.ownerPhone) : null,
      };

      if (input.action === 'reject') {
        if (!['pending', 'submitted'].includes(inv.status)) fail(409, 'Tagihan sudah ditinjau sebelumnya.');
        await tx`update upgrade_invoices set status='rejected', reviewed_by=${request.platformAdmin!.email}, reviewed_at=clock_timestamp(), review_note=${input.reviewNote} where id=${invoiceId}`;
        await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
          values (${inv.organization_id}, 'platform.upgrade_rejected', 'upgrade_invoice', ${invoiceId},
            ${tx.json({ actor: request.platformAdmin!.email, reviewNote: input.reviewNote })})`;
        return { id: invoiceId, status: 'rejected', reviewNote: input.reviewNote, ...ownerMeta };
      }

      // Idempotent approve: if already approved, return existing payment without duplicating
      if (inv.status === 'approved' && inv.payment_sequence) {
        const [paid] = await tx`select sequence::int as sequence, package, outlet_limit as "outletLimit", amount::int as amount, paid_at as "paidAt", active_until as "activeUntil"
          from subscription_payments where sequence=${inv.payment_sequence}`;
        return { id: invoiceId, status: 'approved', payment: paid, reviewNote: inv.review_note ?? null, ...ownerMeta };
      }
      if (inv.status !== 'submitted') fail(409, 'Hanya tagihan dengan bukti bayar yang dapat disetujui.');

      await enforceProAccountLimit(tx, inv.organization_id, null);
      const [current] = await tx`select active_until from subscription_payments where organization_id=${inv.organization_id} order by sequence desc limit 1`;
      const [existingPayment] = await tx`select sequence::int as sequence, package, outlet_limit as "outletLimit", amount::int as amount, paid_at as "paidAt", active_until as "activeUntil"
        from subscription_payments where organization_id=${inv.organization_id} and request_id=${inv.request_id}`;
      const paid = existingPayment ?? (await tx`insert into subscription_payments (organization_id, request_id, package, outlet_limit, amount, paid_at, active_until)
        select ${inv.organization_id}::uuid, ${inv.request_id}::uuid, 'pro', ${inv.outlet_limit}::integer, ${inv.amount}::bigint, paid_at,
          ((greatest(paid_at, ${current?.active_until ?? null}::timestamptz) at time zone 'Asia/Jakarta') + interval '1 month') at time zone 'Asia/Jakarta'
        from (select clock_timestamp() as paid_at) payment
        returning sequence::int as sequence, package, outlet_limit as "outletLimit", amount::int as amount, paid_at as "paidAt", active_until as "activeUntil"`)[0]!;

      await tx`update upgrade_invoices set status='approved', reviewed_by=${request.platformAdmin!.email}, reviewed_at=clock_timestamp(),
        review_note=${input.reviewNote ?? null}, payment_sequence=${paid.sequence} where id=${invoiceId}`;
      const promoted = await promoteFreeWaitlist(tx);
      await tx`insert into audit_logs (organization_id, action, entity_type, entity_id, metadata)
        values (${inv.organization_id}, 'platform.upgrade_approved', 'upgrade_invoice', ${invoiceId},
          ${tx.json({ actor: request.platformAdmin!.email, paymentSequence: paid.sequence, transferReference: inv.transfer_reference, hasProofImage: Boolean(inv.proof_image_url), reviewNote: input.reviewNote ?? null, promotedWaitlist: promoted.length })})`;
      return { id: invoiceId, status: 'approved', payment: paid, promoted, reviewNote: input.reviewNote ?? null, ...ownerMeta };
    });
  });
}
