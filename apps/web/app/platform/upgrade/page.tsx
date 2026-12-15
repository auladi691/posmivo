'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Dialog, StatusBadge, SurfaceCard } from '@/components/design-system';
import { api, rupiah, type Row } from '../../lib';
import { ClientDetail } from '../client-detail';
import { SourceStatus, sourceError, sourceLoading, sourceOk, type SourceState } from '../platform-data';
import { buildUpgradeWhatsappUrl } from '../upgrade-wa';

type InvoicesPage = { invoices: Row[]; total: number; page: number; pageSize: number; syncedAt: string };

/**
 * Antrean verifikasi bukti bayar Pro. Memakai paginasi server; gambar bukti
 * hanya dimuat saat admin membuka detail, tidak ikut di daftar.
 */
export default function UpgradePage() {
  const [state, setState] = useState<SourceState<InvoicesPage>>(sourceLoading());
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [previewProof, setPreviewProof] = useState<{ imageUrl: string; title: string; subtitle?: string }>();
  const [activeClient, setActiveClient] = useState<string>();
  const [waNotify, setWaNotify] = useState<{ businessName: string; status: 'approved' | 'rejected'; waUrl: string | null; ownerPhone: string | null; message: string }>();
  const pageSize = 25;

  const load = useCallback(async (target: number) => {
    setState((prev) => (prev.status === 'ok' ? prev : sourceLoading()));
    try {
      const body = await api(`/platform/upgrade-invoices?page=${target}&pageSize=${pageSize}`);
      setState(sourceOk(body as InvoicesPage));
      setPage(target);
    } catch (e) {
      setState(sourceError(e));
    }
  }, []);

  useEffect(() => { void load(1); }, [load]);

  async function reviewUpgrade(invoiceId: string, action: 'approve' | 'reject') {
    setBusy(true);
    setError('');
    try {
      const reviewNote = action === 'reject' ? (window.prompt('Alasan penolakan (minimal 4 karakter):') ?? '') : '';
      if (action === 'reject' && reviewNote.trim().length < 4) return;
      const result = await api(`/platform/upgrade-invoices/${invoiceId}/review`, 'POST', action === 'approve' ? { action } : { action, reviewNote: reviewNote.trim() });
      const status = action === 'approve' ? 'approved' : 'rejected';
      const waUrl = buildUpgradeWhatsappUrl({
        phone: result.ownerPhone,
        status,
        businessName: result.businessName,
        outletLimit: result.outletLimit,
        amount: result.amount,
        activeUntil: result.payment?.activeUntil,
        reviewNote: result.reviewNote,
      });
      setWaNotify({
        businessName: result.businessName || 'Pemilik',
        status,
        waUrl,
        ownerPhone: result.ownerPhone ?? null,
        message: action === 'approve'
          ? `Pro untuk ${result.businessName || 'klien'} sudah diaktifkan.`
          : `Bukti bayar ${result.businessName || 'klien'} ditolak.`,
      });
      await load(page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const data = state.status === 'ok' ? state.data : null;
  const pending = data?.invoices.filter((u) => u.status === 'submitted') ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="v8-type-page-title">Upgrade</h1>
          <p className="text-[var(--vd-ink-2)]">Cocokkan bukti bayar QRIS lalu aktifkan Pro. Free tetap Free sampai disetujui.</p>
        </div>
        <Button variant="secondary" onClick={() => void load(page)}>Muat ulang</Button>
      </div>
      {error && <p role="alert" className="text-sm text-[var(--color-critical-foreground)]">{error}</p>}
      <SourceStatus source={state} label="Tagihan" onRetry={() => void load(page)} />
      {data && (
        <p className="text-xs text-[var(--vd-ink-2)]">
          {data.total} tagihan · halaman {data.page} dari {totalPages} · disinkronkan {new Date(data.syncedAt).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB
        </p>
      )}
      {waNotify && (
        <div className="grid gap-2 rounded-2xl bg-[var(--vd-subtle)] p-3 text-sm" role="status">
          <p className="font-medium">{waNotify.message}</p>
          {waNotify.waUrl ? (
            <div className="flex flex-wrap items-center gap-2">
              <a className="button primary inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold" href={waNotify.waUrl} target="_blank" rel="noreferrer">
                Kirim WA ke pemilik ({waNotify.ownerPhone})
              </a>
              <Button variant="tertiary" onClick={() => setWaNotify(undefined)}>Tutup</Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--vd-ink-2)]">
              <span>Nomor WhatsApp pemilik belum tercatat (akun email lama).</span>
              <Button variant="tertiary" onClick={() => setWaNotify(undefined)}>Tutup</Button>
            </div>
          )}
        </div>
      )}
      <SurfaceCard title="Menunggu verifikasi" subtitle="Hanya tagihan berstatus terkirim.">
        {state.status === 'error' ? null : pending.length === 0 ? (
          <p className="text-sm text-[var(--vd-ink-2)]">Belum ada bukti bayar upgrade menunggu verifikasi.</p>
        ) : (
          <ul className="grid gap-3">
            {pending.map((inv) => (
              <li key={inv.id} className="grid gap-2 rounded-2xl bg-[var(--vd-subtle)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button variant="tertiary" className="p-0 font-semibold" onClick={() => setActiveClient(String(inv.organizationId))}>
                    {String(inv.businessName)}
                  </Button>
                  {Boolean(inv.lateTransfer) && <StatusBadge tone="warning">Terlambat (&gt;24 jam)</StatusBadge>}
                </div>
                <p className="v8-tabular text-sm">Pro {String(inv.outletLimit)} outlet · <strong>{rupiah(Number(inv.amount))}</strong></p>
                <p className="text-xs text-[var(--vd-ink-2)]">
                  {[inv.ownerName, inv.ownerPhone ? `WA ${inv.ownerPhone}` : inv.ownerEmail].filter(Boolean).map(String).join(' · ') || 'Pemilik'}
                </p>
                {Boolean(inv.transferReference) && (
                  <p className="text-xs text-[var(--vd-ink-2)]">Ref: <strong className="text-[var(--vd-ink)]">{String(inv.transferReference)}</strong></p>
                )}
                {Boolean(inv.transferNote) && <p className="text-xs text-[var(--vd-ink-2)]">Catatan: {String(inv.transferNote)}</p>}
                {Boolean(inv.proofImageUrl) && (
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setPreviewProof({
                          imageUrl: String(inv.proofImageUrl),
                          title: `Bukti bayar · ${String(inv.businessName)}`,
                          subtitle: `Pro ${String(inv.outletLimit)} outlet · ${rupiah(Number(inv.amount))}`,
                        })
                      }
                    >
                      Lihat bukti bayar
                    </Button>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button disabled={busy} onClick={() => void reviewUpgrade(String(inv.id), 'approve')}>Cocok & aktifkan</Button>
                  <Button variant="destructive" disabled={busy} onClick={() => void reviewUpgrade(String(inv.id), 'reject')}>Tolak</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>
      {data && totalPages > 1 && (
        <nav className="flex flex-wrap items-center gap-2" aria-label="Halaman tagihan">
          <Button variant="secondary" disabled={busy || page <= 1} onClick={() => void load(page - 1)}>Sebelumnya</Button>
          <span className="v8-tabular text-sm">{page} / {totalPages}</span>
          <Button variant="secondary" disabled={busy || page >= totalPages} onClick={() => void load(page + 1)}>Berikutnya</Button>
        </nav>
      )}
      <Dialog open={Boolean(activeClient)} onClose={() => setActiveClient(undefined)} title="Detail klien" size="lg">
        {activeClient && <ClientDetail key={activeClient} organizationId={activeClient} onChanged={() => load(page)} />}
      </Dialog>
      <Dialog open={Boolean(previewProof)} onClose={() => setPreviewProof(undefined)} title={previewProof?.title ?? 'Bukti bayar'} description={previewProof?.subtitle} size="md">
        {previewProof && (
          <div className="grid gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewProof.imageUrl} alt={previewProof.title} className="max-h-[70dvh] w-full rounded-2xl object-contain" />
          </div>
        )}
      </Dialog>
    </div>
  );
}
