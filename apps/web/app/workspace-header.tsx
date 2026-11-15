'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { OfflineStatusControl } from './offline-status';
import { useNativeOffline } from './native-offline';
import { Modal } from './components';
import {
  beginServerRequest,
  finishServerRequest,
  markServerChecking,
  serverSnapshot,
  initialServerSnapshot,
  subscribeServer,
  connectionPresentation,
} from './server-connection';
import type { OfflineQueueSummary } from './offline-queue';
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  Download,
  Wifi,
  WifiOff,
} from 'lucide-react';

const clockZone = 'Asia/Jakarta';

export function TopbarClock({
  showTime = true,
  withSeparator = false,
  iconPosition = 'right',
}: {
  showTime?: boolean;
  withSeparator?: boolean;
  iconPosition?: 'left' | 'right';
} = {}) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const current = new Date();
      setNow(current);
      timer = window.setTimeout(tick, 60_000 - (current.getTime() % 60_000));
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);
  if (!now) return null;
  const day = now.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: clockZone,
  });
  const time = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: clockZone,
  });
  const iconLeft = iconPosition === 'left';
  return (
    <>
      <time
        className={`topbarPill topbarDate${iconLeft ? ' iconLeft' : ''}`}
        dateTime={now.toISOString()}
        aria-label={`Tanggal: ${day}`}
      >
        {iconLeft && (
          <span className="topbarPillIcon" aria-hidden="true">
            <CalendarDays />
          </span>
        )}
        <span>{day}</span>
        {!iconLeft && (
          <span className="topbarPillIcon" aria-hidden="true">
            <CalendarDays />
          </span>
        )}
      </time>
      {showTime && withSeparator && (
        <span className="topbarClockDivider" aria-hidden="true">
          –
        </span>
      )}
      {showTime && (
        <time
          className={`topbarPill topbarTime${iconLeft ? ' iconLeft' : ''}`}
          dateTime={now.toISOString()}
          aria-label={`Jam: ${time}`}
        >
          {iconLeft && (
            <span className="topbarPillIcon" aria-hidden="true">
              <Clock3 />
            </span>
          )}
          <span>{time}</span>
          {!iconLeft && (
            <span className="topbarPillIcon" aria-hidden="true">
              <Clock3 />
            </span>
          )}
        </time>
      )}
    </>
  );
}

/** Mengunduh data tabel atau ringkasan sebagai berkas CSV UTF-8. */
export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>,
) {
  const escape = (cell: string | number) => {
    const text = String(cell ?? '');
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [headers, ...rows].map((row) => row.map(escape).join(','));
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Mengembalikan elemen portal aksi kontekstual di top bar saat shell aktif. */
export function useTopbarActions() {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setTarget(document.getElementById('topbar-actions'));
  }, []);
  return target;
}

/** Tombol ekspor CSV kontekstual untuk area konten halaman. */
export function TopbarDownloadButton({
  label = 'Unduh',
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="topbarPill topbarDownloadButton"
      onClick={onClick}
    >
      <span>{label}</span>
      <span className="topbarDownloadIcon" aria-hidden="true">
        <Download size={15} strokeWidth={2} />
      </span>
    </button>
  );
}

