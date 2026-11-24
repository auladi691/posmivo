'use client';

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  X,
} from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { StateIllustration, type IllustrationState } from './ui-illustration';
import { useOverlayBack } from '../lib/overlay-back';
import { keepDialogFocus } from './dialog-focus';
import {
  V8ToastViewport,
  type V8ToastItem,
  type V8ToastTone,
} from '@/components/v8/toast';
import { useOptionalI18n } from '@/lib/v8/i18n';

export type Tone = 'success' | 'error' | 'info' | 'warning';
export type PopupAction = { label: string; href?: string; onClick?: () => void };
export type Confirmation = {
  title: string;
  description: string;
  actionLabel: string;
  successMessage: string;
  action: () => Promise<unknown>;
};
export type NotifyOptions = {
  title?: string;
  illustration?: IllustrationState;
  onDismiss?: () => void;
};
export type ToastOptions = {
  title?: string;
  tone?: V8ToastTone;
  durationMs?: number;
  action?: { label: string; onClick: () => void };
};
export type Feedback = {
  notify: (
    message: string,
    tone?: Tone,
    action?: PopupAction,
    options?: NotifyOptions,
  ) => void;
  confirm: (options: Confirmation) => void;
  toast?: (message: string, options?: ToastOptions) => string;
  dismissToast?: (id: string) => void;
};
type Message = {
  kind: 'message';
  message: string;
  tone: Tone;
  action?: PopupAction;
  options?: NotifyOptions;
};
type Item = (Message | { kind: 'confirmation'; options: Confirmation }) & {
  id: number;
};
const FeedbackContext = createContext<Feedback | null>(null);

const illustration: Record<Tone, IllustrationState> = {
  success: 'action-success',
  error: 'general-error',
  warning: 'action-warning',
  info: 'information',
};
const titles: Record<Tone, string> = {
  success: 'Berhasil!',
  error: 'Ada kendala',
  warning: 'Perhatian',
  info: 'Informasi',
};

export function StatusIcon({ tone }: { tone: Tone }) {
  if (tone === 'success') {
    return (
      <CheckCircle2
        className="statusIcon"
        size={20}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }
  if (tone === 'info') {
    return (
      <Info
        className="statusIcon"
        size={20}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }
  if (tone === 'warning') {
    return (
      <AlertTriangle
        className="statusIcon"
        size={20}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }
  return (
    <AlertCircle
      className="statusIcon"
      size={20}
      strokeWidth={1.75}
      aria-hidden="true"
    />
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
  const [queue, setQueue] = useState<Item[]>([]);
  const [toasts, setToasts] = useState<V8ToastItem[]>([]);
  const sequence = useRef(0);
  const toastSequence = useRef(0);
  const generation = useRef(0);
  const i18n = useOptionalI18n();

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, options?: ToastOptions) => {
    const id = `v8-toast-${++toastSequence.current}`;
    setToasts((prev) => [
      ...prev.slice(-3),
      {
        id,
        message,
        title: options?.title,
        tone: options?.tone ?? 'info',
        durationMs: options?.durationMs,
        action: options?.action,
      },
    ]);
    return id;
  }, []);

  const notify = useCallback<Feedback['notify']>(
    (message, tone = 'success', action, options) => {
      if (!message || !message.trim()) return;
      // Sukses rutin tanpa aksi masuk sebagai toast non-blokir; popup modal
      // hanya untuk error, warning, info, atau pesan yang membawa aksi.
      if (tone === 'success' && !action) {
        toast(message, { tone: 'success', title: options?.title });
        options?.onDismiss?.();
        return;
      }
      const item: Item = {
        kind: 'message',
        id: ++sequence.current,
        message,
        tone,
        action,
        options,
      };
      setQueue((items) =>
        items.some(
          (existing) =>
            existing.kind === 'message' &&
            existing.message === message &&
            existing.tone === tone,
        )
          ? items
          : [...items, item],
      );
    },
    [toast],
  );

  const confirm = useCallback((options: Confirmation) => {
    setQueue((items) =>
      items.some(
        (item) =>
          item.kind === 'confirmation' && item.options.title === options.title,
      )
        ? items
        : [...items, { kind: 'confirmation', id: ++sequence.current, options }],
    );
  }, []);

  useEffect(() => {
    const reset = () => {
      generation.current++;
      setQueue([]);
    };
    const native = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (typeof detail?.message === 'string') {
        notify(
          detail.message,
          ['success', 'error', 'info', 'warning'].includes(detail.tone)
            ? detail.tone
            : 'info',
          undefined,
          { title: detail.title },
        );
      }
    };
    window.addEventListener('pos:feedback-reset', reset);
    window.addEventListener('pos:native-feedback', native);
    return () => {
      window.removeEventListener('pos:feedback-reset', reset);
      window.removeEventListener('pos:native-feedback', native);
    };
  }, [notify]);

  const value = useMemo(
    () => ({ notify, confirm, toast, dismissToast }),
    [notify, confirm, toast, dismissToast],
  );
  const active = queue[0];

  function close() {
    setQueue((items) => (items[0]?.id === active?.id ? items.slice(1) : items));
  }

  function replace(item: Message, expectedGeneration: number) {
    if (expectedGeneration !== generation.current) return;
    setQueue((items) =>
      items[0]?.id === active?.id
        ? [{ ...item, id: ++sequence.current }, ...items.slice(1)]
        : items,
    );
  }

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {!active && (
        <V8ToastViewport
          toasts={toasts}
          onDismiss={dismissToast}
          regionLabel={i18n?.t('feedback.toastRegionLabel')}
          dismissLabel={i18n?.t('feedback.dismissToast')}
        />
      )}
      {active?.kind === 'message' ? (
        <FeedbackPopup key={active.id} item={active} onClose={close} />
      ) : active?.kind === 'confirmation' ? (
        <ConfirmationPopup
          key={active.id}
          options={active.options}
          onClose={close}
          onResult={(message) => replace(message, generation.current)}
        />
      ) : null}
    </FeedbackContext.Provider>
  );
}

