'use client';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { OfflineStatusControl } from './offline-status';
import { useNativeOffline } from './native-offline';
import { Modal } from './components';
import { MobileBottomSheet } from './mobile-primitives';
import {
  beginServerRequest,
  finishServerRequest,
  markServerChecking,
  serverSnapshot,
  initialServerSnapshot,
  subscribeServer,
  connectionPresentation,
} from './server-connection';
import { probeServerHealth } from './pwa-lifecycle';
import type { OfflineQueueSummary } from './offline-queue';
import {
  CalendarDays,
  ChevronsUpDown,
  Clock3,
  Download,
  Gauge,
  Loader2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Button } from '@/components/design-system/button';

const clockZone = 'Asia/Jakarta';

export function TopbarClock({
  plain = false,
  showTime = true,
  withSeparator = false,
  iconPosition = 'right',
}: {
  plain?: boolean;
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
  if (plain) return <time dateTime={now.toISOString()}>{day}</time>;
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
  email,
  phone,
  avatarUrl,
  onSignOut,
  onProfileSaved,
  onHelp,
  packageSummary,
  inline = false,
}: {
  inline?: boolean;
  name: string;
  role: string;
  outlet: string;
  email?: string | null;
  phone?: string | null;
  avatarUrl?: string;
  onSignOut: () => void;
  onProfileSaved?: () => void | Promise<void>;
  onHelp?: () => void;
  packageSummary?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ displayName: name, email: email ?? '', phone: phone ?? '' });
  const [photo, setPhoto] = useState(avatarUrl ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) {
      setForm({ displayName: name, email: email ?? '', phone: phone ?? '' });
      setPhoto(avatarUrl ?? '');
    }
  }, [avatarUrl, editing, email, name, open, phone]);

  async function pickPhoto(file: File) {
    setError('');
    try {
      const { compressImageFile } = await import('./image-upload');
      const result = await compressImageFile(file, 'logo');
      setPhoto(result.dataUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memproses foto.');
    }
  }

  async function save() {
    const nextDisplayName = form.displayName.trim();
    const nextPhone = form.phone.trim();
    const nextEmail = form.email.trim();
    if (!nextDisplayName) {
      setError('Nama jangan sampai kosong, ya.');
      return;
    }
    if (!nextPhone && !nextEmail) {
      setError('Sisakan minimal satu nomor WhatsApp atau email agar kamu tetap bisa masuk.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { api } = await import('./lib');
      await api('/auth/me', 'PUT', {
        displayName: nextDisplayName,
        email: nextEmail || null,
        phone: nextPhone || null,
        avatarUrl: photo,
      });
      await onProfileSaved?.();
      setEditing(false);
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan profil.');
    } finally {
      setBusy(false);
    }
  }
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  const firstName = name.trim().split(/\s+/)[0] || name;
  const triggerName =
    firstName.toLowerCase() === role.trim().toLowerCase()
      ? name.trim()
      : firstName;
  const trigger = (
      <button
        className="accountControl"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className="accountInitial">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" />
          ) : (
            initials
          )}
        </span>
        <span className="accountIdentity">
          <strong>{triggerName}</strong>{' '}
          <small>{role}</small>
        </span>
        <span className="sr-only">Akun aktif: {name}</span>
        <ChevronsUpDown
          className="accountChevron"
          size={16}
          strokeWidth={1.9}
          aria-hidden="true"
        />
      </button>
  );
  const profile = (
    <>
          {editing ? (
            <form
              className="accountProfileForm"
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <label className="field">
                <span>Foto profil (opsional)</span>
                <span className="accountProfilePhoto">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="" />
                  ) : (
                    <span aria-hidden="true">{initials}</span>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void pickPhoto(file);
                    }}
                  />
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => fileRef.current?.click()}
                  >
                    {photo ? 'Ganti foto' : 'Pilih foto'}
                  </Button>
                  {photo && (
                    <button
                      type="button"
                      className="ghostAction"
                      onClick={() => setPhoto('')}
                    >
                      Hapus
                    </button>
                  )}
                </span>
              </label>
              <label className="field">
                <span>Nama</span>
                <input
                  value={form.displayName}
                  maxLength={120}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, displayName: e.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>Nomor WhatsApp untuk login</span>
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="0812 3456 7890"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
                <small className="muted">
                  {phone
                    ? 'Dipakai untuk masuk dan pemberitahuan upgrade Pro lewat WhatsApp.'
                    : 'Opsional untuk akun lama. Jika diisi, kamu juga bisa masuk dan menerima info upgrade lewat WhatsApp.'}
                </small>
              </label>
              <label className="field">
                <span>Email (opsional)</span>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="Opsional, hanya untuk informasi profil"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                />
                <small className="muted">
                  {phone || form.phone.trim()
                    ? 'Opsional, hanya untuk informasi profil.'
                    : 'Saat ini dipakai untuk masuk karena nomor WhatsApp belum diisi.'}
                </small>
              </label>
              {error && (
                <p className="errorLine" role="alert">
                  {error}
                </p>
              )}
              <div className="accountActions">
                <Button type="submit" disabled={busy}>
                  {busy ? 'Menyimpan…' : 'Simpan'}
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditing(false);
                    setError('');
                    setForm({ displayName: name, email: email ?? '', phone: phone ?? '' });
                    setPhoto(avatarUrl ?? '');
                  }}
                >
                  Batal
                </Button>
              </div>
            </form>
          ) : (
            <>
              <dl className="accountDetails">
                <div>
                  <dt>Nama</dt>
                  <dd>{name}</dd>
                </div>
                <div>
                  <dt>Nomor WhatsApp (login)</dt>
                  <dd>{phone || 'Belum diisi'}</dd>
                </div>
                <div>
                  <dt>Email (opsional)</dt>
                  <dd>{email || 'Belum diisi'}</dd>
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
              {packageSummary}
              <div className="accountActions">
                {onHelp && (
                  <Button variant="secondary" type="button" onClick={() => { setOpen(false); onHelp(); }}>
                    Bantuan
                  </Button>
                )}
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    setError('');
                    setForm({ displayName: name, email: email ?? '', phone: phone ?? '' });
                    setPhoto(avatarUrl ?? '');
                    setEditing(true);
                  }}
                >
                  Ubah profil
                </Button>
                <Button
                  variant="secondary"
                  type="submit"
                  onClick={() => {
                    setOpen(false);
                    onSignOut();
                  }}
                >
                  Keluar
                </Button>
              </div>
            </>
          )}
    </>
  );
  if (inline) return <section className="panel p-4" aria-label="Profil akun">{profile}</section>;
  return (
    <>
      {trigger}
      {open && (
        <Modal title="Akun aktif" className="accountDialog" onClose={() => setOpen(false)}>
          {profile}
        </Modal>
      )}
    </>
  );
}

