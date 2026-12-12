'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { resolveTransition, dsTransitions, dsVariants } from '@/lib/design-system/motion';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  tone?: ToastTone;
  durationMs?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

const toneIcons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

const toneIconColors: Record<ToastTone, string> = {
  info: 'text-[var(--color-info-foreground)]',
  success: 'text-[var(--color-success-foreground)]',
  warning: 'text-[var(--color-warning-foreground)]',
  error: 'text-[var(--color-critical-foreground)]',
};

function ToastRow({
  item,
  onDismiss,
  dismissLabel,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
  dismissLabel: string;
}) {
  const tone = item.tone ?? 'info';
  const Icon = toneIcons[tone];
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const duration = item.durationMs ?? (tone === 'error' ? 7000 : 4500);
    if (duration <= 0 || paused) return;
    const timer = window.setTimeout(() => onDismiss(item.id), duration);
    return () => window.clearTimeout(timer);
  }, [item.durationMs, item.id, onDismiss, paused, tone]);

  return (
    <motion.div
      layout
      variants={dsVariants.toast}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={resolveTransition(dsTransitions.panel, reducedMotion)}
      role={tone === 'error' ? 'alert' : 'status'}
      data-tone={tone}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="v8-toast-item"
    >
      <Icon
        className={cn('mt-0.5 size-5 shrink-0', toneIconColors[tone])}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        {item.title && (
          <p className="text-sm font-semibold text-[var(--color-text-primary)]">
            {item.title}
          </p>
        )}
        <p className="text-sm text-[var(--color-text-secondary)]">
          {item.message}
        </p>
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              onDismiss(item.id);
            }}
            className="v8-ghost-control mt-0.5 -mb-1.5 inline-flex min-h-11 cursor-pointer items-center text-xs font-semibold text-[var(--primary-deep)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            {item.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label={dismissLabel}
        onClick={() => onDismiss(item.id)}
        className="v8-ghost-control -my-1 -mr-1 inline-flex size-11 min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </motion.div>
  );
}

export function ToastViewport({
  toasts,
  onDismiss,
  regionLabel = 'Notifikasi sistem',
  dismissLabel = 'Tutup notifikasi',
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  regionLabel?: string;
  dismissLabel?: string;
}) {
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = regionRef.current as
      | (HTMLDivElement & {
          showPopover?: () => void;
          hidePopover?: () => void;
        })
      | null;
    if (!el || typeof el.showPopover !== 'function') return;

    try {
      if (toasts.length > 0 && !el.matches(':popover-open')) {
        el.showPopover();
      } else if (toasts.length === 0 && el.matches(':popover-open')) {
        el.hidePopover?.();
      }
    } catch {
      // Fallback cleanly to fixed layer if engine blocks top-layer popover API
    }
  }, [toasts.length]);

  if (!toasts.length) return null;

  return (
    <div
      ref={regionRef}
      popover="manual"
      role="region"
      aria-label={regionLabel}
      className="v8-toast-region"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <ToastRow
            key={item.id}
            item={item}
            onDismiss={onDismiss}
            dismissLabel={dismissLabel}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
