'use client';
import { useState, useEffect, useCallback } from 'react';
import { Modal } from './components';
import { api, date, rupiah, type Row } from './lib';
import { useNativeOffline } from './native-offline';
import { printTargetLabels, type PrintTarget } from '@pos/contracts';
export function OfflineStatusControl() {
  const status = useNativeOffline();
  const [open, setOpen] = useState(false),
    [data, setData] = useState<Row | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      setData(await api('/offline/status'));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    if (open) void load();
  }, [
    open,
    status.pending,
    status.review,
    status.printIssues,
    status.ready,
    load,
  ]);
  if (!status.supported) return null;
  const issues = status.review + status.printIssues + (status.blocked ? 1 : 0);
  return (
    <>
      <button
        type="button"
        className={`connection ${issues ? 'attention' : !status.online ? 'offline' : status.pending ? 'pending' : ''}`}
        onClick={() => {
          setOpen(true);
        }}
        aria-label="Lihat status data dan cetak tablet"
      >
        <i aria-hidden="true" />
        {!status.ready
          ? 'Offline belum siap'
          : issues
            ? 'Perlu diperiksa'
            : !status.online
              ? 'Mode offline'
              : status.pending
                ? `${status.pending} menunggu sinkronisasi`
                : 'Tersinkron'}
      </button>
      {open && (
        <Modal title="Data tablet" onClose={() => setOpen(false)}>
          <p>
            {!status.ready
              ? 'Hubungkan tablet untuk menyimpan menu dan menyiapkan transaksi offline.'
              : status.online
                ? 'Tablet terhubung ke server.'
                : 'Operasional tunai berjalan dari data yang tersimpan di tablet.'}
          </p>
          <p>
            {status.pending
              ? `${status.pending} operasi belum tersinkron. Uang yang sudah diterima tetap tercatat di tablet.`
              : 'Tidak ada transaksi yang menunggu sinkronisasi.'}
          </p>
          {status.blocked && (
            <p role="alert">
              Pembayaran sebelumnya perlu dipastikan sebelum melanjutkan.{' '}
              {status.message}
            </p>
          )}
          {(data?.pending ?? []).slice(0, 5).map((entry: Row) => (
            <div className="offlineStatusRow" key={entry.id}>
              <strong>{entry.label}</strong>
              <span>
                {date(entry.at)}
                {entry.total !== undefined ? ` · ${rupiah(entry.total)}` : ''}
              </span>
              {entry.error && <p role="alert">{entry.error}</p>}
            </div>
          ))}
          {data?.pending?.length > 5 && (
            <p>{data!.pending.length - 5} operasi lainnya tetap tersimpan.</p>
          )}
          {status.printIssues > 0 && (
            <>
              <h3>Cetak perlu diperiksa</h3>
              <p>
                Periksa hasil kertas. Cetak ulang tersedia dari Pesanan; pilih
                struk pelanggan, tiket bar, atau tiket dapur.
              </p>
              {Object.entries(
                (data?.prints ?? []).reduce(
                  (groups: Record<string, Row[]>, job: Row) => {
                    const message = job.error || 'Menunggu printer.';
                    (groups[message] ??= []).push(job);
                    return groups;
                  },
                  {},
                ),
              )
                .slice(0, 3)
                .map(([message, jobs]) => (
                  <div className="offlineStatusRow" key={message}>
                    <strong>
                      {[
                        ...new Set(
                          (jobs as Row[]).map(
                            (job) =>
                              printTargetLabels[job.target as PrintTarget],
                          ),
                        ),
                      ].join(' · ')}
                    </strong>
                    <p>
                      {message} ({(jobs as Row[]).length} dokumen)
                    </p>
                  </div>
                ))}
            </>
          )}
          {!status.ready && status.message && (
            <p role="alert">{status.message}</p>
          )}
          {data?.canConfigurePrinter && (
            <button
              type="button"
              onClick={() => window.__halmitOpenPrinterSettings?.()}
            >
              Atur printer tablet
            </button>
          )}
          {error && <p role="alert">{error}</p>}
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api('/offline/retry', 'POST', {});
                await load();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Memeriksa…' : 'Coba sinkronkan'}
          </button>
        </Modal>
      )}
    </>
  );
}
