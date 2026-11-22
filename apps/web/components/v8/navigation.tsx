'use client';

import { useId, type ReactNode } from 'react';
import { Monitor, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useOptionalTheme, type ThemeMode } from '@/lib/v8/theme';
import { APPEARANCE_CUSTOMIZATION_ENABLED } from '@/app/brand-theme';
import { useOptionalI18n, type Locale } from '@/lib/v8/i18n';
import { resolveTransition, v8Transitions, v8Variants } from '@/lib/v8/motion';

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
  if (!APPEARANCE_CUSTOMIZATION_ENABLED || !theme) return null;
  const { mode, setMode } = theme;

  const options: { value: ThemeMode; label: string; icon: ReactNode }[] = [
    {
      value: 'system',
      label: i18n?.t('theme.system') ?? 'Sistem',
      icon: <Monitor className="size-4" aria-hidden="true" />,
    },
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
  ];

  return (
    <div
      role="radiogroup"
      aria-label={i18n?.t('theme.label') ?? 'Tampilan'}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-well)] p-1',
        className,
      )}
    >
      {options.map((opt) => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={opt.label}
            title={opt.label}
            onClick={() => setMode(opt.value)}
            className={cn(
              'v8-ghost-control relative inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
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
                  v8Transitions.tabIndicator,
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
                  v8Transitions.tabIndicator,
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
 * Glass Desktop Navigation Rail/Sidebar primitive (1 glass shell on desktop viewport).
 */
export function GlassDesktopSidebar({
  items,
  activeId,
  onSelect,
  collapsed = false,
  onToggleCollapse,
  header,
  footer,
  ariaLabel = 'Navigasi utama',
  className,
}: {
  items: NavItemSpec[];
  activeId: string;
  onSelect: (id: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  header?: ReactNode;
  footer?: ReactNode;
  ariaLabel?: string;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const groupId = useId();

  return (
    <aside
      aria-label={ariaLabel}
      className={cn(
        'v8-glass-nav flex flex-col justify-between gap-3 rounded-[var(--radius-panel)] p-3 transition-[width] duration-200',
        collapsed ? 'w-[76px]' : 'w-[248px]',
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        {(header || onToggleCollapse) && (
          <div className="flex items-center justify-between gap-2 rounded-[var(--radius-card)] bg-[var(--nav-glass-header-fill)] p-2">
            {!collapsed && <div className="min-w-0 flex-1">{header}</div>}
            {onToggleCollapse && (
              <button
                type="button"
                aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
                aria-expanded={!collapsed}
                onClick={onToggleCollapse}
                className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                {collapsed ? (
                  <PanelLeftOpen className="size-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="size-4" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        )}

        <nav className="flex flex-col gap-1">
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                onClick={() => onSelect(item.id)}
                className={cn(
                  'v8-ghost-control relative flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                  collapsed && 'justify-center px-0',
                  active
                    ? 'font-bold text-[var(--tinted-label)]'
                    : 'font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-background-hover)]/70',
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`${groupId}-sidebar-active`}
                    transition={resolveTransition(
                      v8Transitions.navActivate,
                      reducedMotion,
                    )}
                    className="absolute inset-0 rounded-2xl bg-[var(--primary-soft)]"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    'relative z-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full',
                    active
                      ? 'bg-[var(--brand-vivid)] text-white'
                      : 'bg-[var(--color-background-subtle)] text-[var(--color-text-secondary)]',
                  )}
                >
                  {item.icon}
                </span>
                {!collapsed && (
                  <span className="relative z-1 min-w-0 flex-1 truncate">
                    {item.label}
                  </span>
                )}
                {!collapsed && item.badge !== undefined && (
                  <span className="relative z-1 rounded-full bg-[var(--color-background-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-primary)] v8-tabular">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {footer && (
        <div className="rounded-[var(--radius-card)] bg-[var(--nav-glass-header-fill)] p-2.5">
          {footer}
        </div>
      )}
    </aside>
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
                  v8Transitions.navActivate,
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
                  v8Transitions.navActivate,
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
      variants={v8Variants.toolbar}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={resolveTransition(v8Transitions.toolbar, reducedMotion)}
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
