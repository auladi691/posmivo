import { useEffect, useRef, useState } from 'react';
import { posmivoSupportWhatsapp } from '@pos/contracts';
import { ChevronRight } from 'lucide-react';
import { Banner, Button, buttonClassName, Dialog, FileUpload, FormField, StatusBadge, SurfaceCard, Textarea, TextInput } from '@/components/design-system';
import { api } from './lib';
import { Form } from './store-workspace';
import { useFeedback } from './feedback';
import { SelectControl } from './select-control';
import { updateSupportOutbox } from './support-outbox-storage';

const categories = { printer: 'Printer & struk', payment: 'Pembayaran', sync: 'Sinkronisasi', access: 'Akun & akses', other: 'Lainnya' };
const statuses = { new: 'Terkirim', in_progress: 'Diproses', waiting: 'Menunggu balasan', resolved: 'Selesai', cancelled: 'Dibatalkan' };
const statusTones = { new: 'info', in_progress: 'info', waiting: 'warning', resolved: 'success', cancelled: 'neutral' } as const;
const priorities = { normal: 'Normal', high: 'Tinggi', critical: 'Kritis' };
const time = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
type Ticket = {
  id: string; organizationId: string; businessName: string; outletName: string;
  title: string; category: keyof typeof categories; status: keyof typeof statuses; updatedAt: string;
  priority: keyof typeof priorities | null; assignee: string | null; incident_code: string | null;
};
type Detail = {
  ticket: Ticket & { description: string; referenceCode: string | null; appVersion: string | null; reporterName: string; createdAt: string; hasImage: boolean };
  messages: { id: string; body: string; internal: boolean; authorName: string; createdAt: string }[];
};
type TicketImage = { mimeType: string; base64: string };
type TelemetryIncident = { organizationId: string; businessName: string; category: 'payment' | 'sync'; failures: number; lastDetectedAt: string };
type Report = { category: string; title: string; description: string; referenceCode?: string; appVersion?: string; image?: TicketImage };
type PendingReport = { id: string; payload: Report };
const imageTypes = ['image/png', 'image/jpeg', 'image/webp'];

function imageUrl(image: TicketImage) {
  return `data:${image.mimeType};base64,${image.base64}`;
}

async function encodeImage(file: File): Promise<TicketImage> {
  if (!imageTypes.includes(file.type) || !file.size || file.size > 1_048_576)
    throw new Error('Pilih gambar PNG, JPG, atau WebP maksimal 1 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 8192)
    binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
  return { mimeType: file.type, base64: btoa(binary) };
}

export function useSupportOutbox(scope: string | undefined, online: boolean) {
  const key = scope ? `posmivo-support-outbox:${scope}` : '';
  const [reports, setReports] = useState<{ key: string; pending: PendingReport[] }>({ key: '', pending: [] });
  const [sent, setSent] = useState('');
  const [issue, setIssue] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    setSent('');
    setIssue('');
    if (!key) return;
    let current = true;
    async function restore() {
      try {
        const legacy: PendingReport[] = JSON.parse(sessionStorage.getItem(key) ?? '[]');
        const pending = await updateSupportOutbox<PendingReport>(key, legacy.length ? (stored) => [
          ...stored, ...legacy.filter((report) => !stored.some((item) => item.id === report.id)),
        ] : undefined);
        if (legacy.length) sessionStorage.removeItem(key);
        if (current) setReports({ key, pending });
      } catch {
        if (current) setIssue('Draf laporan di perangkat ini tidak bisa dibuka.');
      }
    }
    void restore();
    return () => { current = false; };
  }, [key]);

  useEffect(() => {
    const [report] = reports.pending;
    if (!online || !key || reports.key !== key || !report) return;
    let current = true;
    const flush = async () => {
      try {
        await api('/support/tickets', 'POST', report.payload, report.id);
        const remaining = await updateSupportOutbox<PendingReport>(key, (stored) => stored.filter((item) => item.id !== report.id));
        if (!current) return;
        setReports({ key, pending: remaining });
        setSent(report.id);
        setIssue('');
      } catch (error) {
        if (current) setIssue((error as Error).message);
      }
    };
    void flush();
    return () => { current = false; };
  }, [key, online, reports, retry]);

  return {
    sent,
    issue,
    pendingCount: reports.key === key ? reports.pending.length : 0,
    retry: () => setRetry((value) => value + 1),
    async queue(report: PendingReport) {
      if (!key) throw new Error('Masuk kembali sebelum menyimpan laporan.');
      if (reports.key !== key) throw new Error('Antrean laporan belum siap. Coba lagi.');
      let full = false;
      try {
        const next = await updateSupportOutbox<PendingReport>(key, (pending) => {
          if (pending.some((item) => item.id === report.id)) return pending;
          full = pending.length >= 10;
          return full ? pending : [...pending, report];
        });
        if (!full) setReports({ key, pending: next });
      } catch {
        throw new Error('Laporan belum tersimpan. Hapus lampiran atau sambungkan internet, lalu coba lagi.');
      }
      if (full) throw new Error('Maksimal 10 laporan menunggu dikirim. Sambungkan internet dahulu.');
    },
  };
}

