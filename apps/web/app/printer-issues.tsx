'use client';
import { useRef, useState } from 'react';
import { orderTypeLabel } from './ui-copy';
import {
  printTargetLabels,
  type PrintTarget,
} from '@pos/contracts';
import { Modal } from './components';
import { StatusIcon } from './feedback';
import { StateIllustration } from './ui-illustration';
import { ErrorLine, useData } from './store-workspace';
import { api, date, type Row } from './lib';
import { Button } from '@/components/design-system/button';

export type IssueScope = 'active' | 'history';
export function PrinterIssueSummary({
  queue,
  onOpen,
}: {
  queue: Row;
  onOpen: (scope: IssueScope) => void;
}) {
  const failed = Number(queue.failed ?? 0),
    history = Number(queue.history ?? 0);
  return (
    <div className="printerIssueOverview">
      <dl className="printerQueueStats">
        <div>
          <dt>Antrean</dt>
          <dd>{queue.pending ?? 0}</dd>
        </div>
        <div>
          <dt>Perlu ditangani</dt>
          <dd>{failed}</dd>
        </div>
        <div>
          <dt>Terkirim · 24 jam</dt>
          <dd>{queue.printed_today ?? 0}</dd>
        </div>
      </dl>
      <div
        role="status"
        className={`printerAttention ${failed ? 'hasIssues' : ''}`}
      >
        <StatusIcon tone={failed ? 'error' : 'success'} />
        <span>
          <strong>
            {failed
              ? `${failed} cetakan perlu diperiksa`
              : 'Tidak ada catatan yang perlu ditangani'}
          </strong>
          <small>
            {failed
              ? 'Periksa hasil kertas sebelum mencoba ulang.'
              : 'Catatan lama tersimpan terpisah dari antrean aktif.'}
          </small>
        </span>
        {failed > 0 ? (
          <button type="button" onClick={() => onOpen('active')}>
            Periksa
          </button>
        ) : null}
      </div>
      {history > 0 ? (
        <div className="printerHistoryLink">
          <small>Antrean lama tidak dikirim otomatis.</small>
          <button
            type="button"
            className="textButton"
            onClick={() => onOpen('history')}
          >
            Riwayat cetak · {history} catatan
          </button>
        </div>
      ) : null}
    </div>
  );
}
function orderLabel(job: Row) {
  if (job.kind === 'test') return 'Tes printer';
  const service =
    job.order_type === 'dine_in'
      ? job.table_number
        ? `Meja ${job.table_number}`
        : 'Meja belum tercatat'
      : job.order_type
        ? orderTypeLabel(job.order_type)
        : 'Pesanan sebelumnya';
  return job.customer_name ? `${service} · ${job.customer_name}` : service;
}
export function PrinterIssueDialog({
  scope,
  queue,
  stations,
  onScopeChange,
  onChanged,
  onClose,
}: {
  scope: IssueScope;
  queue: Row;
  stations: boolean;
  onScopeChange: (scope: IssueScope) => void;
  onChanged: () => Promise<unknown>;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const { data, error, reload } = useData(
    `/print-jobs/issues?scope=${scope}&page=${page}&limit=8`,
    5000,
  );
  const [busy, setBusy] = useState('');
  const [actionStatus, setActionStatus] = useState('');
  const [actionError, setActionError] = useState('');
  const [checking, setChecking] = useState('');
  const sending = useRef(false);
  const keys = useRef(new Map<string, string>());
  const jobs = (data?.jobs ?? []) as Row[];
  async function act(job: Row, action: 'retry' | 'review', confirmed = false) {
    if (sending.current) return;
    sending.current = true;
    setBusy(job.id);
    setActionStatus(action === 'retry' ? 'Mengirim permintaan cetak ulang…' : 'Menyimpan hasil pemeriksaan…');
    setActionError('');
    const request = `${job.id}:${action}:${confirmed}`;
    const key = keys.current.get(request) ?? crypto.randomUUID();
    keys.current.set(request, key);
    try {
      await api(
        `/print-jobs/${job.id}/${action}`,
        'POST',
        action === 'retry' ? { confirmDuplicate: confirmed } : {},
        key,
      );
      keys.current.delete(request);
      setChecking('');
      setActionStatus(
        action === 'retry'
          ? 'Permintaan cetak ulang masuk antrean.'
          : 'Catatan sudah ditandai diperiksa.',
      );
      await onChanged();
      if (scope === 'active' && jobs.length === 1 && page > 1)
        setPage(page - 1);
      else await reload();
    } catch (cause) {
      setActionStatus('');
      setActionError((cause as Error).message);
    } finally {
      sending.current = false;
      setBusy('');
    }
  }
  return (
    <Modal
      title="Status cetak"
      className="printerIssuesDialog"
      onClose={onClose}
    >
      <div
        className="printerIssueTabs"
        role="group"
        aria-label="Kelompok catatan cetak"
      >
        {(['active', 'history'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={tab === scope}
            disabled={!!busy}
            className={tab === scope ? 'selected' : ''}
            onClick={() => {
              setPage(1);
              setChecking('');
              setActionStatus('');
              setActionError('');
              onScopeChange(tab);
            }}
          >
            {tab === 'active'
              ? `Perlu ditangani (${queue.failed ?? 0})`
              : `Riwayat (${queue.history ?? 0})`}
          </button>
        ))}
      </div>
      <div className="printerIssueDescription flex items-center gap-3">
        {scope === 'active' && jobs.length > 0 && <StateIllustration state="printer-error" size={64} />}
        <p>
          {scope === 'active'
            ? 'Hanya cetakan yang memerlukan tindakan. Periksa kertas sebelum mengulang hasil yang belum pasti.'
            : 'Catatan lama dan yang sudah diperiksa. Tidak dikirim ulang secara otomatis; data pesanan tetap tersimpan.'}
        </p>
      </div>
      <p role="status" className="muted">{actionStatus}</p>
      <ErrorLine error={actionError || error} />
      {!data && !error ? (
        <p className="muted" role="status">
          Memuat catatan cetak…
        </p>
      ) : null}
      {data && jobs.length === 0 ? (
        <div className="printerIssueEmpty">
          <StatusIcon tone="success" />
          <strong>
            {scope === 'active'
              ? 'Semua cetakan sudah ditangani'
              : 'Belum ada riwayat'}
          </strong>
          <p>
            {scope === 'active'
              ? 'Semua beres, kamu bisa lanjut ke transaksi berikutnya.'
              : 'Catatan yang sudah dicek akan tampil di sini.'}
          </p>
        </div>
      ) : null}
      <ul className="printerIssueList">
        {jobs.map((job) => {
          const legacy = stations && job.target === 'staff';
          const uncertain = job.delivery_state === 'unknown';
          return (
            <li key={job.id}>
              <div className="printerIssueRow">
                <div className="printerIssueIdentity">
                  <strong>{orderLabel(job)}</strong>
                  <small>
                    {printTargetLabels[job.target as PrintTarget] ??
                      'Tiket produksi'}{' '}
                    · {date(job.created_at)}
                  </small>
                  <span
                    className={`printerIssueState ${scope === 'active' && uncertain ? 'uncertain' : ''}`}
                  >
                    {job.reviewed_at
                      ? 'Sudah diperiksa'
                      : scope === 'history'
                        ? legacy
                          ? 'Tiket gabungan lama'
                          : 'Antrean sebelum pembaruan'
                        : uncertain
                          ? 'Hasil belum pasti'
                          : 'Belum terkirim'}
                  </span>
                </div>
                <div className="printerIssueActions">
                  {legacy ? (
                    <small>Cetak ulang dari Pesanan → Bar / Dapur</small>
                  ) : (
                    <Button
                      variant="secondary"
                      type="button"
                      disabled={!!busy}
                      onClick={() =>
                        uncertain ? setChecking(job.id) : void act(job, 'retry')
                      }
                    >
                      {busy === job.id ? 'Memproses…' : 'Coba lagi'}
                    </Button>
                  )}
                  {!job.reviewed_at ? (
                    <button
                      type="button"
                      className="textButton"
                      disabled={!!busy}
                      onClick={() => void act(job, 'review')}
                    >
                      Sudah diperiksa
                    </button>
                  ) : null}
                </div>
              </div>
              {checking === job.id ? (
                <div className="printerRetryCheck">
                  <p>
                    Sebagian atau seluruh struk mungkin sudah keluar. Cetak
                    ulang hanya jika kertas belum lengkap.
                  </p>
                  <div>
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() => setChecking('')}
                    >
                      Batal
                    </button>
                    <Button
                      type="button"
                      disabled={!!busy}
                      onClick={() => void act(job, 'retry', true)}
                    >
                      Sudah dicek, cetak ulang
                    </Button>
                  </div>
                </div>
              ) : null}
              {scope === 'active' && job.last_error ? (
                <details className="printerErrorDetail">
                  <summary>Detail gangguan</summary>
                  <p>{job.last_error}</p>
                </details>
              ) : null}
            </li>
          );
        })}
      </ul>
      {data && data.total > 0 ? (
        <div className="printerIssuePagination">
          <small>
            {(page - 1) * 8 + 1}–{Math.min(page * 8, data.total)} dari{' '}
            {data.total} catatan
          </small>
          <div>
            <button
              type="button"
              disabled={page === 1 || !!busy}
              onClick={() => setPage(page - 1)}
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={!data.hasMore || !!busy}
              onClick={() => setPage(page + 1)}
            >
              Berikutnya
            </button>
          </div>
        </div>
      ) : null}
      <p className="footnote">
        “Sudah diperiksa” memindahkan catatan ke riwayat tanpa mencetak atau
        mengubah pembayaran.
      </p>
    </Modal>
  );
}
