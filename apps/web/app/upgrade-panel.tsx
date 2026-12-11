'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { monthlyOutletPrices, subscriptionPlanNames } from '@pos/contracts';
import { Button, StatusBadge, SurfaceCard, TextInput } from '@/components/design-system';
import { api, rupiah, type Row } from './lib';

const jakartaDateTime = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

const invoiceLabels: Record<string, { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'critical' }> = {
  pending: { label: 'Menunggu pembayaran', tone: 'warning' },
  submitted: { label: 'Menunggu verifikasi admin', tone: 'info' },
  approved: { label: 'Disetujui & aktif', tone: 'success' },
  rejected: { label: 'Perlu peninjauan ulang', tone: 'critical' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
  expired: { label: 'Kedaluwarsa (24 jam)', tone: 'neutral' },
};

export function UpgradePanel() {
  const [data, setData] = useState<Row | null>(null);
  const [outlets, setOutlets] = useState(1);
  const [proofImageUrl, setProofImageUrl] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [pickingProof, setPickingProof] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const createKey = useRef<{ outlets: number; key: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await api('/billing/upgrade'));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  if (!data && !error) return null;
  const sub = data?.subscription as Row | undefined;
  if (sub?.package === 'lifetime') return null;

  const invoices = (data?.invoices as Row[] | undefined) ?? [];
  const activeInvoice = invoices.find((i) => i.status === 'pending' || i.status === 'submitted');
  const pricePerOutlet = Number(data?.proMonthlyPricePerOutlet ?? monthlyOutletPrices.pro);
  const proQrisImageUrl = typeof data?.proQrisImageUrl === 'string' ? data.proQrisImageUrl : '';
  const proQrisLabel = typeof data?.proQrisLabel === 'string' && data.proQrisLabel ? data.proQrisLabel : 'QRIS Posmivo Pro';
  const customWa = data?.customWhatsapp ? `https://wa.me/${String(data.customWhatsapp).replace(/\D/g, '')}?text=${encodeURIComponent('Halo Posmivo, saya ingin konsultasi paket Custom.')}` : null;

  async function createInvoice() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (createKey.current?.outlets !== outlets) createKey.current = { outlets, key: crypto.randomUUID() };
      await api('/billing/upgrade/invoices', 'POST', { outletLimit: outlets }, createKey.current.key);
      createKey.current = null;
      setNotice('Tagihan Pro 24 jam dibuat. Scan QRIS lalu unggah screenshot bukti bayar. Paket Free tetap aktif sampai disetujui.');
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
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api(`/billing/upgrade/invoices/${invoiceId}/cancel`, 'POST', {});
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

  return (
    <SurfaceCard
      title="Paket & Upgrade Pro"
      subtitle="Upgrade 1–3 outlet dengan pembayaran QRIS dan verifikasi admin. Pemberitahuan hasil dikirim lewat WhatsApp."
      className="mt-4"
    >
      {error && <p role="alert" className="text-sm text-[var(--color-critical-foreground)]">{error}</p>}
      {notice && <p role="status" className="text-sm text-[var(--color-success-foreground)]">{notice}</p>}
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-4">
          <div>
            <p className="text-xs text-[var(--color-text-secondary)]">Paket saat ini</p>
            <strong className="text-base font-semibold text-[var(--color-text-primary)]">
              {subscriptionPlanNames[sub?.package as keyof typeof subscriptionPlanNames] ?? 'Free'}
            </strong>
            {sub?.activeUntil && (
              <p className="text-xs text-[var(--color-text-secondary)]">
                Aktif sampai {jakartaDateTime.format(new Date(sub.activeUntil))} WIB · Kuota {sub.outletLimit ?? 1} outlet
              </p>
            )}
          </div>
          <StatusBadge tone={sub?.package === 'pro' ? 'success' : 'neutral'}>
            {sub?.package === 'pro' ? 'Pro aktif' : 'Free Rp0'}
          </StatusBadge>
        </div>

        {!activeInvoice ? (
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[var(--color-text-primary)]">Jumlah outlet Pro:</span>
              {[1, 2, 3].map((n) => (
                <Button
                  key={n}
                  type="button"
                  variant={outlets === n ? 'primary' : 'secondary'}
                  onClick={() => setOutlets(n)}
                >
                  {n} outlet
                </Button>
              ))}
            </div>
            <p className="v8-tabular text-sm text-[var(--color-text-secondary)]">
              Total Pro: <strong className="text-[var(--color-text-primary)]">{rupiah(pricePerOutlet * outlets)}</strong> / bulan ({rupiah(pricePerOutlet)} per outlet, berlaku 1 bulan kalender Jakarta).
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={busy} onClick={() => void createInvoice()}>
                Buat tagihan Pro (24 jam)
              </Button>
              {customWa && (
                <a className="button secondary inline-flex min-h-11 items-center px-4 text-sm font-semibold" href={customWa} target="_blank" rel="noreferrer">
                  Konsultasi paket Custom
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-3 rounded-2xl border border-[var(--color-border-subtle)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm font-semibold">
                Tagihan Pro {activeInvoice.outletLimit} outlet · <span className="v8-tabular">{rupiah(activeInvoice.amount)}</span>
              </strong>
              <StatusBadge tone={invoiceLabels[activeInvoice.status]?.tone ?? 'neutral'}>
                {invoiceLabels[activeInvoice.status]?.label ?? activeInvoice.status}
              </StatusBadge>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Batas bayar 24 jam: {jakartaDateTime.format(new Date(activeInvoice.expiresAt))} WIB
            </p>
            {activeInvoice.status === 'pending' && (
              <div className="grid gap-3">
                <div className="grid gap-2 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">Scan QRIS untuk membayar</span>
                    <span className="v8-tabular text-sm font-semibold text-[var(--color-text-primary)]">{rupiah(activeInvoice.amount)}</span>
                  </div>
                  {proQrisImageUrl ? (
                    <div className="grid justify-items-start gap-2">
                      <div className="inline-block rounded-2xl border border-[var(--color-border-subtle)] bg-white p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={proQrisImageUrl}
                          alt={proQrisLabel}
                          className="h-auto w-56 max-w-full rounded-lg object-contain"
                        />
                      </div>
                      <p className="text-xs text-[var(--color-text-secondary)]">{proQrisLabel}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      Gambar QRIS Pro sedang disiapkan admin Posmivo. Kamu tetap dapat menghubungi admin lewat WhatsApp jika membutuhkan QRIS sekarang.
                    </p>
                  )}
                </div>

                <div className="grid gap-2 text-sm">
                  <span className="font-medium text-[var(--color-text-primary)]">Screenshot bukti bayar QRIS</span>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void pickProofFile(file);
                      e.target.value = '';
                    }}
                  />
                  {proofImageUrl && (
                    <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={proofImageUrl}
                        alt="Pratinjau screenshot bukti bayar"
                        className="max-h-60 w-auto rounded-lg object-contain"
                      />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy || pickingProof}
                      onClick={() => fileRef.current?.click()}
                    >
                      {pickingProof ? 'Memproses gambar…' : proofImageUrl ? 'Ganti screenshot' : 'Pilih screenshot bukti bayar'}
                    </Button>
                    {proofImageUrl && (
                      <Button
                        type="button"
                        variant="tertiary"
                        disabled={busy}
                        onClick={() => setProofImageUrl('')}
                      >
                        Hapus
                      </Button>
                    )}
                  </div>
                </div>

                <label className="grid gap-1 text-sm">
                  <span>Catatan (opsional)</span>
                  <TextInput
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Nama pengirim atau waktu bayar (opsional)"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={busy || pickingProof || !proofImageUrl}
                    onClick={() => void submitProof(activeInvoice.id)}
                  >
                    Kirim bukti bayar
                  </Button>
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => void cancelInvoice(activeInvoice.id)}>
                    Batalkan tagihan
                  </Button>
                </div>
              </div>
            )}
            {activeInvoice.status === 'submitted' && (
              <div className="grid gap-2 text-sm text-[var(--color-text-secondary)]">
                <p>
                  Bukti bayar QRIS sudah dikirim. Admin Posmivo akan memverifikasi dan mengirim pemberitahuan lewat WhatsApp.
                </p>
                {activeInvoice.proofImageUrl && (
                  <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={String(activeInvoice.proofImageUrl)}
                      alt="Screenshot bukti bayar terkirim"
                      className="max-h-48 w-auto rounded-lg object-contain"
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

        {invoices.filter((i) => i.id !== activeInvoice?.id).length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-medium text-[var(--color-text-secondary)]">Riwayat tagihan upgrade ({invoices.filter((i) => i.id !== activeInvoice?.id).length})</summary>
            <ul className="mt-2 grid gap-2">
              {invoices.filter((i) => i.id !== activeInvoice?.id).map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] px-3 py-2 text-xs">
                  <span>Pro {inv.outletLimit} outlet · {rupiah(inv.amount)} · {jakartaDateTime.format(new Date(inv.createdAt))} WIB</span>
                  <StatusBadge tone={invoiceLabels[inv.status]?.tone ?? 'neutral'}>{invoiceLabels[inv.status]?.label ?? inv.status}</StatusBadge>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </SurfaceCard>
  );
}