export function ConnectionStatus({
  online,
  queue,
  externalOpen,
  onExternalOpenChange,
}: {
  online: boolean;
  queue: OfflineQueueSummary;
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
}) {
  const nativeOffline = useNativeOffline();
  const [localOpen, setLocalOpen] = useState(false);
  const open = externalOpen ?? localOpen;
  const setOpen = onExternalOpenChange ?? setLocalOpen;
  const connectionWrapRef = useRef<HTMLDivElement>(null);
  const connectionTriggerRef = useRef<HTMLButtonElement>(null);

  /* Panel popover koneksi: tutup saat klik di luar atau Escape */
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        connectionWrapRef.current &&
        !connectionWrapRef.current.contains(event.target as Node)
      ) {
        if (externalOpen !== undefined) {
          onExternalOpenChange?.(false);
        } else {
          setLocalOpen(false);
        }
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (externalOpen !== undefined) {
          onExternalOpenChange?.(false);
        } else {
          setLocalOpen(false);
        }
        connectionTriggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, externalOpen, onExternalOpenChange]);
  const server = useSyncExternalStore(
    subscribeServer,
    serverSnapshot,
    initialServerSnapshot,
  );
  useEffect(() => {
    let stopped = false;
    let inFlight = false;
    const probe = async (force = false) => {
      if (
        stopped ||
        inFlight ||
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
      // idle/stale or failed connections, shared across the app shell.
      if (!force && age < (current.state === 'connected' ? 45_000 : 15_000))
        return;
      inFlight = true;
      try {
        await probeServerHealth(force);
      } finally {
        inFlight = false;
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
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', reconnected);
    };
  }, []);
  const [speed, setSpeed] = useState<{
    state: 'idle' | 'running' | 'done' | 'failed';
    ms: number;
  }>({ state: 'idle', ms: 0 });
  // Round-trip to the readiness endpoint; also refreshes the shared server state.
  const runNetworkTest = async () => {
    setSpeed({ state: 'running', ms: 0 });
    const request = beginServerRequest();
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const started = performance.now();
    try {
      const response = await fetch('/api/ready', {
        cache: 'no-store',
        signal: controller.signal,
      });
      const ok = response.ok && (await response.json()).status === 'ready';
      finishServerRequest(request, ok);
      setSpeed({
        state: ok ? 'done' : 'failed',
        ms: Math.round(performance.now() - started),
      });
    } catch {
      finishServerRequest(request, false);
      setSpeed({ state: 'failed', ms: 0 });
    } finally {
      window.clearTimeout(timeout);
    }
  };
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
    <div className="topbarPopoverWrap connectionWrap" ref={connectionWrapRef}>
      <button
        ref={connectionTriggerRef}
        type="button"
        className={`connection topbarIconOnlyBtn ${network.className}`}
        onClick={() => setOpen(!open)}
        aria-label={`Jaringan ${network.text}. Lihat detail koneksi${queue.total > 0 ? '. Ada data yang perlu diperiksa' : ''}`}
        aria-haspopup="true"
        aria-expanded={open}
        title={`${network.text} · ${network.detail}${last}`}
      >
        {reachable && server.state !== 'unavailable' ? (
          <Wifi size={18} strokeWidth={1.85} aria-hidden="true" />
        ) : (
          <WifiOff size={18} strokeWidth={1.85} aria-hidden="true" />
        )}
        <span className="srOnly" aria-live="polite">{network.text}</span>
      </button>
      {open && (
        <div className="topbarPopover" role="region" aria-label="Data perangkat ini">
          <header className="topbarPopoverHeader">
            <h2>Data perangkat ini</h2>
            <button
              type="button"
              className="topbarPopoverClose"
              aria-label="Tutup panel koneksi"
              onClick={() => {
                setOpen(false);
                connectionTriggerRef.current?.focus();
              }}
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </header>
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
          <section className="networkTest" aria-live="polite">
            <span
              className={`networkTestGauge ${speed.state}`}
              aria-hidden="true"
            >
              {speed.state === 'running' ? (
                <Loader2 size={22} strokeWidth={1.85} />
              ) : (
                <Gauge size={22} strokeWidth={1.85} />
              )}
            </span>
            <span className="networkTestCopy">
              <small>Tes jaringan</small>
              <strong>
                {speed.state === 'running'
                  ? 'Mengukur…'
                  : speed.state === 'done'
                    ? `${speed.ms} ms · ${speed.ms < 300 ? 'Cepat' : speed.ms < 1000 ? 'Normal' : 'Lambat'}`
                    : speed.state === 'failed'
                      ? 'Server tidak menjawab'
                      : 'Ukur respons server'}
              </strong>
            </span>
            <button
              type="button"
              className="networkTestBtn"
              disabled={speed.state === 'running'}
              onClick={() => void runNetworkTest()}
            >
              {speed.state === 'idle' ? 'Tes' : 'Ulangi'}
            </button>
          </section>
          {last && <p className="muted">{last.trim()}</p>}
        </div>
      )}
    </div>
  );
}