function FeedbackPopup({
  item,
  onClose,
}: {
  item: Message;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dismissed = useRef(false);
  const titleId = useId();
  const descId = useId();

  const close = useCallback(() => {
    if (dismissed.current) return;
    dismissed.current = true;
    onClose();
    item.options?.onDismiss?.();
  }, [onClose, item.options]);

  useOverlayBack(true, close);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.open = true;
      }
    }
    return () => {
      try {
        dialog.close();
      } catch {
        dialog.open = false;
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="pos-feedback feedbackPopupDialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onKeyDown={keepDialogFocus}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <button
        type="button"
        className="feedbackClose iconButton"
        aria-label="Tutup pemberitahuan"
        onClick={close}
      >
        <X size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <div className="stateIllustrationWrapper">
        <StateIllustration
          state={item.options?.illustration ?? illustration[item.tone]}
          size={112}
        />
      </div>
      <h2 id={titleId} className="feedbackTitle">
        {item.options?.title ?? titles[item.tone]}
      </h2>
      <p
        id={descId}
        className="feedbackDescription"
        role={item.tone === 'error' ? 'alert' : 'status'}
      >
        {item.message}
      </p>
      <div className="pos-feedback-actions">
        {item.action?.href ? (
          <a
            className="actionLink"
            href={item.action.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {item.action.label}
          </a>
        ) : item.action ? (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              close();
              item.action?.onClick?.();
            }}
          >
            {item.action.label}
          </button>
        ) : null}
        <button
          type="button"
          className="primary"
          autoFocus
          onClick={close}
        >
          {item.tone === 'success'
            ? 'Selesai'
            : item.tone === 'error'
              ? 'Tutup'
              : 'Mengerti'}
        </button>
      </div>
    </dialog>
  );
}

function ConfirmationPopup({
  options,
  onClose,
  onResult,
}: {
  options: Confirmation;
  onClose: () => void;
  onResult: (item: Message) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const alive = useRef(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const close = useCallback(() => {
    if (!lock.current) onClose();
  }, [onClose]);

  useOverlayBack(true, close, busy);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.open = true;
      }
    }
    return () => {
      try {
        dialog.close();
      } catch {
        dialog.open = false;
      }
    };
  }, []);

  const destructive = /hapus|nonaktif|batalkan/i.test(options.actionLabel);

  async function run() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await options.action();
      if (alive.current) {
        onResult({
          kind: 'message',
          message: options.successMessage,
          tone: 'success',
        });
      }
    } catch (cause) {
      if (alive.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Aksi belum berhasil. Cek koneksi, lalu coba lagi ya.',
        );
      }
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      className="pos-feedback confirmationDialog"
      aria-busy={busy}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onKeyDown={(event) => {
        if (busy && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        keepDialogFocus(event);
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="stateIllustrationWrapper">
        <StateIllustration
          state={
            error
              ? 'general-error'
              : destructive
                ? 'confirm-delete'
                : 'action-warning'
          }
          size={112}
        />
      </div>
      <h2 id={titleId} className="feedbackTitle">
        {error ? 'Aksi belum berhasil' : options.title}
      </h2>
      <p id={descId} className="feedbackDescription">
        {options.description}
      </p>
      {error && (
        <p role="alert" className="pos-feedback-error">
          {error}
        </p>
      )}
      {busy && (
        <p role="status" className="pos-busy">
          <Loader2
            className="spinner"
            size={18}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          Sedang diproses. Tunggu sebentar ya.
        </p>
      )}
      <div className="pos-feedback-actions">
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={close}
        >
          Batal
        </button>
        <button
          type="button"
          className={destructive ? 'danger' : 'primary'}
          disabled={busy}
          onClick={() => void run()}
        >
          {busy ? 'Memproses…' : options.actionLabel}
        </button>
      </div>
    </dialog>
  );
}

export function useOptionalFeedback() {
  return useContext(FeedbackContext);
}

export function useFeedback() {
  const context = useOptionalFeedback();
  if (!context) throw new Error('FeedbackProvider belum dipasang.');
  return context;
}
