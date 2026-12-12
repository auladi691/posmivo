'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, Info, Trash2, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { keepDialogFocus } from '@/app/dialog-focus';
import { useIsPhoneViewport } from '@/app/mobile-primitives';
import { useOverlayBack } from '@/lib/overlay-back';
import { resolveTransition, dsTransitions, dsVariants } from '@/lib/design-system/motion';
import { keepControlAboveStickyFooter } from '@/lib/design-system/scroll';
import { Button } from './button';

export function Dialog({
  open,
  onClose,
  title,
  description,
  footer,
  size = 'md',
  locked = false,
  dismissibleByBackdrop = true,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  locked?: boolean;
  dismissibleByBackdrop?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const reducedMotion = useReducedMotion();

  useOverlayBack(open, onClose, locked);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }

    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.open = true;
      }
    }

    return () => {
      if (dialog.open) {
        try {
          dialog.close();
        } catch {
          dialog.open = false;
        }
      }
      if (opener && opener.isConnected && opener !== document.body) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  const maxWidthClass =
    size === 'sm'
      ? 'w-[min(420px,calc(100dvw-24px))]'
      : size === 'lg'
        ? 'w-[min(680px,calc(100dvw-24px))]'
        : 'w-[min(520px,calc(100dvw-24px))]';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onKeyDown={keepDialogFocus}
      onClick={(e) => {
        if (dismissibleByBackdrop && !locked && e.target === e.currentTarget) {
          onClose();
        }
      }}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (!locked) onClose();
      }}
      className={cn(
        'fixed inset-0 m-auto max-h-[min(88dvh,var(--visual-viewport-height,88dvh))] overflow-hidden border-0 bg-transparent p-0 text-[var(--color-text-primary)]',
        maxWidthClass,
        className,
      )}
    >
      <motion.div
        variants={dsVariants.dialog}
        initial="initial"
        animate="animate"
        transition={resolveTransition(dsTransitions.dialog, reducedMotion)}
        className="flex max-h-[min(84dvh,var(--visual-viewport-height,84dvh))] flex-col overflow-hidden rounded-[28px] border-0 bg-[var(--vd-surface)] shadow-[var(--shadow-float)]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] px-6 pt-5 pb-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-[-0.02em] text-[var(--vd-ink)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descId}
                className="mt-1 text-sm text-[var(--vd-ink-2)]"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            disabled={locked}
            onClick={onClose}
            className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--vd-subtle)] text-[var(--vd-ink)] transition-colors hover:bg-[var(--vd-track)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--violet-500)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div
          className="v8-dialog-body v8-scroll-y flex-1 px-6 py-4"
          onFocusCapture={(e) => {
            if (
              footer &&
              e.target instanceof HTMLElement &&
              e.target.matches('input, select, textarea')
            ) {
              keepControlAboveStickyFooter(e.target);
            }
          }}
        >
          {children}
        </div>

        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border-subtle)] bg-[var(--vd-surface)] px-6 py-3.5">
            {footer}
          </footer>
        )}
      </motion.div>
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Lanjutkan',
  cancelLabel = 'Batal',
  tone = 'info',
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'info' | 'warning' | 'destructive';
  loading?: boolean;
}) {
  const Icon =
    tone === 'destructive'
      ? Trash2
      : tone === 'warning'
        ? AlertTriangle
        : Info;
  const iconWrapClass =
    tone === 'destructive'
      ? 'bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)]'
      : tone === 'warning'
        ? 'bg-[var(--color-warning-background)] text-[var(--color-warning-foreground)]'
        : 'bg-[var(--color-info-background)] text-[var(--color-info-foreground)]';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      locked={loading}
      footer={
        <>
          <Button
            variant="secondary"
            size="md"
            disabled={loading}
            onClick={onClose}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'destructive' ? 'danger-solid' : 'primary'}
            size="md"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
            iconWrapClass,
          )}
          aria-hidden="true"
        >
          <Icon className="size-5" />
        </span>
        <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {description}
        </p>
      </div>
    </Dialog>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  action,
  footer,
  locked = false,
  dismissibleByBackdrop = true,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  footer?: ReactNode;
  locked?: boolean;
  dismissibleByBackdrop?: boolean;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStartY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const titleId = useId();
  const reducedMotion = useReducedMotion();

  useOverlayBack(open, onClose, locked);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!open) {
      setScrolled(false);
      if (dialog.open) dialog.close();
      return;
    }

    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.open = true;
      }
    }

    return () => {
      if (dialog.open) {
        try {
          dialog.close();
        } catch {
          dialog.open = false;
        }
      }
      if (opener && opener.isConnected && opener !== document.body) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onKeyDown={keepDialogFocus}
      onClick={(e) => {
        if (dismissibleByBackdrop && !locked && e.target === e.currentTarget) {
          onClose();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-[var(--color-text-primary)]"
    >
      <motion.div
        variants={dsVariants.sheet}
        initial="initial"
        animate="animate"
        transition={resolveTransition(dsTransitions.sheet, reducedMotion)}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className="mx-auto flex max-h-[min(90dvh,var(--visual-viewport-height,90dvh))] w-full max-w-[680px] flex-col overflow-hidden rounded-t-[30px] border-0 bg-[var(--vd-surface)] shadow-[var(--shadow-float)]"
      >
        <div
          className={cn(
            'cursor-grab touch-pan-x border-b border-[var(--color-border-subtle)] px-5 pt-2.5 pb-3.5 transition-shadow',
            scrolled && 'shadow-[var(--shadow-control)]',
          )}
          onPointerDown={(e) => {
            if (locked || (e.target as HTMLElement).closest('button')) return;
            dragStartY.current = e.clientY;
          }}
          onPointerMove={(e) => {
            if (dragStartY.current === null) return;
            setDragY(Math.max(0, e.clientY - dragStartY.current));
          }}
          onPointerUp={() => {
            if (dragStartY.current === null) return;
            const shouldClose = dragY > 84;
            dragStartY.current = null;
            setDragY(0);
            if (shouldClose) onClose();
          }}
          onPointerCancel={() => {
            dragStartY.current = null;
            setDragY(0);
          }}
        >
          <div
            className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-[var(--color-border-strong)]"
            aria-hidden="true"
          />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2
                id={titleId}
                className={cn(
                  'font-semibold tracking-[-0.02em] text-[var(--vd-ink)] transition-[font-size] duration-150',
                  scrolled
                    ? 'truncate text-base leading-6'
                    : 'text-[1.0625rem] leading-6',
                )}
              >
                {title}
              </h2>
              {subtitle && !scrolled && (
                <p className="mt-0.5 text-xs text-[var(--vd-ink-2)]">
                  {subtitle}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {action}
              <button
                type="button"
                aria-label="Tutup panel"
                disabled={locked}
                onClick={onClose}
                className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--vd-subtle)] text-[var(--vd-ink)] hover:bg-[var(--vd-track)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--violet-500)]"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div
          className="v8-sheet-body v8-scroll-y flex-1 px-5 py-4"
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 12)}
          onFocusCapture={(e) => {
            if (
              footer &&
              e.target instanceof HTMLElement &&
              e.target.matches('input, select, textarea')
            ) {
              keepControlAboveStickyFooter(e.target);
            }
          }}
        >
          {children}
        </div>

        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border-subtle)] bg-[var(--vd-surface)] px-5 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        )}
      </motion.div>
    </dialog>
  );
}

