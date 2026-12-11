'use client';

import { useId, type ReactNode } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useOptionalTheme, type ThemeMode } from '@/lib/design-system/theme';
import { THEME_MODE_ENABLED } from '@/app/brand-theme';
import { useOptionalI18n, type Locale } from '@/lib/design-system/i18n';
import { resolveTransition, dsTransitions, dsVariants } from '@/lib/design-system/motion';

export interface NavItemSpec {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: string | number;
  group?: string;
}

export function ThemeSwitcher({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const theme = useOptionalTheme();
  const i18n = useOptionalI18n();
  const reducedMotion = useReducedMotion();
  const groupId = useId();
  if (!THEME_MODE_ENABLED || !theme) return null;
  const { mode, setMode } = theme;

  const options: { value: ThemeMode; label: string; icon: ReactNode }[] = [
    {
      value: 'light',
      label: i18n?.t('theme.light') ?? 'Terang',
      icon: <Sun className="size-4" aria-hidden="true" />,
    },
    {
      value: 'dark',
      label: i18n?.t('theme.dark') ?? 'Gelap',
      icon: <Moon className="size-4" aria-hidden="true" />,
    },
    {
      value: 'system',
      label: i18n?.t('theme.system') ?? 'Sistem',
      icon: <Monitor className="size-4" aria-hidden="true" />,
    },
  ];

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (
      event.key !== 'ArrowRight' &&
      event.key !== 'ArrowDown' &&
      event.key !== 'ArrowLeft' &&
      event.key !== 'ArrowUp'
    ) {
      return;
    }
    event.preventDefault();
    const delta =
      event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = (index + delta + options.length) % options.length;
    const nextOpt = options[nextIndex]!;
    setMode(nextOpt.value);
    const parent = event.currentTarget.parentElement;
    const buttons = parent?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[nextIndex]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={i18n?.t('theme.label') ?? 'Tampilan'}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-well)] p-1',
        className,
      )}
    >
      {options.map((opt, index) => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={opt.label}
            title={opt.label}
            tabIndex={active ? 0 : -1}
            onClick={() => setMode(opt.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'v8-ghost-control relative inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
              compact && 'min-w-11 px-2',
              active
                ? 'font-semibold text-[var(--primary-foreground)]'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
            )}
          >
            {active && (
              <motion.span
                layoutId={`${groupId}-theme-pill`}
                transition={resolveTransition(
                  dsTransitions.tabIndicator,
                  reducedMotion,
                )}
                className="absolute inset-0 rounded-full bg-[var(--primary)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-1 inline-flex items-center gap-1.5">
              {opt.icon}
              {!compact && <span>{opt.label}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function LocaleSwitcher({ className }: { className?: string }) {
  const i18n = useOptionalI18n();
  const locale = i18n?.locale ?? 'id';
  const reducedMotion = useReducedMotion();
  const groupId = useId();

  const locales: { value: Locale; code: string; label: string }[] = [
    { value: 'id', code: 'ID', label: 'Bahasa Indonesia' },
    { value: 'en', code: 'EN', label: 'English' },
  ];

  return (
    <div
      role="radiogroup"
      aria-label={i18n?.t('locale.label') ?? 'Bahasa'}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-well)] p-1',
        className,
      )}
    >
      {locales.map((item) => {
        const active = locale === item.value;
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={item.label}
            onClick={() => i18n?.setLocale(item.value)}
            className={cn(
              'v8-ghost-control relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
              active
                ? 'text-[var(--primary-foreground)]'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
            )}
          >
            {active && (
              <motion.span
                layoutId={`${groupId}-locale-pill`}
                transition={resolveTransition(
                  dsTransitions.tabIndicator,
                  reducedMotion,
                )}
                className="absolute inset-0 rounded-full bg-[var(--primary)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-1">{item.code}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Glass Tablet Dock primitive (centered dock on 768px..1199px workspace).
 */
export function GlassTabletDock({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Dock navigasi tablet',
  className,
}: {
  items: NavItemSpec[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const groupId = useId();

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        'v8-glass-nav inline-flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full px-2.5 py-2',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onSelect(item.id)}
            className={cn(
              'v8-ghost-control relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
              active
                ? 'font-semibold text-[var(--mobile-nav-active-fg)]'
                : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
            )}
          >
            {active && (
              <motion.span
                layoutId={`${groupId}-dock-active`}
                transition={resolveTransition(
                  dsTransitions.navActivate,
                  reducedMotion,
                )}
                className="absolute inset-0 rounded-full bg-[var(--mobile-nav-active-bg)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-1 inline-flex shrink-0">
              {item.icon}
            </span>
            <span className="relative z-1">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Glass Phone Floating Bottom Bar primitive (4 primary destinations).
 */
export function GlassPhoneBottomBar({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Navigasi ponsel',
  className,
}: {
  items: NavItemSpec[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const groupId = useId();

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        'v8-glass-nav grid w-full grid-cols-4 items-center gap-1 rounded-[var(--radius-panel)] p-1.5 pb-[calc(6px+env(safe-area-inset-bottom))]',
        className,
      )}
    >
      {items.slice(0, 4).map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onSelect(item.id)}
            className={cn(
              'v8-ghost-control relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
              active
                ? 'font-semibold text-[var(--mobile-nav-active-fg)]'
                : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
            )}
          >
            {active && (
              <motion.span
                layoutId={`${groupId}-phone-active`}
                transition={resolveTransition(
                  dsTransitions.navActivate,
                  reducedMotion,
                )}
                className="absolute inset-0 rounded-[var(--radius-control)] bg-[var(--mobile-nav-active-bg)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-1 inline-flex shrink-0">
              {item.icon}
            </span>
            <span className="relative z-1 max-w-full truncate text-[11px]">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Transient Glass Contextual Toolbar for bulk actions or active selection counts.
 */
export function GlassContextualToolbar({
  visible,
  label,
  actions,
  className,
}: {
  visible: boolean;
  label: string;
  actions: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  if (!visible) return null;

  return (
    <motion.div
      variants={dsVariants.toolbar}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={resolveTransition(dsTransitions.toolbar, reducedMotion)}
      role="region"
      aria-label={label}
      className={cn(
        'v8-glass-toolbar flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] px-4 py-2.5',
        className,
      )}
    >
      <span className="text-sm font-semibold text-[var(--color-text-primary)]">
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </motion.div>
  );
}
