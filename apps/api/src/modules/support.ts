import { posmivoSupportWhatsapp } from '@pos/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { fail, id } from '../core.js';

const statusSchema = z.enum(['new', 'in_progress', 'waiting', 'resolved', 'cancelled']);
const imageSchema = z.object({
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  base64: z.string().max(1_398_104).regex(/^[A-Za-z0-9+/]+={0,2}$/),
}).strict();

function decodeImage(image: z.infer<typeof imageSchema>) {
  const data = Buffer.from(image.base64, 'base64');
  const signature = data.subarray(0, 8).toString('hex');
  const valid = image.mimeType === 'image/png' ? signature === '89504e470d0a1a0a'
    : image.mimeType === 'image/jpeg' ? signature.startsWith('ffd8ff')
    : signature.startsWith('52494646') && data.subarray(8, 12).toString('ascii') === 'WEBP';
  if (!valid || data.length > 1_048_576 || data.toString('base64') !== image.base64)
    fail(400, 'Lampiran harus berupa gambar PNG, JPG, atau WebP maksimal 1 MB.');
  return { mimeType: image.mimeType, data };
}
const prioritySchema = z.enum(['normal', 'high', 'critical']);
const incidentSchema = z.string().trim().regex(/^[a-zA-Z0-9-]{1,40}$/).transform((value) => value.toUpperCase());
const bodySchema = z.string().trim().min(1).max(4000);
const createSchema = z.object({
  category: z.enum(['printer', 'payment', 'sync', 'access', 'other']),
  title: z.string().trim().min(1).max(120),
  description: bodySchema,
  referenceCode: z.string().trim().regex(/^[a-zA-Z0-9-]{1,80}$/).optional(),
  appVersion: z.string().regex(/^[a-zA-Z0-9.+-]{1,40}$/).optional(),
  image: imageSchema.optional(),
}).strict();
const messageSchema = z.object({ body: bodySchema }).strict();
const adminMessageSchema = messageSchema.extend({ internal: z.boolean().default(false) });
const ticketId = (request: FastifyRequest) => z.object({ ticketId: id }).parse(request.params).ticketId;
const requestId = (request: FastifyRequest) => id.parse(request.headers['idempotency-key']);