export function AccountControl({
  name,
  role,
  outlet,
  onSignOut,
}: {
  name: string;
  role: string;
  outlet: string;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return (
    <>
      <button
        className="accountControl"
        type="button"
        aria-label={`Akun aktif: ${name}, ${role}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className="accountInitial" aria-hidden="true">
          {initials}
        </span>
        <span className="accountIdentity">
          <strong>{name.trim().split(/\s+/)[0] || name}</strong>{' '}
          <small>{role}</small>
        </span>
      </button>
      {open && (
        <Modal
          title="Akun aktif"
          className="accountDialog"
          onClose={() => setOpen(false)}
        >
          <dl className="accountDetails">
            <div>
              <dt>Nama</dt>
              <dd>{name}</dd>
            </div>
            <div>
              <dt>Peran</dt>
              <dd>{role}</dd>
            </div>
            <div>
              <dt>Outlet</dt>
              <dd>{outlet}</dd>
            </div>
          </dl>
          <div className="accountActions">
            <button
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
            >
              Keluar
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function ConnectionStatus({
  online,
  queue,
}: {
  online: boolean;
  queue: OfflineQueueSummary;
}) {
  const nativeOffline = useNativeOffline();
  const [open, setOpen] = useState(false);
  const server = useSyncExternalStore(
    subscribeServer,
    serverSnapshot,
    initialServerSnapshot,
  );
  useEffect(() => {
    let stopped = false;
    let controller: AbortController | null = null;
    const probe = async (force = false) => {
      if (
        stopped ||
        controller ||
        !navigator.onLine ||
        document.visibilityState !== 'visible'
      )
        return;
      const current = serverSnapshot();
      const age =
        Date.now() -
        (current.state === 'connected'
          ? current.lastSuccess
          : current.lastAttempt);
      // Regular operational requests already confirm reachability. Probe only
      // idle/stale or failed connections, once for the shell, not once per page.
      if (!force && age < (current.state === 'connected' ? 45_000 : 15_000))
        return;
      controller = new AbortController();
      const request = beginServerRequest();
      if (force) markServerChecking(request);
      const timeout = window.setTimeout(() => controller?.abort(), 5000);
      try {
        const response = await fetch('/api/ready', {
          cache: 'no-store',
          signal: controller.signal,
        });
        const result = await response.json();
        if (!stopped)
          finishServerRequest(
            request,
            response.ok && result.status === 'ready',
          );
      } catch {
        if (!stopped) finishServerRequest(request, false);
      } finally {
        window.clearTimeout(timeout);
        controller = null;
      }
    };
    const resume = () => {
      void probe();
    };
    const reconnected = () => {
      void probe(true);
    };
    const timer = window.setInterval(resume, 15_000);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('online', reconnected);
    resume();
    return () => {
      stopped = true;
      controller?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', reconnected);
    };
  }, []);
  const presentation = connectionPresentation(online, server, queue);
  const last = server.lastSuccess
    ? ` Pemeriksaan berhasil terakhir ${new Date(server.lastSuccess).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}.`
    : '';
  const reachable =
    online && (!nativeOffline.supported || nativeOffline.online);
  const network = !reachable
    ? {
        text: 'Offline',
        className: 'offline',
        detail: 'Perangkat tidak tersambung ke internet.',
      }
    : server.state === 'checking'
      ? {
          text: 'Menghubungkan…',
          className: 'pending',
          detail: 'Sedang memeriksa koneksi ke server.',
        }
      : server.state === 'unavailable'
        ? {
            text: 'Server terputus',
            className: 'offline',
            detail: 'Jaringan tersedia, tetapi server belum dapat dihubungi.',
          }
        : {
            text: 'Online',
            className: '',
            detail: 'Perangkat terhubung ke server.',
          };
  if (nativeOffline.supported)
    return <OfflineStatusControl network={network} />;
  return (
    <>
      <button
        type="button"
        className={`connection ${network.className}`}
        onClick={() => setOpen(true)}
        aria-label={`Jaringan ${network.text}. Lihat detail koneksi${queue.total > 0 ? '. Ada data yang perlu diperiksa' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={network.detail + last}
      >
        {reachable && server.state !== 'unavailable' ? (
          <Wifi size={18} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <WifiOff size={18} strokeWidth={1.75} aria-hidden="true" />
        )}
        <span aria-live="polite">{network.text}</span>
        {queue.total > 0 && <AlertCircle size={16} aria-hidden="true" />}
      </button>
      {open && (
        <Modal
          title="Koneksi perangkat"
          onClose={() => setOpen(false)}
          className="connectionModal"
        >
          <p role="status">{network.detail}</p>
          <dl className="accountDetails">
            <div>
              <dt>Jaringan</dt>
              <dd>{network.text}</dd>
            </div>
            <div>
              <dt>Sinkronisasi</dt>
              <dd>{presentation.detail}</dd>
            </div>
            <div>
              <dt>Pesanan menunggu</dt>
              <dd>{queue.pending}</dd>
            </div>
            <div>
              <dt>Perlu ditinjau</dt>
              <dd>{queue.failed + queue.conflict}</dd>
            </div>
          </dl>
          {last && <p className="muted">{last.trim()}</p>}
        </Modal>
      )}
    </>
  );
}
