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
import { CalendarDays, Clock3 } from 'lucide-react';

const clockZone = 'Asia/Jakarta';

export function TopbarClock() {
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
  return (
    <>
      <time className="topbarPill topbarDate" dateTime={now.toISOString()}>
        <span className="topbarPillLabel">Tanggal:</span>
        {day}
        <CalendarDays aria-hidden="true" />
      </time>
      <time className="topbarPill topbarTime" dateTime={now.toISOString()}>
        <span className="topbarPillLabel">Jam:</span>
        {time}
        <Clock3 aria-hidden="true" />
      </time>
    </>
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
  if (nativeOffline.supported) return <OfflineStatusControl />;
  const presentation = connectionPresentation(online, server, queue);
  const last = server.lastSuccess
    ? ` Pemeriksaan berhasil terakhir ${new Date(server.lastSuccess).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}.`
    : '';
  return (
    <span
      className={`connection ${presentation.className}`}
      role="status"
      aria-label={presentation.detail}
      title={presentation.detail + last}
    >
      <i aria-hidden="true" />
      {presentation.text}
    </span>
  );
}
