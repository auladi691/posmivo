'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { keepDialogFocus } from './dialog-focus';

type Tone = 'success' | 'error' | 'info';
type ToastAction = { label: string; href: string };
type Confirmation = {
  title: string;
  description: string;
  actionLabel: string;
  successMessage: string;
  action: () => Promise<unknown>;
};
type Feedback = {
  notify: (message: string, tone?: Tone, action?: ToastAction) => void;
  confirm: (options: Confirmation) => void;
};
const FeedbackContext = createContext<Feedback | null>(null);

export function StatusIcon({ tone }: { tone: Tone }) {
  return (
    <svg
      className="statusIcon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      {tone === 'success' ? (
        <path d="m7 12 3 3 7-7" />
      ) : (
        <path d="M12 7v6m0 3v1" />
      )}
    </svg>
  );
}

export function Notice({
  children,
  tone = 'error',
}: {
  children: ReactNode;
  tone?: Tone;
}) {
  return (
    <div
      className={`notice notice-${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <StatusIcon tone={tone} />
      <div>{children}</div>
    </div>
  );
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    tone: Tone;
    action?: ToastAction;
  } | null>(null);
  const [paused, setPaused] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const sequence = useRef(0);
  const notify = useCallback(
    (message: string, tone: Tone = 'success', action?: ToastAction) => {
      setToast({ id: ++sequence.current, message, tone, action });
    },
    [],
  );
  const confirm = useCallback(
    (options: Confirmation) => setConfirmation((current) => current ?? options),
    [],
  );
  const value = useMemo(() => ({ notify, confirm }), [notify, confirm]);
  useEffect(() => {
    if (!toast || paused || toast.tone === 'error') return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast, paused]);
  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <div className="toastRegion" aria-live="polite" aria-atomic="true">
        {toast && (
          <div
            key={toast.id}
            className={`toast notice-${toast.tone}`}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
            }}
          >
            <StatusIcon tone={toast.tone} />
            <p>{toast.message}</p>
            {toast.action && (
              <a
                className="toastAction"
                href={toast.action.href}
                target="_blank"
                rel="noopener"
              >
                {toast.action.label}
              </a>
            )}
            <button
              type="button"
              className="iconButton"
              aria-label="Tutup pemberitahuan"
              onClick={() => {
                setToast(null);
                setPaused(false);
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>
      {confirmation && (
        <ConfirmationDialog
          options={confirmation}
          onClose={() => setConfirmation(null)}
          onSuccess={notify}
        />
      )}
    </FeedbackContext.Provider>
  );
}

function ConfirmationDialog({
  options,
  onClose,
  onSuccess,
}: {
  options: Confirmation;
  onClose: () => void;
  onSuccess: Feedback['notify'];
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const titleId = useId(),
    descriptionId = useId();
  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);
  async function run() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await options.action();
      onSuccess(options.successMessage);
      onClose();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Tindakan belum berhasil. Periksa koneksi, lalu coba lagi.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      className="confirmationDialog"
      onKeyDown={keepDialogFocus}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(e) => {
        e.preventDefault();
        if (!lock.current) onClose();
      }}
    >
      <h2 id={titleId}>{options.title}</h2>
      <p id={descriptionId} className="muted">
        {options.description}
      </p>
      {error && <Notice>{error}</Notice>}
      {busy && (
        <p role="status">
          Sedang memproses. Tunggu hasilnya sebelum mencoba lagi.
        </p>
      )}
      <div className="confirmationActions">
        <button type="button" autoFocus disabled={busy} onClick={onClose}>
          Batal
        </button>
        <button
          type="button"
          className="danger"
          disabled={busy}
          onClick={() => void run()}
        >
          {busy ? 'Memproses…' : options.actionLabel}
        </button>
      </div>
    </dialog>
  );
}

export function useFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) throw new Error('FeedbackProvider belum dipasang.');
  return context;
}