/** Mobile bottom sheet for connection & server readiness (mounted outside hidden desktop/tablet topbar). */
export function ConnectionInfoSheet({
  open,
  onClose,
  online,
  queue,
}: {
  open: boolean;
  onClose: () => void;
  online: boolean;
  queue: OfflineQueueSummary;
}) {
  const nativeOffline = useNativeOffline();
  const server = useSyncExternalStore(
    subscribeServer,
    serverSnapshot,
    initialServerSnapshot,
  );
  const [speed, setSpeed] = useState<{
    state: 'idle' | 'running' | 'done' | 'failed';
    ms: number;
  }>({ state: 'idle', ms: 0 });

  const runNetworkTest = async () => {
    setSpeed({ state: 'running', ms: 0 });
    const request = beginServerRequest();
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const started = performance.now();
    try {
      const response = await fetch('/api/ready', {
        cache: 'no-store',
        signal: controller.signal,
      });
      const ok = response.ok && (await response.json()).status === 'ready';
      finishServerRequest(request, ok);
      setSpeed({
        state: ok ? 'done' : 'failed',
        ms: Math.round(performance.now() - started),
      });
    } catch {
      finishServerRequest(request, false);
      setSpeed({ state: 'failed', ms: 0 });
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const presentation = connectionPresentation(online, server, queue);
  const last = server.lastSuccess
    ? `Pemeriksaan berhasil terakhir ${new Date(server.lastSuccess).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}.`
    : '';
  const reachable = online && (!nativeOffline.supported || nativeOffline.online);
  const network = !reachable
    ? {
        text: 'Offline',
        detail: 'Perangkat tidak tersambung ke internet.',
      }
    : server.state === 'checking'
      ? {
          text: 'Menghubungkan…',
          detail: 'Sedang memeriksa koneksi ke server.',
        }
      : server.state === 'unavailable'
        ? {
            text: 'Server terputus',
            detail: 'Jaringan tersedia, tetapi server belum dapat dihubungi.',
          }
        : {
            text: 'Online',
            detail: 'Perangkat terhubung ke server.',
          };

  return (
    <MobileBottomSheet
      open={open}
      title="Data perangkat ini"
      subtitle={network.detail}
      onClose={onClose}
    >
      <div className="vdConnectionSheetBody">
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
        <section className="networkTest" aria-live="polite">
          <span
            className={`networkTestGauge ${speed.state}`}
            aria-hidden="true"
          >
            {speed.state === 'running' ? (
              <Loader2 size={22} strokeWidth={1.85} />
            ) : (
              <Gauge size={22} strokeWidth={1.85} />
            )}
          </span>
          <span className="networkTestCopy">
            <small>Tes jaringan</small>
            <strong>
              {speed.state === 'running'
                ? 'Mengukur…'
                : speed.state === 'done'
                  ? `${speed.ms} ms · ${speed.ms < 300 ? 'Cepat' : speed.ms < 1000 ? 'Normal' : 'Lambat'}`
                  : speed.state === 'failed'
                    ? 'Server tidak menjawab'
                    : 'Ukur respons server'}
            </strong>
          </span>
          <button
            type="button"
            className="networkTestBtn"
            disabled={speed.state === 'running'}
            onClick={() => void runNetworkTest()}
          >
            {speed.state === 'idle' ? 'Tes' : 'Ulangi'}
          </button>
        </section>
        {last && <p className="muted">{last}</p>}
      </div>
    </MobileBottomSheet>
  );
}
