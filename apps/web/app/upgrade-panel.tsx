'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { monthlyOutletPrices, posmivoSupportWhatsapp } from '@pos/contracts';
import { ActionLink, Banner, Button, ButtonGroup, FileUpload, FormField, StatusBadge, SurfaceCard, TextInput } from '@/components/design-system';
import { PackageSummary } from './all-features';
import { api, rupiah, type Row } from './lib';

const jakartaDateTime = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

export const invoiceLabels: Record<string, { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'critical' }> = {
  pending: { label: 'Menunggu pembayaran', tone: 'warning' },
  submitted: { label: 'Menunggu verifikasi admin', tone: 'info' },
  approved: { label: 'Disetujui & aktif', tone: 'success' },
  rejected: { label: 'Perlu peninjauan ulang', tone: 'critical' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
  expired: { label: 'Kedaluwarsa (24 jam)', tone: 'neutral' },
};

export function UpgradePanel({ initialSubscription }: { initialSubscription?: Row } = {}) {
  const [data, setData] = useState<Row | null>(null);
  const [outlets, setOutlets] = useState(1);
  const [proofImageUrl, setProofImageUrl] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [pickingProof, setPickingProof] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const createKey = useRef<{ outlets: number; key: string } | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setData({ ...await api('/billing/upgrade'), loadedAt: Date.now() });
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const sub = data?.subscription ?? initialSubscription;
  if (sub?.package === 'lifetime') return <PackageSummary subscription={sub} billing />;

  const invoices = (data?.invoices as Row[] | undefined) ?? [];
  const activeInvoice = invoices.find((i) => i.status === 'pending' || i.status === 'submitted');
  const history = invoices.filter((invoice) => invoice.id !== activeInvoice?.id);
  const pricePerOutlet = Number(data?.proMonthlyPricePerOutlet ?? monthlyOutletPrices.pro);
  const proQrisImageUrl = typeof data?.proQrisImageUrl === 'string' ? data.proQrisImageUrl : '';
  const proQrisLabel = typeof data?.proQrisLabel === 'string' && data.proQrisLabel ? data.proQrisLabel : 'QRIS Posmivo Pro';
  const configuredWhatsapp = data?.customWhatsapp;
  const whatsapp = typeof configuredWhatsapp === 'string' && /^[1-9]\d{7,14}$/.test(configuredWhatsapp) ? configuredWhatsapp : posmivoSupportWhatsapp.international;
  const customWa = `https://wa.me/${whatsapp}?text=${encodeURIComponent('Halo Posmivo, saya ingin konsultasi paket Custom.')}`;

  const legacy = sub?.package === 'starter' || sub?.package === 'bisnis';
  const canCreate = sub?.package === 'free' || sub?.package === 'pro' || sub?.package === 'pending'
    || (legacy && Date.parse(sub?.activeUntil) <= data?.loadedAt);
  const title = activeInvoice ? 'Tagihan Pro' : sub?.package === 'custom' ? 'Kelola paket Custom'
    : sub?.package === 'pro' ? 'Perpanjang paket Pro' : canCreate ? 'Upgrade ke Pro' : 'Kelola langganan';

  async function createInvoice() {
    if (!data || !canCreate || activeInvoice || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (createKey.current?.outlets !== outlets) createKey.current = { outlets, key: crypto.randomUUID() };
      await api('/billing/upgrade/invoices', 'POST', { outletLimit: outlets }, createKey.current.key);
      createKey.current = null;
      setNotice('Tagihan Pro berlaku 24 jam. Pindai QRIS lalu unggah bukti bayar.' + (sub?.package === 'free' ? ' Paket Free tetap aktif sampai disetujui.' : ''));
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function pickProofFile(file: File) {
    setPickingProof(true);
    setError('');
    try {
      const { compressImageFile } = await import('./image-upload');
      const result = await compressImageFile(file, 'qris');
      setProofImageUrl(result.dataUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memproses screenshot bukti bayar.');
    } finally {
      setPickingProof(false);
    }
  }

  async function submitProof(invoiceId: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await api(`/billing/upgrade/invoices/${invoiceId}/proof`, 'POST', {
        proofImageUrl,
        ...(note.trim() ? { transferNote: note.trim() } : {}),
      });
      setProofImageUrl('');
      setNote('');
      setNotice(res.late
        ? 'Screenshot bukti bayar dikirim dengan penanda terlambat untuk peninjauan manual Admin. Pemberitahuan akan dikirim ke WhatsApp kamu.'
        : 'Screenshot bukti bayar dikirim. Admin Posmivo akan memverifikasi dan mengirim pemberitahuan lewat WhatsApp.');
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelInvoice(invoiceId: string) {
    if (cancelId !== invoiceId || busy || pickingProof) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api(`/billing/upgrade/invoices/${invoiceId}/cancel`, 'POST', {});
      setCancelId(null);
      setProofImageUrl('');
      setNote('');
      setNotice('Tagihan dibatalkan.');
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const billingPanel = (
    <SurfaceCard className="@container min-w-0">
      <div className="grid min-w-0 gap-4">
        <header className="grid gap-1">
          <h2 className="v8-type-section-title">{title}</h2>
          {data && !activeInvoice && canCreate && <p className="text-sm text-[var(--color-text-secondary)]">Bayar lewat QRIS untuk 1–3 outlet. Setelah diperiksa admin, hasilnya dikirim lewat WhatsApp.</p>}
        </header>
        {error && <Banner tone="error" message={error} />}
        {notice && <Banner tone="success" message={notice} />}
        {!data ? (
          error ? <Button className="justify-self-start" variant="secondary" onClick={() => void load()}>Muat ulang tagihan</Button>
            : <p role="status" className="text-sm text-[var(--color-text-secondary)]">Memuat tagihan…</p>
        ) : !activeInvoice && !canCreate ? (
          sub?.package === 'custom' ? (
            <ActionLink className="min-h-11 justify-self-start" href={customWa} target="_blank" rel="noopener noreferrer">Konsultasi paket Custom</ActionLink>
          ) : (
            <>
              <p className="text-sm">{legacy ? 'Kamu bisa pindah ke Pro setelah masa aktif paket saat ini berakhir.' : 'Status paket belum tersedia.'}</p>
              <Button className="justify-self-start" variant="secondary" onClick={() => void load()}>Muat ulang tagihan</Button>
            </>
          )
        ) : !activeInvoice ? (
          <>
            <div className="grid items-center gap-4 rounded-[var(--radius-md)] bg-[var(--color-background-well)] p-4 @min-[520px]:grid-cols-2">
              <fieldset className="grid min-w-0 gap-2" disabled={busy}>
                <legend className="mb-2 text-sm font-semibold">Jumlah outlet Pro</legend>
                <ButtonGroup>
                  {[1, 2, 3].map((n) => (
                    <Button key={n} size="sm" variant={outlets === n ? 'primary' : 'invert'} aria-pressed={outlets === n} onClick={() => setOutlets(n)}>
                      {n} outlet
                    </Button>
                  ))}
                </ButtonGroup>
              </fieldset>
              <div className="grid gap-1" role="status">
                <p className="text-sm font-medium">Total per bulan</p>
                <p className="v8-type-amount v8-tabular wrap-anywhere">{rupiah(pricePerOutlet * outlets)}</p>
                <p className="text-sm text-[var(--color-text-secondary)]">{rupiah(pricePerOutlet)} per outlet, berlaku 1 bulan kalender Jakarta.</p>
              </div>
            </div>
            <div className="grid gap-2 @min-[480px]:flex @min-[480px]:flex-wrap">
              <Button loading={busy} onClick={() => void createInvoice()}>Buat tagihan Pro (24 jam)</Button>
              <ActionLink className="min-h-11 justify-center px-2" href={customWa} target="_blank" rel="noopener noreferrer">Konsultasi paket Custom</ActionLink>
            </div>
          </>
        ) : (
          <div className="grid min-w-0 gap-4">
            <div className="grid gap-2 rounded-[var(--radius-md)] bg-[var(--color-background-well)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="v8-type-card-title">Tagihan Pro · {activeInvoice.outletLimit} outlet</h3>
                <StatusBadge tone={invoiceLabels[activeInvoice.status]?.tone ?? 'neutral'}>
                  {invoiceLabels[activeInvoice.status]?.label ?? activeInvoice.status}
                </StatusBadge>
              </div>
              <p className="v8-type-amount v8-tabular wrap-anywhere">{rupiah(activeInvoice.amount)}</p>
              <p className="text-sm text-[var(--color-text-secondary)]">
                Batas bayar 24 jam: {jakartaDateTime.format(new Date(activeInvoice.expiresAt))} WIB
              </p>
            </div>
            {activeInvoice.status === 'pending' && (
              <div className="grid min-w-0 items-start gap-4 @min-[540px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <section className="grid min-w-0 gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] p-3">
                  <h3 className="v8-type-card-title">Scan QRIS untuk membayar</h3>
                  {proQrisImageUrl ? (
                    <figure className="grid min-w-0 justify-items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-background-surface)] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={proQrisImageUrl} alt={proQrisLabel} className="aspect-square w-56 max-w-full object-contain" />
                      <figcaption className="wrap-anywhere text-center text-xs text-[var(--color-text-secondary)]">{proQrisLabel}</figcaption>
                    </figure>
                  ) : (
                    <div className="grid gap-1 text-sm text-[var(--color-text-secondary)]">
                      <p>Gambar QRIS belum tersedia. Hubungi tim Posmivo jika kamu butuh bantuan pembayaran.</p>
                      <ActionLink className="min-h-11" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">Chat via WhatsApp</ActionLink>
                    </div>
                  )}
                </section>

                <section className="grid min-w-0 gap-3">
                  <h3 className="v8-type-card-title">Bukti bayar QRIS</h3>
                  <FileUpload
                    label={proofImageUrl ? 'Ganti screenshot bukti bayar' : 'Pilih screenshot bukti bayar'}
                    accept="image/png,image/jpeg,image/webp"
                    maxSizeLabel="PNG, JPG, atau WebP"
                    loading={pickingProof}
                    disabled={busy}
                    onSelectFile={pickProofFile}
                  />
                  {proofImageUrl && (
                    <div className="grid justify-items-start gap-2 rounded-[var(--radius-sm)] bg-[var(--color-background-well)] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={proofImageUrl}
                        alt="Pratinjau screenshot bukti bayar"
                        className="h-40 max-w-full object-contain"
                      />
                      <Button variant="tertiary" disabled={busy} onClick={() => setProofImageUrl('')}>Hapus screenshot</Button>
                    </div>
                  )}
                  <FormField label="Catatan (opsional)">
                    <TextInput
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Nama pengirim atau waktu bayar (opsional)"
                    />
                  </FormField>
                  <div className="grid gap-2 @min-[700px]:flex @min-[700px]:flex-wrap">
                    <Button disabled={busy || pickingProof || !proofImageUrl || cancelId === activeInvoice.id} onClick={() => void submitProof(activeInvoice.id)}>
                      Kirim bukti bayar
                    </Button>
                    <Button variant="destructive" disabled={busy || pickingProof} aria-expanded={cancelId === activeInvoice.id} onClick={() => setCancelId(cancelId === activeInvoice.id ? null : activeInvoice.id)}>Batalkan tagihan</Button>
                  </div>
                  {cancelId === activeInvoice.id && (
                    <section aria-label="Konfirmasi pembatalan" className="grid gap-2">
                      <h4 className="v8-type-card-title">Batalkan tagihan Pro ini?</h4>
                      <p className="text-sm">Tagihan tidak bisa digunakan lagi. Bukti bayar dan catatan yang belum dikirim akan dihapus.</p>
                      <ButtonGroup>
                        <Button autoFocus variant="secondary" disabled={busy} onClick={() => setCancelId(null)}>Pertahankan tagihan</Button>
                        <Button variant="danger-solid" disabled={busy || pickingProof} onClick={() => void cancelInvoice(activeInvoice.id)}>Ya, batalkan tagihan</Button>
                      </ButtonGroup>
                    </section>
                  )}
                </section>
              </div>
            )}
            {activeInvoice.status === 'submitted' && (
              <div className="grid min-w-0 gap-2 wrap-anywhere text-sm text-[var(--color-text-secondary)]">
                <p>
                  Bukti bayar QRIS sudah dikirim. Admin Posmivo akan memverifikasi dan mengirim pemberitahuan lewat WhatsApp.
                </p>
                {activeInvoice.proofImageUrl && (
                  <div className="w-fit max-w-full rounded-[var(--radius-sm)] bg-[var(--color-background-well)] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={String(activeInvoice.proofImageUrl)}
                      alt="Screenshot bukti bayar terkirim"
                      className="h-40 max-w-full object-contain"
                    />
                  </div>
                )}
                {activeInvoice.transferReference && (
                  <p className="text-xs">
                    Referensi: <strong className="text-[var(--color-text-primary)]">{activeInvoice.transferReference}</strong>
                  </p>
                )}
                {activeInvoice.transferNote && (
                  <p className="text-xs">Catatan: {activeInvoice.transferNote}</p>
                )}
              </div>
            )}
          </div>
        )}

        {history.length > 0 && (
          <details className="border-t border-[var(--color-border-subtle)] pt-2 text-sm">
            <summary className="min-h-11 cursor-pointer content-center rounded-[var(--radius-sm)] px-2 font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-background-hover)]">Riwayat tagihan upgrade ({history.length})</summary>
            <ul className="mt-1 divide-y divide-[var(--color-border-subtle)]">
              {history.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 px-2 py-3">
                  <div className="grid min-w-0 gap-1">
                    <p className="font-medium">Pro · {inv.outletLimit} outlet · <span className="v8-tabular">{rupiah(inv.amount)}</span></p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{jakartaDateTime.format(new Date(inv.createdAt))} WIB</p>
                  </div>
                  <StatusBadge tone={invoiceLabels[inv.status]?.tone ?? 'neutral'}>{invoiceLabels[inv.status]?.label ?? inv.status}</StatusBadge>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </SurfaceCard>
  );
  return <PackageSummary subscription={sub} billing>{billingPanel}</PackageSummary>;
}
