'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button, DataTable, SurfaceCard, buttonClassName } from '@/components/design-system';
import { Field } from '../../components';
import { api } from '../../lib';

type Source = {
  organizationId: string;
  paymentSequence: string;
  effectiveSequence: string;
  originalAmount: string;
  correctedAmount: string;
};

type Revenue = {
  from: string;
  until: string;
  observedAt: string;
  receipts: { count: number; originalAmount: string; correctedAmount: string; correctedCount: number };
  recurring: { asOf: string; contractCount: number; missingContracts: number; mrr: string | null; arr: string | null };
  sources: Source[];
  sourceLimit: number;
};

const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', dateStyle: 'short' });
const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const rupiah = (amount: string) => {
  const [whole, cents] = amount.split('.');
  return money.format(BigInt(whole!)).replace(/Rp\s+/, 'Rp') + (cents && cents !== '00' ? `,${cents}` : '');
};
const jakartaDay = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', dateStyle: 'long' });

export function RevenueAnalytics() {
  const [period, setPeriod] = useState<{ from: string; until: string }>();
  const [result, setResult] = useState<Revenue>();
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState<{ message: string; denied: boolean }>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const now = new Date();
    const params = new URLSearchParams(window.location.search);
    const value = (name: string) => {
      const param = params.get(name);
      return param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : undefined;
    };
    setPeriod({ from: value('from') ?? dateFormat.format(now).slice(0, 7) + '-01', until: value('until') ?? dateFormat.format(new Date(now.getTime() + 86_400_000)) });
  }, []);

  useEffect(() => {
    if (!period) return;
    let current = true;
    const query = new URLSearchParams({ ...period, includeSources: 'true' });
    api(`/platform/analytics/revenue?${query}`).then(
      (data: Revenue) => { if (current) setResult(data); },
      (cause: Error & { status?: number }) => {
        if (current) setError({ message: cause.message, denied: cause.status === 401 || cause.status === 403 });
      },
    ).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [period, retry]);

  function resetReport() {
    setResult(undefined);
    setError(undefined);
    setLoading(true);
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = { from: String(data.get('from')), until: String(data.get('until')) };
    resetReport();
    setPeriod(next);
    window.history.replaceState(null, '', `?${new URLSearchParams(next)}`);
  }

  return (
    <main className="mx-auto grid w-full max-w-7xl min-w-0 gap-6 p-4 sm:p-6">
      <header className="grid justify-items-start gap-2">
        <Link className={buttonClassName('secondary')} href="/platform">Kembali ke panel</Link>
        <h1 className="v8-type-page-title">Analitik langganan</h1>
        <p className="text-[var(--vd-ink-2)]">Lihat penerimaan yang tercatat di Posmivo, terpisah dari omzet kasir.</p>
      </header>
      {period && !error?.denied && <SurfaceCard>
        <form onSubmit={apply} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <Field name="from" type="date" label="Tanggal awal (termasuk)" value={period.from} />
          <Field name="until" type="date" label="Tanggal akhir (tidak termasuk)" value={period.until} />
          <Button type="submit" disabled={loading}>Terapkan periode</Button>
        </form>
        <p className="mt-3 text-sm text-[var(--vd-ink-2)]">Zona waktu Jakarta. Maksimal 366 hari.</p>
      </SurfaceCard>}
      {loading && <p role="status">Memuat penerimaan langganan…</p>}
      {error && <SurfaceCard>
        <p role="alert">{error.denied ? 'Masuk sebagai Super Admin untuk melihat analitik.' : error.message}</p>
        {error.denied
          ? <Link className={buttonClassName('secondary')} href="/platform">Masuk ke panel</Link>
          : <Button variant="secondary" onClick={() => { resetReport(); setRetry(retry + 1); }}>Coba lagi</Button>}
      </SurfaceCard>}
      {result && <>
        <SurfaceCard>
          <section className="grid gap-4" aria-labelledby="receipts-title">
            <h2 id="receipts-title" className="text-lg font-semibold">Penerimaan langganan</h2>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div><dt>Penerimaan terkoreksi</dt><dd className="break-words text-2xl font-semibold tabular-nums">{rupiah(result.receipts.correctedAmount)}</dd></div>
              <div><dt>Nominal awal</dt><dd className="break-words text-xl font-semibold tabular-nums">{rupiah(result.receipts.originalAmount)}</dd></div>
              <div><dt>Jumlah penerimaan</dt><dd className="text-xl font-semibold tabular-nums">{result.receipts.count}</dd></div>
            </dl>
            <p className="text-sm text-[var(--vd-ink-2)]">{result.receipts.correctedCount} penerimaan dikoreksi. Koreksi mengganti nominal awal dan tidak dihitung sebagai penerimaan baru.</p>
            <p className="text-sm text-[var(--vd-ink-2)]">Data diambil {new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(result.observedAt))} WIB.</p>
          </section>
        </SurfaceCard>
        <SurfaceCard>
          <section className="grid gap-3" aria-labelledby="recurring-title">
            <h2 id="recurring-title" className="text-lg font-semibold">Pendapatan berulang berbasis kontrak</h2>
            <p className="text-sm text-[var(--vd-ink-2)]">Snapshot {jakartaDay.format(new Date(result.recurring.asOf))} WIB, terpisah dari filter periode penerimaan.</p>
            {result.recurring.mrr !== null && result.recurring.arr !== null ? (
              <dl className="grid gap-4 sm:grid-cols-2">
                <div><dt>Pendapatan berulang bulanan (MRR)</dt><dd className="break-words text-xl font-semibold tabular-nums">{rupiah(result.recurring.mrr)}</dd></div>
                <div><dt>Pendapatan berulang tahunan (ARR)</dt><dd className="break-words text-xl font-semibold tabular-nums">{rupiah(result.recurring.arr)}</dd></div>
              </dl>
            ) : <p>MRR dan ARR belum tersedia. {result.recurring.missingContracts} Organisasi dengan langganan aktif belum punya kontrak yang berlaku.</p>}
            <p className="text-sm text-[var(--vd-ink-2)]">{result.recurring.contractCount} kontrak berlaku. Hanya biaya berulang yang dihitung, tanpa biaya satu kali.</p>
          </section>
        </SurfaceCard>
        <section className="grid gap-2" aria-labelledby="sources-title">
          <h2 id="sources-title" className="text-lg font-semibold">Sumber penerimaan</h2>
          <p className="text-sm text-[var(--vd-ink-2)]">Menampilkan {result.sources.length} dari {result.receipts.count} penerimaan, terbaru lebih dulu.</p>
          <DataTable rows={result.sources} rowKey={(row) => row.paymentSequence} emptyState={<p>Belum ada penerimaan dalam periode ini.</p>} columns={[
            { label: 'Pembayaran', render: (row) => `#${row.paymentSequence}` },
            { label: 'Nominal awal', align: 'right', render: (row) => rupiah(row.originalAmount) },
            { label: 'Nominal terkoreksi', align: 'right', summary: true, render: (row) => rupiah(row.correctedAmount) },
            { label: 'Koreksi terakhir', render: (row) => row.effectiveSequence === row.paymentSequence ? 'Tidak ada' : `#${row.effectiveSequence}` },
          ]} />
        </section>
      </>}
    </main>
  );
}
