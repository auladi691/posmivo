'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { keepDialogFocus } from '@/app/dialog-focus';
import { useOverlayBack } from '@/lib/overlay-back';
import { resolveTransition, v8Transitions, v8Variants } from '@/lib/v8/motion';
import { keepControlAboveStickyFooter } from '@/lib/v8/scroll';

export function V8Dialog({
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
        variants={v8Variants.dialog}
        initial="initial"
        animate="animate"
        transition={resolveTransition(v8Transitions.dialog, reducedMotion)}
        className="v8-surface-modal flex max-h-[min(88dvh,var(--visual-viewport-height,88dvh))] flex-col overflow-hidden"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] px-[var(--v8-dialog-pad)] py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="v8-type-section-title text-[var(--color-text-primary)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descId}
                className="mt-1 text-sm text-[var(--color-text-secondary)]"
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
            className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div
          className="v8-dialog-body v8-scroll-y flex-1 px-[var(--v8-dialog-pad)] py-4"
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
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-elevated)] px-[var(--v8-dialog-pad)] py-3.5">
            {footer}
          </footer>
        )}
      </motion.div>
    </dialog>
  );
}

export function V8BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  footer,
  locked = false,
  dismissibleByBackdrop = true,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  locked?: boolean;
  dismissibleByBackdrop?: boolean;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStartY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const titleId = useId();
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
        variants={v8Variants.sheet}
        initial="initial"
        animate="animate"
        transition={resolveTransition(v8Transitions.sheet, reducedMotion)}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className="mx-auto flex max-h-[min(88dvh,var(--visual-viewport-height,88dvh))] w-full max-w-[680px] flex-col overflow-hidden rounded-t-[var(--v8-radius-sheet)] border-t border-[var(--color-border-subtle)] bg-[var(--color-background-elevated)] shadow-[var(--shadow-float)]"
      >
        <div
          className="cursor-grab touch-pan-x border-b border-[var(--color-border-subtle)] px-[var(--v8-dialog-pad)] pt-2.5 pb-3.5"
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
            className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[var(--color-border-strong)] opacity-60"
            aria-hidden="true"
          />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id={titleId}
                className="v8-type-section-title text-[var(--color-text-primary)]"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Tutup panel"
              disabled={locked}
              onClick={onClose}
              className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          className="v8-sheet-body v8-scroll-y flex-1 px-[var(--v8-dialog-pad)] py-4"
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
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-elevated)] px-[var(--v8-dialog-pad)] pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        )}
      </motion.div>
    </dialog>
  );
}
