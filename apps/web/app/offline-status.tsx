'use client';
import { useState, useEffect, useCallback } from 'react';
import { Modal } from './components';
import { api, date, rupiah, type Row } from './lib';
import { useNativeOffline } from './native-offline';
import { printTargetLabels, type PrintTarget } from '@pos/contracts';
import { Illustration } from './ui-illustration';
import { useFeedback } from './feedback';
import { Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/design-system/button';

export function OfflineStatusControl({
  network,
}: { network?: { text: string; className: string; detail: string } } = {}) {
  const status = useNativeOffline();
  const { confirm, notify } = useFeedback();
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
  const deviceAction = async (path: string) => {
    setBusy(true);
    setError('');
    try {
      const result = await api(path, 'POST', {});
      await load();
      return result;
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  };
  const released = status.released || data?.released;
  const releasing = status.releasing || data?.releasing;
  const issues = status.review + status.printIssues + (status.blocked ? 1 : 0);
  const connection =
    network ??
    (status.online
      ? {
          text: 'Online',
          className: '',
          detail: 'Perangkat terhubung ke server.',
        }
      : {
          text: 'Offline',
          className: 'offline',
          detail: 'Perangkat tidak tersambung ke internet.',
        });
  return (
    <>
      <button
        type="button"
        className={`connection topbarIconOnlyBtn ${connection.className}${issues > 0 || status.pending > 0 ? ' attention' : ''}`}
        onClick={() => setOpen(true)}
        aria-label={`Jaringan ${connection.text}. Lihat status data perangkat${issues > 0 || status.pending > 0 ? '. Ada data yang perlu diperiksa' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={`${connection.text} · ${connection.detail}`}
      >
        {connection.className === 'offline' ? (
          <WifiOff size={18} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Wifi size={18} strokeWidth={1.75} aria-hidden="true" />
        )}
        <span className="topbarIconStatusDot" aria-hidden="true" />
        <span className="srOnly" aria-live="polite">{connection.text}</span>
      </button>
      {open && (
        <Modal
          title="Data perangkat"
          onClose={() => setOpen(false)}
          className="connectionModal"
        >
          <div className="connectionModalBody">
            <div className="connectionIllustrationWrap">
              <Illustration kind="connection" />
            </div>

            <div
              className={`connectionStatusCard ${issues || !status.ready ? 'attention' : !status.online ? 'offline' : status.pending ? 'pending' : 'online'}`}
            >
              <div className="connectionStatusHeader">
                <span className="statusDot" aria-hidden="true" />
                <strong>
                  {!status.ready
                    ? released
                      ? 'Offline Dilepas'
                      : 'Offline Belum Siap'
                    : issues
                      ? 'Perlu Pemeriksaan'
                      : !status.online
                        ? 'Mode Offline Aktif'
                        : status.pending
                          ? `${status.pending} Menunggu Sinkronisasi`
                          : 'Offline Siap'}
                </strong>
              </div>
              <p className="connectionStatusDesc">
                {!status.ready
                  ? released
                    ? 'Perangkat ini tetap bisa digunakan saat online. Untuk mengaktifkan offline kembali, pilih Hubungkan offline.'
                    : status.message ||
                      'Hubungkan internet dan pilih Coba sinkronkan untuk menyiapkan data offline.'
                  : !status.online
                     ? 'Pembayaran yang dicatat di tablet tersimpan sampai koneksi kembali.'
                    : status.pending
                      ? `${status.pending} transaksi lokal belum tersinkron. Uang yang diterima kasir tetap tercatat aman.`
                      : 'Data untuk penggunaan offline sudah tersimpan di perangkat ini.'}
              </p>
            </div>

            <div className="connectionMetaGrid">
              <div className="connectionMetaItem">
                <span className="connectionMetaLabel">Jaringan</span>
                <strong
                  className={`connectionMetaVal ${status.online ? 'valOnline' : 'valOffline'}`}
                >
                  {connection.text}
                </strong>
              </div>
              <div className="connectionMetaItem">
                <span className="connectionMetaLabel">Antrean Data</span>
                <strong className="connectionMetaVal">
                  {status.review > 0
                    ? `${status.review} perlu ditinjau`
                    : status.pending > 0
                      ? `${status.pending} transaksi`
                      : 'Tersinkron'}
                </strong>
              </div>
            </div>

            {status.blocked && (
              <div className="connectionAlert" role="alert">
                <strong>
                  {releasing
                    ? 'Pelepasan Belum Selesai'
                    : 'Pembayaran Perlu Dipastikan'}
                </strong>
                <p>{status.message}</p>
              </div>
            )}

            {Boolean(data?.pending?.length) && (
              <div className="connectionPendingSection">
                <h4 className="connectionSectionTitle">
                  {status.review ? 'Transaksi yang perlu ditinjau' : 'Transaksi menunggu sinkronisasi'}
                </h4>
                <div className="connectionPendingList">
                  {data!.pending.slice(0, 5).map((entry: Row) => (
                    <div className="offlineStatusRow" key={entry.id}>
                      <div className="offlineStatusRowHeader">
                        <strong>{entry.label}</strong>
                        {entry.total !== undefined && (
                          <span className="offlineStatusRowAmount">
                            {rupiah(entry.total)}
                          </span>
                        )}
                      </div>
                      <span className="offlineStatusRowTime">
                        {date(entry.at)}
                      </span>
                      {entry.error && (
                        <p role="alert" className="offlineStatusRowError">
                          {entry.error}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {data!.pending.length > 5 && (
                  <p className="connectionMoreHint">
                    +{data!.pending.length - 5} operasi lainnya tetap aman
                    tersimpan di tablet.
                  </p>
                )}
              </div>
            )}

            {status.printIssues > 0 && (
              <div className="connectionPrintSection">
                <h4 className="connectionSectionTitle">
                  Cetak Perlu Diperiksa
                </h4>
                <p className="connectionSectionSub">
                  Periksa hasil kertas printer. Cetak ulang tersedia dari menu
                  Pesanan.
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
              </div>
            )}

            {status.ready && !status.blocked && status.message && (
              <div className="connectionAlert" role="alert">
                <p>{status.message}</p>
              </div>
            )}

            {error && error !== status.message && (
              <div className="connectionErrorAlert" role="alert">
                <p>{error}</p>
              </div>
            )}

            <div className="connectionModalActions">
              {data?.canConfigurePrinter && (
                <Button
                  variant="secondary"
                  className="connectionActionBtn"
                  type="button"
                  onClick={() => window.__posmivoOpenPrinterSettings?.()}
                >
                  Atur printer tablet
                </Button>
              )}
              {data?.offlineDeviceControls &&
                data.canManageOffline &&
                (status.ready || releasing) && (
                  <Button
                    variant="secondary"
                    className="connectionActionBtn"
                    type="button"
                    disabled={busy || !status.online}
                    onClick={() => {
                      if (releasing) {
                        void deviceAction('/offline/disconnect').catch(
                          () => {},
                        );
                        return;
                      }
                      confirm({
                        title: 'Lepaskan offline perangkat ini?',
                        description:
                          'Semua transaksi harus tersinkron dan cetakan selesai. Setelah dilepas, perangkat ini hanya bisa digunakan saat online. Perangkat baru dapat dihubungkan dari menu Data perangkat.',
                        actionLabel: 'Lepaskan offline',
                        successMessage: 'Offline perangkat ini sudah dilepas.',
                        action: () => deviceAction('/offline/disconnect'),
                      });
                    }}
                  >
                    {releasing
                      ? 'Selesaikan pelepasan offline'
                      : 'Lepaskan offline'}
                  </Button>
                )}
              {data?.offlineDeviceControls &&
                data.canManageOffline &&
                !status.ready &&
                !releasing && (
                  <Button
                    className="connectionActionBtn"
                    type="button"
                    disabled={busy || !status.online}
                    onClick={async () => {
                      try {
                        const result = await deviceAction('/offline/connect');
                        if (!result?.ready)
                          throw new Error(
                            'Penyiapan offline belum selesai. Coba hubungkan kembali.',
                          );
                        notify(
                          'Perangkat ini siap digunakan saat internet terputus.',
                          'success',
                          undefined,
                          { title: 'Offline siap' },
                        );
                      } catch (e) {
                        const message = (e as Error).message;
                        notify(
                          message.includes('terikat ke tablet')
                            ? 'Outlet masih terhubung ke perangkat lain. Di perangkat lama, buka Data perangkat, sinkronkan data, lalu pilih Lepaskan offline. Setelah itu hubungkan perangkat ini kembali.'
                            : message,
                          'error',
                          undefined,
                          { title: 'Offline belum terhubung' },
                        );
                      }
                    }}
                  >
                    {busy ? 'Menyiapkan…' : 'Hubungkan offline'}
                  </Button>
                )}
              {!released && !releasing && (
                <Button
                  variant={data?.offlineDeviceControls && data.canManageOffline && !status.ready ? 'secondary' : 'primary'}
                  className="connectionActionBtn"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const result = await api('/offline/retry', 'POST', {});
                      await load();
                      if (result?.pending?.some((entry: Row) => entry.status === 'review'))
                        setError('Transaksi belum terkirim. Periksa alasan di atas dan hubungi pengelola jika masalah berulang.');
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy ? 'Memeriksa…' : 'Coba sinkronkan'}
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