export function registerSupportRoutes(app: FastifyInstance, requireAdmin: (request: FastifyRequest) => Promise<void>) {
  // Scope every request, including writes, using the current authenticated membership.
  function scope(request: FastifyRequest) {
    const { organizationId, sub, role, subscription } = request.user;
    return app.sql`t.organization_id=${organizationId} and (
      ${role === 'owner'} or (${role !== 'manager'} and t.reporter_id=${sub}) or (
        ${role === 'manager'} and exists (
          select 1 from memberships m
          join roles r on r.id=m.role_id and r.organization_id=m.organization_id
          join outlets o on o.id=t.outlet_id and o.organization_id=m.organization_id
          where m.organization_id=t.organization_id and m.user_id=${sub}
            and m.active and o.active and r.key='manager'
            and (m.outlet_id=o.id or (m.outlet_id is null and ${subscription?.package !== 'custom'}))
        )))`;
  }

  async function list(request: FastifyRequest, admin: boolean) {
    const { offset, organizationId, status, incidentCode } = z.object({
      offset: z.coerce.number().int().nonnegative().default(0), organizationId: id.optional(), status: statusSchema.optional(),
      incidentCode: incidentSchema.optional(),
    }).parse(request.query);
    const filter = admin ? (organizationId ? app.sql`t.organization_id=${organizationId}` : app.sql`true`) : scope(request);
    const rows = await app.sql`select t.id,t.organization_id as "organizationId",t.title,t.category,t.status,
      t.updated_at as "updatedAt",o.name as "outletName",
      ${admin ? app.sql`t.priority,t.assignee,t.incident_code` : app.sql`null as priority,null as assignee,null as incident_code`},
      case when g.name='Halmit Signature' and not exists (select from owner_invitations i where i.organization_id=g.id)
        then 'Halmit' else g.name end as "businessName"
      from support_tickets t join outlets o on o.id=t.outlet_id join organizations g on g.id=t.organization_id
      where ${filter} ${status ? app.sql`and t.status=${status}` : app.sql``}
      ${admin && incidentCode ? app.sql`and t.incident_code=${incidentCode}` : app.sql``}
      order by t.updated_at desc,t.id limit 26 offset ${offset}`;
    const incidents = admin ? await app.sql`select t.incident_code as code,count(*)::int as reports
      from support_tickets t where ${filter} and t.incident_code like 'AUTO-%'
        and t.status in ('new','in_progress','waiting')
      group by t.incident_code order by max(t.updated_at) desc limit 5` : undefined;
    const telemetryIncidents = admin ? await app.sql`select s.category,count(*)::int as failures,
      max(s.detected_at) as "lastDetectedAt",
      case when g.name='Halmit Signature' and not exists (select from owner_invitations i where i.organization_id=g.id)
        then 'Halmit' else g.name end as "businessName",g.id as "organizationId"
      from support_failure_signals s join organizations g on g.id=s.organization_id
      where s.detected_at >= statement_timestamp()-interval '30 minutes'
        ${organizationId ? app.sql`and g.id=${organizationId}` : app.sql``}
      group by g.id,s.category having count(*) >= 3
      order by max(s.detected_at) desc,g.id,s.category limit 25` : undefined;
    return { tickets: rows.slice(0, 25), hasMore: rows.length > 25, incidents, telemetryIncidents,
      whatsappNumber: admin ? undefined : (app.config.SUPPORT_WHATSAPP_NUMBER ?? posmivoSupportWhatsapp.international) };
  }

  async function detail(request: FastifyRequest, admin: boolean) {
    const key = ticketId(request);
    const [ticket] = await app.sql`select t.id,t.title,t.description,t.category,t.status,
      t.reference_code as "referenceCode",t.app_version as "appVersion",t.created_at as "createdAt",o.name as "outletName",
      ${admin ? app.sql`t.priority,t.assignee,t.incident_code` : app.sql`null as priority,null as assignee,null as incident_code`},
      u.display_name as "reporterName",exists(select 1 from support_ticket_images i where i.ticket_id=t.id) as "hasImage"
      from support_tickets t join outlets o on o.id=t.outlet_id join users u on u.id=t.reporter_id
      where t.id=${key} and ${admin ? app.sql`true` : scope(request)}`;
    if (!ticket) fail(404, 'Tiket tidak ditemukan.');
    const messages = await app.sql`select m.id,m.body,m.internal,m.created_at as "createdAt",
      coalesce(u.display_name,'Admin Platform') as "authorName"
      from support_messages m left join users u on u.id=m.author_user_id
      where m.ticket_id=${key} and (${admin} or not m.internal) order by m.created_at,m.id`;
    return { ticket, messages };
  }

  async function readImage(request: FastifyRequest, admin: boolean) {
    const [image] = await app.sql`select i.mime_type as "mimeType",encode(i.data,'base64') as base64
      from support_ticket_images i join support_tickets t on t.id=i.ticket_id
      where t.id=${ticketId(request)} and ${admin ? app.sql`true` : scope(request)}`;
    if (!image) fail(404, 'Lampiran tidak ditemukan.');
    return { ...image, base64: image.base64.replaceAll('\n', '') };
  }

  async function reply(request: FastifyRequest, admin: boolean) {
    const key = ticketId(request);
    const messageId = requestId(request);
    const { body, internal } = admin ? adminMessageSchema.parse(request.body) : { ...messageSchema.parse(request.body), internal: false };
    const actor = admin ? null : request.user.sub;
    return app.sql.begin(async (tx) => {
      const [ticket] = await tx`select t.status from support_tickets t
        where t.id=${key} and ${admin ? app.sql`true` : scope(request)} for update`;
      if (!ticket) fail(404, 'Tiket tidak ditemukan.');
      if (!admin && ticket.status === 'cancelled') fail(409, 'Tiket dibatalkan. Buat laporan baru jika masih butuh bantuan.');
      const [message] = await tx`insert into support_messages (id,ticket_id,author_user_id,body,internal)
        values (${messageId},${key},${actor},${body},${internal}) on conflict do nothing returning id`;
      if (!message) {
        const [same] = await tx`select id from support_messages where id=${messageId} and ticket_id=${key}
          and author_user_id is not distinct from ${actor}::uuid and body=${body} and internal=${internal}`;
        if (!same) fail(409, 'Permintaan sudah dipakai untuk balasan lain.');
        return { id: messageId };
      }
      const status = !admin && ['waiting', 'resolved'].includes(ticket.status) ? 'in_progress' : ticket.status;
      await tx`update support_tickets set status=${status},updated_at=now() where id=${key}`;
      if (admin) await tx`insert into support_admin_events (ticket_id,actor,action,metadata)
        values (${key},${request.platformAdmin!.email},'platform.support_message_sent',${tx.json({ internal })})`;
      return { id: messageId };
    });
  }

  const client = { preHandler: app.authenticate };
  const admin = { preHandler: requireAdmin };
  app.get('/support/tickets', client, (request) => list(request, false));
  app.get('/support/tickets/:ticketId', client, (request) => detail(request, false));
  app.get('/support/tickets/:ticketId/image', client, (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    return readImage(request, false);
  });
  app.post('/support/tickets/:ticketId/messages', client, (request) => reply(request, false));
  app.post('/support/tickets', { ...client, config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (request, response) => {
    const { organizationId, outletId, sub } = request.user;
    const { category, title, description, referenceCode = null, appVersion = null, image } = createSchema.parse(request.body);
    const attachment = image && decodeImage(image);
    const key = requestId(request);
    const created = await app.sql.begin(async (tx) => {
      const [ticket] = await tx`insert into support_tickets (id,organization_id,outlet_id,reporter_id,category,title,description,reference_code,app_version)
      values (${key},${organizationId},${outletId},${sub},${category},${title},${description},${referenceCode},${appVersion})
      on conflict do nothing returning id`;
      if (ticket) {
        if (attachment) await tx`insert into support_ticket_images (ticket_id,mime_type,data)
          values (${key},${attachment.mimeType},${attachment.data})`;
        if (category === 'sync' || (category === 'payment' && referenceCode)) {
          await tx`select pg_advisory_xact_lock(hashtextextended(${`${organizationId}:${category}`}, 0))`;
          const candidates = await tx`select id,incident_code,reporter_id from support_tickets
            where organization_id=${organizationId} and category=${category}
              and status in ('new','in_progress','waiting') and created_at >= now()-interval '30 minutes'
              and (category='sync' or reference_code is not null)
            order by created_at,id`;
          if (new Set(candidates.map((item) => item.reporter_id)).size >= 3) {
            const code = candidates.find((item) => item.incident_code?.startsWith('AUTO-'))?.incident_code ?? `AUTO-${key.replaceAll('-', '').toUpperCase()}`;
            const grouped = await tx`update support_tickets set incident_code=${code},
                priority=case when priority='normal' then 'high' else priority end,updated_at=now()
              where id in ${tx(candidates.map((item) => item.id))} and incident_code is null
                and status in ('new','in_progress','waiting') returning id`;
            if (grouped.length) await tx`insert into support_admin_events (ticket_id,actor,action,metadata)
              values (${key},'Posmivo','platform.support_incident_detected',${tx.json({ incidentCode: code, grouped: grouped.length })})`;
          }
        }
        return true;
      }
      const [same] = await tx`select t.id from support_tickets t left join support_ticket_images i on i.ticket_id=t.id
        where t.id=${key} and organization_id=${organizationId}
        and outlet_id=${outletId} and reporter_id=${sub} and title=${title} and category=${category}
        and description=${description} and reference_code is not distinct from ${referenceCode}::text and app_version is not distinct from ${appVersion}::text
        and i.mime_type is not distinct from ${attachment?.mimeType ?? null}::text
        and i.data is not distinct from ${attachment?.data ?? null}::bytea`;
      if (!same) fail(409, 'Permintaan sudah dipakai untuk tiket lain.');
      return false;
    });
    return response.code(created ? 201 : 200).send({ id: key });
  });
  app.get('/platform/support/tickets', admin, (request) => list(request, true));
  app.get('/platform/support/tickets/:ticketId', admin, (request) => detail(request, true));
  app.get('/platform/support/tickets/:ticketId/image', admin, (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    return readImage(request, true);
  });
  app.post('/platform/support/tickets/:ticketId/messages', admin, (request) => reply(request, true));
  app.patch('/platform/support/tickets/:ticketId', admin, async (request) => {
    const key = ticketId(request);
    const { status, priority, assignee, incidentCode } = z.object({
      status: statusSchema, priority: prioritySchema.optional(),
      assignee: z.string().trim().min(1).max(100).nullable().optional(),
      incidentCode: incidentSchema.nullable().optional(),
    }).strict().parse(request.body);
    return app.sql.begin(async (tx) => {
      const [ticket] = await tx`select status,priority,assignee,incident_code from support_tickets where id=${key} for update`;
      if (!ticket) fail(404, 'Tiket tidak ditemukan.');
      const next = { status, priority: priority ?? ticket.priority,
        assignee: assignee === undefined ? ticket.assignee : assignee,
        incident_code: incidentCode === undefined ? ticket.incident_code : incidentCode };
      if (Object.keys(next).some((field) => next[field as keyof typeof next] !== ticket[field])) {
        await tx`update support_tickets set status=${next.status},priority=${next.priority},assignee=${next.assignee},incident_code=${next.incident_code},updated_at=now() where id=${key}`;
        await tx`insert into support_admin_events (ticket_id,actor,action,metadata)
          values (${key},${request.platformAdmin!.email},'platform.support_ticket_updated',
            ${tx.json({ before: ticket, after: next })})`;
      }
      return { status };
    });
  });
}
