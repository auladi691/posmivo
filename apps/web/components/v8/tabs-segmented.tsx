'use client';

import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { resolveTransition, v8Transitions } from '@/lib/v8/motion';

export interface TabOption<T extends string = string> {
  value: T;
  label: string;
  badge?: string | number;
  icon?: ReactNode;
  disabled?: boolean;
}

export function SegmentedTabs<T extends string = string>({
  options,
  value,
  onChange,
  variant = 'segmented',
  ariaLabel,
  idPrefix,
  className,
}: {
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'segmented' | 'underline';
  ariaLabel: string;
  idPrefix?: string;
  className?: string;
}) {
  const autoId = useId();
  const groupId = idPrefix ?? autoId;
  const reducedMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const enabled = options.filter((o) => !o.disabled);
    if (!enabled.length) return;
    const currentIndex = enabled.findIndex((o) => o.value === value);
    let nextIndex = currentIndex;

    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % enabled.length;
    else if (e.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + enabled.length) % enabled.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = enabled.length - 1;
    else return;

    e.preventDefault();
    const nextOption = enabled[nextIndex];
    if (!nextOption) return;
    onChange(nextOption.value);
    const btn = listRef.current?.querySelector<HTMLButtonElement>(
      `[data-tab-value="${CSS.escape(nextOption.value)}"]`,
    );
    btn?.focus();
    btn?.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        'v8-hscroll max-w-full',
        variant === 'segmented'
          ? 'gap-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-well)] p-1'
          : 'gap-2 border-b border-[var(--color-border-subtle)] bg-transparent pb-0',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            data-tab-value={opt.value}
            aria-selected={active}
            disabled={opt.disabled}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            className={cn(
              'v8-ghost-control relative inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 px-3.5 text-sm whitespace-nowrap select-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45',
              variant === 'segmented'
                ? 'rounded-full'
                : 'rounded-t-[var(--radius-sm)] pb-2.5',
              active
                ? variant === 'segmented'
                  ? 'font-semibold text-[var(--primary-foreground)]'
                  : 'font-semibold text-[var(--color-text-primary)]'
                : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
            )}
          >
            {active && variant === 'segmented' && (
              <motion.span
                layoutId={`${groupId}-pill`}
                transition={resolveTransition(
                  v8Transitions.tabIndicator,
                  reducedMotion,
                )}
                className="absolute inset-0 rounded-full bg-[var(--primary)]"
                aria-hidden="true"
              />
            )}
            {active && variant === 'underline' && (
              <motion.span
                layoutId={`${groupId}-line`}
                transition={resolveTransition(
                  v8Transitions.tabIndicator,
                  reducedMotion,
                )}
                className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-[var(--primary)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-1 inline-flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-xs font-semibold v8-tabular',
                    active
                      ? 'bg-[var(--primary-soft)] text-[var(--surface-tint-foreground)]'
                      : 'bg-[var(--color-background-muted)] text-[var(--color-text-secondary)]',
                  )}
                >
                  {opt.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