export function SupportTickets({ admin = false, organizationId, online = true, outbox }: { admin?: boolean; organizationId?: string; online?: boolean; outbox?: ReturnType<typeof useSupportOutbox> }) {
  const path = `${admin ? '/platform' : ''}/support/tickets`;
  const [selected, setSelected] = useState<string>();
  const [creating, setCreating] = useState(false);
  const [offset, setOffset] = useState(0);
  const [status, setStatus] = useState('');
  const [incident, setIncident] = useState('');
  const [revision, refresh] = useState(0);
  const [result, setResult] = useState<{ key: string; tickets: Ticket[]; hasMore: boolean; whatsappNumber?: string; incidents?: { code: string; reports: number }[]; telemetryIncidents?: TelemetryIncident[] }>();
  const [detail, setDetail] = useState<{ key: string; value: Detail }>();
  const [error, setError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [created, setCreated] = useState('');
  const { toast, notify } = useFeedback();
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState('');
  const [attachment, setAttachment] = useState<{ url: string; image?: TicketImage; error?: string }>();
  const createRequest = useRef<{ body: string; id: string }>(null);
  const replyRequest = useRef<{ body: string; id: string }>(null);
  const query = new URLSearchParams({ offset: String(offset), ...(organizationId && { organizationId }), ...(status && { status }), ...(incident && { incidentCode: incident }) });
  const listUrl = `${path}?${query}`;
  const detailUrl = selected && `${path}/${selected}`;

  useEffect(() => {
    if (!online) return;
    let current = true;
    setError('');
    async function load(background = false) {
      try {
        const value = await api(listUrl);
        if (!current) return;
        if (background) {
          setResult((previous) => previous?.key === listUrl ? { ...previous, telemetryIncidents: value.telemetryIncidents } : previous);
          return;
        }
        setResult({ ...value, key: listUrl });
      } catch (cause) {
        if (current && !background) setError((cause as Error).message);
      }
    }
    void load();
    const timer = admin ? window.setInterval(() => { if (!document.hidden) void load(true); }, 60_000) : undefined;
    return () => { current = false; window.clearInterval(timer); };
  }, [admin, listUrl, online, revision, outbox?.sent]);

  useEffect(() => {
    if (!detailUrl || !online) return;
    let current = true;
    setDetailError('');
    void api(detailUrl).then((value) => {
      if (current) setDetail({ key: detailUrl, value });
    }, (cause: Error) => { if (current) setDetailError(cause.message); });
    return () => { current = false; };
  }, [detailUrl, online, revision]);

  const page = result?.key === listUrl ? result : undefined;
  const current = detail?.key === detailUrl ? detail?.value : undefined;
  const reload = () => refresh((value) => value + 1);
  const whatsappNumber = result?.whatsappNumber;
  const whatsappUrl = `https://wa.me/${whatsappNumber && /^[1-9]\d{7,14}$/.test(whatsappNumber) ? whatsappNumber : posmivoSupportWhatsapp.international}`;
  const attachmentUrl = detailUrl ? `${detailUrl}/image` : undefined;
  return (
    <SurfaceCard className="@container min-w-0 [&>div]:grid [&>div]:gap-4" footer={(
      <div className="flex flex-wrap gap-2">
        <Button variant="tertiary" disabled={!online} onClick={() => { reload(); outbox?.retry(); }}>Muat ulang tiket</Button>
        {offset > 0 && <Button variant="secondary" onClick={() => setOffset(offset - 25)}>Sebelumnya</Button>}
        {page?.hasMore && <Button variant="secondary" onClick={() => setOffset(offset + 25)}>Berikutnya</Button>}
      </div>
    )}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-4">
        <div className="grid gap-1">
          <h2 className="v8-type-section-title">{admin ? 'Antrean bantuan' : 'Laporan bantuan'}</h2>
          {!admin && <p className="text-sm text-[var(--color-text-secondary)]">Laporkan kendala, pantau status, dan baca balasan tim Posmivo.</p>}
        </div>
        {!admin && <div className="grid w-full gap-2 @min-[340px]:flex @min-[340px]:w-auto @min-[340px]:flex-wrap">
          <Button onClick={() => { setFile(undefined); setFileError(''); setCreating(true); }}>Laporkan masalah</Button>
          <a className={buttonClassName()} href={whatsappUrl} target="_blank" rel="noopener noreferrer">Chat via WhatsApp</a>
        </div>}
      </header>
      {admin && <p role="status" className="sr-only">{page?.telemetryIncidents?.length ? `${page.telemetryIncidents.length} insiden aktif dari pemantauan server.` : ''}</p>}
      {!!page?.telemetryIncidents?.length && <section aria-label="Insiden dari pemantauan server" className="grid gap-2">
        <h3 className="v8-type-card-title">Insiden dari pemantauan server</h3>
        <ul className="grid gap-2">
          {page.telemetryIncidents.map(({ organizationId, businessName, category, failures, lastDetectedAt }) => <li key={`${organizationId}:${category}`} className="break-words">
            <strong>{businessName}: {categories[category]}</strong>
            <p>{failures} operasi gagal dalam 30 menit. Terakhir {time.format(new Date(lastDetectedAt))} WIB.</p>
          </li>)}
        </ul>
      </section>}
      {!!page?.incidents?.length && <section aria-label="Insiden terdeteksi" className="grid gap-2">
        <h3 className="v8-type-card-title">Insiden terdeteksi</h3>
        <p>Beberapa pelapor mengalami kendala serupa. Periksa laporan terkait.</p>
        <div className="flex flex-wrap gap-2">
          {page.incidents.map(({ code, reports }) => <Button key={code} variant="secondary" className="whitespace-normal break-all" onClick={() => {
            setStatus(''); setOffset(0); setIncident(code);
          }}>{code} · {reports} laporan aktif</Button>)}
        </div>
      </section>}
      <label className="field w-full max-w-64"><span>Status laporan</span><SelectControl aria-label="Status laporan" value={status} onChange={(event) => {
        setOffset(0);
        setStatus(event.target.value);
      }}><option value="">Semua status</option>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</SelectControl></label>
      {incident && <p>Insiden {incident} <Button variant="secondary" onClick={() => { setIncident(''); setOffset(0); }}>Hapus filter insiden</Button></p>}
      {!online && <Banner tone="offline" title="Tidak ada koneksi" message="Laporan disimpan di perangkat ini dan dikirim setelah tersambung saat akun yang sama membuka outlet ini." />}
      {!!outbox?.pendingCount && <Banner tone="warning" title="Belum terkirim" message={`${outbox.pendingCount} laporan menunggu koneksi.`} />}
      {outbox?.issue && <Banner tone="error" message={outbox.issue} />}
      {(created || outbox?.sent) && <Banner tone="success" title="Laporan terkirim" message={<span className="wrap-anywhere">Nomor tiket: {outbox?.sent || created}</span>} />}
      {error ? <Banner tone="error" title="Laporan belum bisa dimuat" message={error} /> : page ? (
        page.tickets.length ? (
          <ul className="divide-y divide-[var(--color-border-subtle)] rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]">
            {page.tickets.map((ticket) => (
              <li key={ticket.id} className="min-w-0">
                <Button variant="tertiary" fullWidth className="justify-between rounded-[var(--radius-sm)] px-3 py-3 text-start [&>span]:min-w-0 [&>span]:whitespace-normal" trailingIcon={<ChevronRight size={16} aria-hidden="true" />} onClick={() => {
                  replyRequest.current = null;
                  setDetail(undefined);
                  setDetailError('');
                  setAttachment(undefined);
                  setSelected(ticket.id);
                }}>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="min-w-0 wrap-anywhere">{ticket.title}</span>
                    <StatusBadge tone={statusTones[ticket.status]}>{statuses[ticket.status]}</StatusBadge>
                  </span>
                  <span className="mt-1 block wrap-anywhere text-xs font-normal text-[var(--color-text-secondary)]">
                    {admin && `${ticket.businessName} · `}{ticket.outletName} · {categories[ticket.category]} · {time.format(new Date(ticket.updatedAt))} WIB
                    {ticket.priority && ` · Prioritas ${priorities[ticket.priority]}`}{ticket.assignee && ` · ${ticket.assignee}`}
                  </span>
                </Button>
                {ticket.incident_code && <Button variant="tertiary" className="mx-3 mb-2 max-w-[calc(100%-1.5rem)] whitespace-normal [&>span]:whitespace-normal [&>span]:wrap-anywhere" onClick={() => { setOffset(0); setIncident(ticket.incident_code!); }}>Insiden {ticket.incident_code}</Button>}
              </li>
            ))}
          </ul>
        ) : <div className="grid gap-1 rounded-[var(--radius-md)] bg-[var(--color-background-well)] p-4">
          <p className="font-semibold">{status ? 'Tidak ada tiket dengan status ini' : 'Belum ada laporan bantuan'}</p>
          <p className="text-sm text-[var(--color-text-secondary)]">{status ? 'Pilih status lain untuk melihat laporan.' : admin ? 'Laporan baru akan muncul di sini.' : 'Laporan yang kamu kirim dan balasan tim Posmivo akan muncul di sini.'}</p>
        </div>
      ) : online && <p role="status" className="text-sm text-[var(--color-text-secondary)]">Memuat tiket…</p>}
      {!admin && <Dialog open={creating} onClose={() => setCreating(false)} title="Laporkan masalah">
        <Form label={online ? 'Kirim laporan' : 'Simpan untuk dikirim'} successMessage={null} submit={async (data) => {
          if (fileError) throw new Error(fileError);
          const payload = { category: data.category, title: data.title, description: data.description, referenceCode: data.referenceCode.trim() || undefined, appVersion: window.__posmivoNative?.version, image: file && await encodeImage(file) };
          const body = JSON.stringify(payload);
          if (createRequest.current?.body !== body) createRequest.current = { body, id: crypto.randomUUID() };
          if (!online && outbox) await outbox.queue({ id: createRequest.current.id, payload });
          else {
            try {
              const result = await api(path, 'POST', payload, createRequest.current.id);
              setCreated(result.id);
            } catch (error) {
              const status = (error as { status?: number }).status;
              if (!outbox || (status && status < 500)) throw error;
              await outbox.queue({ id: createRequest.current.id, payload });
            }
          }
          createRequest.current = null;
          setCreating(false);
          setOffset(0);
          setStatus('');
          reload();
        }}>
          <label className="field"><span>Kategori</span><SelectControl name="category">{Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</SelectControl></label>
          <FormField label="Judul singkat" required><TextInput name="title" required maxLength={120} placeholder="Contoh: Struk tidak tercetak" /></FormField>
          <FormField label="Apa yang terjadi?" hint="Ceritakan kapan masalah muncul dan apa yang kamu lakukan sebelumnya." required><Textarea name="description" required maxLength={4000} rows={4} /></FormField>
          <FormField label="Kode referensi error (opsional)"><TextInput name="referenceCode" maxLength={80} pattern="[A-Za-z0-9\-]+" /></FormField>
          <FileUpload label="Foto atau tangkapan layar (opsional)" accept={imageTypes.join(',')} maxSizeLabel="1 gambar, maksimal 1 MB (PNG, JPG, WebP)" fileName={file?.name} error={fileError} onSelectFile={(next) => {
            if (!imageTypes.includes(next.type) || !next.size || next.size > 1_048_576) {
              setFileError('Pilih gambar PNG, JPG, atau WebP maksimal 1 MB.');
              return;
            }
            setFileError('');
            setFile(next);
          }} onClear={() => { setFile(undefined); setFileError(''); }} />
          <p className="text-sm text-[var(--vd-ink-2)]">Jangan sertakan kata sandi, PIN, token, atau rincian transaksi dalam laporan maupun gambar.</p>
          <p className="text-sm text-[var(--vd-ink-2)]">Jika hasil pembayaran belum pasti, periksa status transaksi sebelum mencoba lagi. Jika hanya struk yang gagal, gunakan cetak ulang.</p>
        </Form>
      </Dialog>}
      <Dialog open={Boolean(selected)} onClose={() => setSelected(undefined)} title="Detail tiket">
        {detailError && <p role="alert">{detailError}</p>}
        {current ? <div className="grid gap-4 break-words">
          <div>
            <h3 className="v8-type-card-title">{current.ticket.title}</h3>
            <StatusBadge tone={statusTones[current.ticket.status]}>{statuses[current.ticket.status]}</StatusBadge>
            <p>{current.ticket.outletName} · {current.ticket.reporterName} · {time.format(new Date(current.ticket.createdAt))} WIB</p>
            <p className="break-all text-sm">Nomor tiket: {current.ticket.id}</p>
            {current.ticket.referenceCode && <p className="break-all text-sm">Kode referensi: {current.ticket.referenceCode}</p>}
            {current.ticket.appVersion && <p className="text-sm">Versi aplikasi: {current.ticket.appVersion}</p>}
            <p className="whitespace-pre-wrap">{current.ticket.description}</p>
          </div>
          {current.ticket.hasImage && attachmentUrl && <div className="grid justify-items-start gap-2">
            {attachment?.url === attachmentUrl && attachment.image ? (
              // Attachment is private and fetched through the scoped API, including in the Android bridge.
              <img src={imageUrl(attachment.image)} alt="Foto atau tangkapan layar laporan" width={640} height={480} className="h-auto max-h-96 w-auto max-w-full object-contain" />
            ) : <Button variant="secondary" disabled={!online || (attachment?.url === attachmentUrl && !attachment.error)} onClick={async () => {
              setAttachment({ url: attachmentUrl });
              try {
                const image: TicketImage = await api(attachmentUrl);
                setAttachment({ url: attachmentUrl, image });
              } catch (error) {
                setAttachment({ url: attachmentUrl, error: (error as Error).message });
              }
            }}>{attachment?.url === attachmentUrl && !attachment.error ? 'Memuat lampiran…' : 'Lihat lampiran gambar'}</Button>}
            {attachment?.url === attachmentUrl && attachment.error && <p role="alert">{attachment.error}</p>}
          </div>}
          {current.messages.length > 0 && <ul className="grid gap-3" aria-label="Percakapan tiket">{current.messages.map((message) => <li key={message.id}>
            <p className="font-semibold">{message.authorName}{message.internal && ' · Catatan internal'}</p>
            <p className="text-sm text-[var(--vd-ink-2)]">{time.format(new Date(message.createdAt))} WIB</p>
            <p className="whitespace-pre-wrap">{message.body}</p>
          </li>)}</ul>}
          {admin && <Form key={JSON.stringify([detailUrl, current.ticket.status, current.ticket.priority, current.ticket.assignee, current.ticket.incident_code])} label="Simpan perubahan tiket" successMessage={null} submit={async (data) => {
            await api(detailUrl!, 'PATCH', { status: data.status, priority: data.priority, assignee: data.assignee.trim() || null, incidentCode: data.incidentCode.trim() || null });
            if (toast) toast('Perubahan tiket tersimpan.', { tone: 'success' });
            else notify('Perubahan tiket tersimpan.');
          }} onDone={reload}>
            <label className="field"><span>Status tiket</span><SelectControl name="status" defaultValue={current.ticket.status}>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</SelectControl></label>
            <label className="field"><span>Prioritas</span><SelectControl name="priority" defaultValue={current.ticket.priority ?? 'normal'}>{Object.entries(priorities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</SelectControl></label>
            <FormField label="Penanggung jawab"><TextInput name="assignee" maxLength={100} defaultValue={current.ticket.assignee ?? ''} /></FormField>
            <FormField label="Kode insiden" hint="Gunakan kode yang sama untuk laporan dengan penyebab yang sama. Kode ini hanya terlihat di Admin Platform."><TextInput name="incidentCode" maxLength={40} pattern="[A-Za-z0-9\-]+" defaultValue={current.ticket.incident_code ?? ''} /></FormField>
          </Form>}
          {admin || current.ticket.status !== 'cancelled' ? <Form key={`reply-${detailUrl}-${current.messages.at(-1)?.id ?? ''}`} label="Kirim balasan" successMessage="Balasan terkirim." submit={async (data) => {
            if (!online) throw new Error('Balasan belum terkirim. Sambungkan internet, lalu coba lagi.');
            const payload = { body: data.body, ...(admin && { internal: data.visibility === 'internal' }) };
            const body = JSON.stringify([detailUrl, payload]);
            if (replyRequest.current?.body !== body) replyRequest.current = { body, id: crypto.randomUUID() };
            await api(`${detailUrl}/messages`, 'POST', payload, replyRequest.current.id);
            replyRequest.current = null;
          }} onDone={reload}>
            {admin && <label className="field"><span>Jenis balasan</span><SelectControl name="visibility"><option value="public">Balasan untuk klien</option><option value="internal">Catatan internal</option></SelectControl></label>}
            <FormField label="Pesan" required><Textarea name="body" required maxLength={4000} rows={3} /></FormField>
          </Form> : <p>Tiket dibatalkan. Buat laporan baru jika masih butuh bantuan.</p>}
        </div> : !detailError && <p role="status">{online ? 'Memuat detail tiket…' : 'Detail tiket tidak tersedia saat offline.'}</p>}
      </Dialog>
    </SurfaceCard>
  );
}
