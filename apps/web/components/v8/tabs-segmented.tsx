'use client';

import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { resolveTransition, v8Transitions } from '@/lib/v8/motion';

export interface TabOption<T extends string = string> {
  value: T;
  label: string;
  badge?: string | number;
  badgeTone?: 'default' | 'critical' | 'success';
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
  panelId,
  className,
}: {
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** outline: active tab is a raised white chip (page-level view switch). */
  variant?: 'segmented' | 'underline' | 'outline';
  ariaLabel: string;
  idPrefix?: string;
  /** id of the tabpanel the tabs control; tab ids become `${idPrefix}-tab-${value}`. */
  panelId?: string;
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
        variant === 'underline'
          ? 'gap-1 border-b border-[var(--vd-subtle,#f5f5f7)] bg-transparent pb-0'
          : 'w-fit gap-1 rounded-full border-0 bg-[var(--vd-subtle,#f5f5f7)] p-1',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const badgeClass =
          opt.badgeTone === 'critical'
            ? 'bg-[#fdecec] text-[#b42318]'
            : opt.badgeTone === 'success'
              ? 'bg-[var(--lime-300,#c5d94a)] text-[var(--vd-ink,#111111)]'
              : active && variant === 'segmented'
                ? 'bg-[var(--lime-300,#c5d94a)] text-[var(--vd-ink,#111111)]'
                : 'bg-[var(--vd-track,#e6e7ea)] text-[var(--vd-ink-2,#55585f)]';

        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            id={panelId ? `${groupId}-tab-${opt.value}` : undefined}
            aria-controls={panelId}
            data-tab-value={opt.value}
            aria-selected={active}
            disabled={opt.disabled}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            className={cn(
              'v8-ghost-control relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 px-4 text-sm whitespace-nowrap select-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--violet-500,#7a5cd6)] disabled:cursor-not-allowed disabled:opacity-45',
              variant === 'underline'
                ? 'min-h-[48px] rounded-t-xl pb-2.5'
                : 'min-h-11 rounded-full border-0 pointer-fine:min-h-9',
              active
                ? variant === 'segmented'
                  ? 'font-semibold text-white'
                  : variant === 'outline'
                    ? 'bg-[var(--vd-surface,#ffffff)] font-semibold text-[var(--vd-ink,#111111)] shadow-[0_2px_8px_-2px_rgb(17_17_17/14%)]'
                    : 'font-semibold text-[var(--vd-ink,#111111)]'
                : 'font-medium text-[var(--vd-ink-2,#55585f)] hover:text-[var(--vd-ink,#111111)]',
            )}
          >
            {active && variant === 'segmented' && (
              <motion.span
                layoutId={`${groupId}-pill`}
                transition={resolveTransition(
                  v8Transitions.tabIndicator,
                  reducedMotion,
                )}
                className="absolute inset-0 rounded-full bg-[var(--vd-ink,#111111)]"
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
                className="absolute inset-x-1 bottom-0 h-[2.5px] rounded-t-full bg-[var(--vd-ink,#111111)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-1 inline-flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span
                  className={cn(
                    'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10px] leading-none font-bold v8-tabular',
                    badgeClass,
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
