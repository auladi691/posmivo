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
  pending: { label: 'Menunggu transfer', tone: 'warning' },
  submitted: { label: 'Menunggu verifikasi admin', tone: 'info' },
  approved: { label: 'Disetujui & aktif', tone: 'success' },
  rejected: { label: 'Perlu peninjauan ulang', tone: 'critical' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
  expired: { label: 'Kedaluwarsa (24 jam)', tone: 'neutral' },
};

export function UpgradePanel() {
  const [data, setData] = useState<Row | null>(null);
  const [outlets, setOutlets] = useState(1);
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const createKey = useRef<{ outlets: number; key: string } | null>(null);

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
  const customWa = data?.customWhatsapp ? `https://wa.me/${String(data.customWhatsapp).replace(/\D/g, '')}?text=${encodeURIComponent('Halo Posmivo, saya ingin konsultasi paket Custom.')}` : null;

  async function createInvoice() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (createKey.current?.outlets !== outlets) createKey.current = { outlets, key: crypto.randomUUID() };
      await api('/billing/upgrade/invoices', 'POST', { outletLimit: outlets }, createKey.current.key);
      createKey.current = null;
      setNotice('Tagihan Pro 24 jam dibuat. Paket Free tetap aktif sampai transfer diverifikasi.');
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submitReference(invoiceId: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await api(`/billing/upgrade/invoices/${invoiceId}/reference`, 'POST', {
        transferReference: reference.trim(),
        ...(note.trim() ? { transferNote: note.trim() } : {}),
      });
      setReference('');
      setNote('');
      setNotice(res.late
        ? 'Referensi transfer dikirim dengan penanda terlambat untuk peninjauan manual Admin.'
        : 'Referensi transfer dikirim. Admin Posmivo akan mencocokkan mutasi.');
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
      subtitle="Upgrade 1–3 outlet dengan verifikasi transfer manual. Paket aktif tetap berjalan sebelum aktivasi."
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
              Batas transfer 24 jam: {jakartaDateTime.format(new Date(activeInvoice.expiresAt))} WIB
            </p>
            {activeInvoice.status === 'pending' && (
              <div className="grid gap-2">
                <label className="grid gap-1 text-sm">
                  <span>Nomor referensi transfer</span>
                  <TextInput value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Contoh: TRF-BCA-20261211-001" />
                </label>
                <label className="grid gap-1 text-sm">
                  <span>Catatan mutasi (opsional)</span>
                  <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nama pengirim atau bank asal" />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" disabled={busy || reference.trim().length < 3} onClick={() => void submitReference(activeInvoice.id)}>
                    Kirim referensi transfer
                  </Button>
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => void cancelInvoice(activeInvoice.id)}>
                    Batalkan tagihan
                  </Button>
                </div>
              </div>
            )}
            {activeInvoice.status === 'submitted' && (
              <p className="text-sm text-[var(--color-text-secondary)]">
                Referensi: <strong className="text-[var(--color-text-primary)]">{activeInvoice.transferReference}</strong>. Menunggu verifikasi Admin Posmivo.
              </p>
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
