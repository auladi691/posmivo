'use client';

import { useRef, useState } from 'react';
import { Button, StatusBadge, SurfaceCard, TextInput } from '@/components/design-system';
import { api } from '../../lib';
import { SourceStatus } from '../platform-data';
import { usePlatform } from '../platform-shell';
import { jakartaDateTime } from '../platform-types';

export default function PengaturanPage() {
  const { waitlist, refreshSource } = usePlatform();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [qrisImageInput, setQrisImageInput] = useState('');
  const [qrisLabelInput, setQrisLabelInput] = useState('QRIS Posmivo Pro');
  const [qrisDirty, setQrisDirty] = useState(false);
  const [qrisPicking, setQrisPicking] = useState(false);
  const [qrisNotice, setQrisNotice] = useState('');
  const [billingLoaded, setBillingLoaded] = useState(false);
  const qrisFileRef = useRef<HTMLInputElement>(null);

  if (!billingLoaded) {
    setBillingLoaded(true);
    void (async () => {
      try {
        const billing = await api('/platform/billing-settings');
        if (!qrisDirty) {
          setQrisImageInput(typeof billing.qrisImageUrl === 'string' ? billing.qrisImageUrl : '');
          setQrisLabelInput(typeof billing.qrisLabel === 'string' && billing.qrisLabel ? billing.qrisLabel : 'QRIS Posmivo Pro');
        }
      } catch (e) {
        setError((e as Error).message);
      }
    })();
  }

  async function pickQrisFile(file: File) {
    setQrisPicking(true);
    setError('');
    setQrisNotice('');
    try {
      const { compressImageFile } = await import('../../image-upload');
      const result = await compressImageFile(file, 'qris');
      setQrisImageInput(result.dataUrl);
      setQrisDirty(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memproses gambar QRIS.');
    } finally {
      setQrisPicking(false);
    }
  }

  async function saveBillingQris(nextImageUrl = qrisImageInput) {
    setBusy(true);
    setError('');
    setQrisNotice('');
    try {
      const saved = await api('/platform/billing-settings', 'PUT', {
        qrisImageUrl: nextImageUrl,
        qrisLabel: qrisLabelInput.trim() || 'QRIS Posmivo Pro',
      });
      setQrisImageInput(saved.qrisImageUrl ?? '');
      setQrisLabelInput(saved.qrisLabel ?? 'QRIS Posmivo Pro');
      setQrisDirty(false);
      setQrisNotice(saved.qrisImageUrl ? 'Gambar QRIS Pro disimpan dan tampil di formulir upgrade pemilik.' : 'Gambar QRIS Pro dihapus.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const data = waitlist.status === 'ok' ? waitlist.data : null;

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h1 className="v8-type-page-title">Pengaturan</h1>
        <p className="text-[var(--vd-ink-2)]">QRIS langganan Posmivo dan kapasitas pilot Free. QRIS ini terpisah dari QRIS milik toko.</p>
      </div>
      {error && <p role="alert" className="text-sm text-[var(--color-critical-foreground)]">{error}</p>}

      <SurfaceCard title="QRIS Pembayaran Pro" subtitle="Gambar QRIS yang ditampilkan saat pemilik memilih bayar Pro.">
        <div className="grid gap-3">
          {qrisNotice && <p role="status" className="text-sm text-[var(--color-success-foreground)]">{qrisNotice}</p>}
          {qrisImageInput ? (
            <div className="inline-block w-fit rounded-2xl bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrisImageInput} alt={qrisLabelInput || 'QRIS Posmivo Pro'} className="h-auto w-44 max-w-full rounded-lg object-contain" />
            </div>
          ) : (
            <p className="text-sm text-[var(--vd-ink-2)]">Belum ada gambar QRIS terpasang.</p>
          )}
          <label className="grid gap-1 text-sm">
            <span>Nama / label QRIS</span>
            <TextInput value={qrisLabelInput} onChange={(e) => { setQrisLabelInput(e.target.value); setQrisDirty(true); }} placeholder="QRIS Posmivo Pro" />
          </label>
          <input
            ref={qrisFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void pickQrisFile(file);
              e.target.value = '';
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={busy || qrisPicking} onClick={() => qrisFileRef.current?.click()}>
              {qrisPicking ? 'Memproses QRIS…' : qrisImageInput ? 'Ganti gambar QRIS' : 'Pilih gambar QRIS'}
            </Button>
            <Button disabled={busy || qrisPicking} onClick={() => void saveBillingQris(qrisImageInput)}>Simpan QRIS</Button>
            {qrisImageInput && (
              <Button variant="destructive" disabled={busy} onClick={() => void saveBillingQris('')}>Hapus QRIS</Button>
            )}
          </div>
        </div>
      </SurfaceCard>

      <div className="grid gap-2">
        <SourceStatus source={waitlist} label="Daftar tunggu" onRetry={() => void refreshSource('waitlist')} />
        <SurfaceCard
          title={data ? `Kapasitas pilot Free (${data.used}/${data.limit})` : 'Kapasitas pilot Free'}
          subtitle={data ? `Sisa slot: ${data.available}. Klaim daftar tunggu berlaku 24 jam sesuai urutan antre.` : undefined}
          headerAction={data ? (
            <Button variant="secondary" disabled={busy || data.available === 0} onClick={async () => {
              setBusy(true);
              try { await api('/platform/waitlist/promote', 'POST', {}); await refreshSource('waitlist'); }
              catch (e) { setError((e as Error).message); }
              finally { setBusy(false); }
            }}>Tawarkan slot</Button>
          ) : undefined}
        >
          {waitlist.status === 'error' ? null : !data || data.waitlist.length === 0 ? (
            <p className="text-sm text-[var(--vd-ink-2)]">Belum ada antrean daftar tunggu.</p>
          ) : (
            <ul className="grid gap-2">
              {data.waitlist.map((w) => (
                <li key={String(w.email)} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--vd-subtle)] px-3 py-2 text-xs">
                  <span>{String(w.email)} · antre {jakartaDateTime.format(new Date(String(w.queuedAt)))}</span>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={w.claimedAt ? 'success' : w.claimExpiresAt ? 'info' : 'neutral'}>
                      {w.claimedAt ? 'Diklaim' : w.claimExpiresAt ? 'Jendela 24 jam' : 'Menunggu slot'}
                    </StatusBadge>
                    {!w.claimedAt && Boolean(w.claimExpiresAt) && (
                      <Button variant="tertiary" disabled={busy} onClick={async () => {
                        setBusy(true);
                        try { await api('/platform/waitlist/resend', 'POST', { email: String(w.email) }); await refreshSource('waitlist'); }
                        catch (e) { setError((e as Error).message); }
                        finally { setBusy(false); }
                      }}>Kirim ulang</Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