/* Adaptive Side Sheet / Drawer: right drawer on tablet/desktop, Bottom Sheet on smartphone */
export function SideSheet({
  open,
  onClose,
  title,
  subtitle,
  footer,
  width = 'md',
  locked = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  width?: 'sm' | 'md' | 'lg';
  locked?: boolean;
  children: ReactNode;
}) {
  const isPhone = useIsPhoneViewport();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const reducedMotion = useReducedMotion();

  useOverlayBack(open && !isPhone, onClose, locked);

  useEffect(() => {
    if (isPhone) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }
    const opener = document.activeElement;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.open = true;
      }
    }
    return () => {
      if (dialog.open) {
        try {
          dialog.close();
        } catch {
          dialog.open = false;
        }
      }
      if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [isPhone, open]);

  if (!open) return null;

  if (isPhone) {
    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        title={title}
        subtitle={subtitle}
        footer={footer}
        locked={locked}
      >
        {children}
      </BottomSheet>
    );
  }

  const widthClass =
    width === 'sm'
      ? 'w-[min(360px,calc(100dvw-32px))]'
      : width === 'lg'
        ? 'w-[min(560px,calc(100dvw-32px))]'
        : 'w-[min(440px,calc(100dvw-32px))]';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onKeyDown={keepDialogFocus}
      onClick={(e) => {
        if (!locked && e.target === e.currentTarget) onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh overflow-hidden border-0 bg-transparent p-0 text-[var(--color-text-primary)]"
    >
      <motion.div
        variants={dsVariants.sideSheet}
        initial="initial"
        animate="animate"
        transition={resolveTransition(dsTransitions.sheet, reducedMotion)}
        className={cn(
          'm-3 flex h-[calc(100dvh-24px)] flex-col overflow-hidden rounded-[28px] border-0 bg-[var(--vd-surface)] shadow-[var(--shadow-float)]',
          widthClass,
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] px-6 py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-[-0.02em] text-[var(--vd-ink)]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--vd-ink-2)]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Tutup panel samping"
            disabled={locked}
            onClick={onClose}
            className="v8-ghost-control inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--vd-subtle)] text-[var(--vd-ink)] hover:bg-[var(--vd-track)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--violet-500)]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        <div className="v8-scroll-y flex-1 px-6 py-4">{children}</div>
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border-subtle)] bg-[var(--vd-surface)] px-6 py-3.5">
            {footer}
          </footer>
        )}
      </motion.div>
    </dialog>
  );
}

export function Popover({
  trigger,
  align = 'start',
  ariaLabel = 'Panel info',
  children,
  className,
}: {
  trigger: (props: {
    open: boolean;
    toggle: () => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'dialog';
  }) => ReactNode;
  align?: 'start' | 'end';
  ariaLabel?: string;
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      {trigger({
        open,
        toggle: () => setOpen((prev) => !prev),
        'aria-expanded': open,
        'aria-haspopup': 'dialog',
      })}
      {open && (
        <motion.div
          role="dialog"
          aria-label={ariaLabel}
          variants={dsVariants.popover}
          initial="initial"
          animate="animate"
          transition={resolveTransition(dsTransitions.popover, reducedMotion)}
          className={cn(
            'absolute top-[calc(100%+8px)] z-[var(--z-popover)] w-72 max-w-[calc(100dvw-24px)] rounded-[22px] border-0 bg-[var(--vd-surface)] p-4 shadow-[0_24px_56px_-18px_rgb(17_17_17/28%),0_0_0_0.5px_rgb(17_17_17/7%)]',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {typeof children === 'function'
            ? children(() => setOpen(false))
            : children}
        </motion.div>
      )}
    </div>
  );
}
