'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  LogOut,
  Store,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useOverlayBack } from '@/lib/overlay-back';
import { useOptionalI18n } from '@/lib/design-system/i18n';
import { resolveTransition, dsTransitions, dsVariants } from '@/lib/design-system/motion';
import { BrandLogo, OutletPicker } from '@/app/components';
import { ThemeSwitcher } from './navigation';
import { THEME_MODE_ENABLED } from '@/app/brand-theme';
import { useOptionalTheme } from '@/lib/design-system/theme';

export interface AppMenuGroupItem {
  id: string;
  label: string;
  compactLabel?: string;
  icon: ReactNode;
  active: boolean;
  onSelect: () => void;
  onPrefetch?: () => void;
}

export interface AppMenuGroup {
  label: string;
  items: AppMenuGroupItem[];
}

export interface AppMenuOutlet {
  id: string;
  name: string;
  code?: string;
}

function MoreMenuHeader({
  title,
  titleId,
  subtitle,
  closeLabel,
  onClose,
}: {
  title: string;
  titleId: string;
  subtitle?: string;
  closeLabel: string;
  onClose: () => void;
}) {
  const theme = useOptionalTheme();
  const symbolSrc =
    theme?.resolvedTheme === 'dark'
      ? '/images/brand/posmivo-symbol-inverse.svg?v=kafe1'
      : '/images/posmivo-symbol-ink.svg?v=kafe1';
  return (
    <header className="moreMenuHeader">
      <span className="moreMenuMark" aria-hidden="true">
        <img src={symbolSrc} alt="" width={22} height={22} />
      </span>
      <div className="moreMenuHeaderCopy">
        <h2 id={titleId}>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <button
        type="button"
        className="moreMenuClose"
        aria-label={closeLabel}
        onClick={onClose}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </header>
  );
}

/**
 * Global Smartphone "Lainnya" experience (< 768px):
 * Spacious bottom-to-top sheet with clear Top App Bar header, outlet switcher,
 * iOS Settings-style grouped navigation list rows, and inline theme/account footer.
 */
export function MobileMoreMenuSheet({
  open,
  onClose,
  groups,
  outlets,
  activeOutletId,
  activeOutletName,
  onSwitchOutlet,
  brandName,
  brandLogoUrl,
  brandAccent,
  orgName,
  userName,
  userRole,
  onSignOut,
  anchorEl,
}: {
  open: boolean;
  onClose: () => void;
  groups: AppMenuGroup[];
  outlets: AppMenuOutlet[];
  activeOutletId: string;
  activeOutletName: string;
  onSwitchOutlet: (id: string) => Promise<void>;
  brandName: string;
  brandLogoUrl?: string;
  brandAccent?: string;
  orgName: string;
  userName: string;
  userRole: string;
  onSignOut: () => void;
  anchorEl?: HTMLElement | null;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const reducedMotion = useReducedMotion();
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);

  useOverlayBack(open, onClose);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }

    const opener =
      anchorEl && anchorEl.isConnected
        ? anchorEl
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.open = true;
      }
    }

    // Focus the scroll body container cleanly on open so no nav row shows an unwanted ring
    const container = dialog.querySelector<HTMLElement>('[data-more-sheet-body]');
    container?.focus({ preventScroll: true });

    return () => {
      if (dialog.open) {
        try {
          dialog.close();
        } catch {
          dialog.open = false;
        }
      }
      if (opener && opener.isConnected && opener !== document.body) {
        requestAnimationFrame(() => opener.focus({ preventScroll: true }));
      }
    };
  }, [anchorEl, open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      id="drawer-navigation"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="v8MoreMenuDialog fixed inset-x-0 bottom-0 top-auto m-0 flex max-h-dvh w-full max-w-none flex-col justify-end overflow-hidden border-0 bg-transparent p-0 text-[var(--color-text-primary)]"
    >
      <motion.div
        variants={dsVariants.sheet}
        initial="initial"
        animate="animate"
        transition={resolveTransition(dsTransitions.sheet, reducedMotion)}
        className="moreMenuSheetSurface flex max-h-[min(88dvh,var(--visual-viewport-height,88dvh))] w-full flex-col overflow-hidden rounded-t-[30px] bg-[var(--vd-surface,#ffffff)]"
      >
        <div className="moreMenuSheetGrabber" aria-hidden="true" />
        <MoreMenuHeader
          title={tx('shell.allMenus', 'Semua menu')}
          titleId={titleId}
          closeLabel={tx('shell.closeMenu', 'Tutup menu')}
          onClose={onClose}
        />

        <div
          data-more-sheet-body
          tabIndex={-1}
          className="v8-scroll-y vdNoScrollbar overscroll-contain flex min-h-0 flex-1 flex-col gap-5 px-5 pt-4 pb-5 focus:outline-none"
        >
          {outlets.length > 0 && (
            <section aria-label={tx('shell.activeOutlet', 'Outlet aktif')}>
              {outlets.length > 1 ? (
                <OutletPicker
                  outlets={outlets}
                  value={activeOutletId}
                  onChange={onSwitchOutlet}
                  leading={
                    <BrandLogo src={brandLogoUrl} name={brandName} color={brandAccent} />
                  }
                />
              ) : (
                <div className="moreMenuOutlet isSoftFlat">
                  <span className="moreMenuOutletLogo" aria-hidden="true">
                    <BrandLogo src={brandLogoUrl} name={brandName} color={brandAccent} />
                  </span>
                  <div className="moreMenuOutletCopy">
                    <span>{tx('shell.activeOutlet', 'Outlet aktif')}</span>
                    <strong>{activeOutletName}</strong>
                  </div>
                </div>
              )}
            </section>
          )}

          {groups.map((group) => (
            <section
              key={group.label}
              aria-label={group.label}
              className="flex flex-col gap-3"
            >
              <h3 className="!m-0 text-[14px] leading-tight font-bold tracking-[-0.015em] text-[var(--vd-ink,#111111)]">
                {group.label}
              </h3>
              <div className="moreMenuGrid moreMenuIconOnlyGrid">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={item.active ? 'page' : undefined}
                    onPointerDown={() => item.onPrefetch?.()}
                    onFocus={() => item.onPrefetch?.()}
                    onClick={() => {
                      item.onSelect();
                      onClose();
                    }}
                    className={cn(
                      'v8-ghost-control moreMenuItem moreMenuIconAction relative flex cursor-pointer flex-col items-center justify-start gap-2 rounded-2xl border-0 bg-transparent p-1 text-center shadow-none transition-transform active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--violet-500,#7a5cd6)]',
                      item.active
                        ? 'font-semibold text-[var(--vd-ink,#111111)]'
                        : 'font-medium text-[var(--vd-ink-2,#3f4249)]',
                    )}
                  >
                    <span
                      className={cn(
                        'moreMenuTileIcon relative inline-flex size-[52px] shrink-0 items-center justify-center rounded-full transition-colors',
                        item.active
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'bg-[var(--vd-subtle)] text-[var(--vd-ink)]',
                      )}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="max-w-full text-[12px] leading-[1.28] text-balance">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>

        <footer className="flex shrink-0 flex-col gap-2.5 border-t border-[var(--color-border-subtle)] bg-[var(--vd-surface)] px-4 pt-3 pb-[calc(14px+env(safe-area-inset-bottom))]">
          {THEME_MODE_ENABLED && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-semibold text-[var(--vd-ink-2)]">
                {tx('theme.label', 'Tampilan')}
              </span>
              <ThemeSwitcher />
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 flex-1 pl-1">
              <strong className="block truncate text-sm font-semibold text-[var(--vd-ink)]">
                {userName}
              </strong>
              <span className="block truncate text-xs font-medium text-[var(--vd-ink-2)]">
                {userRole} · {activeOutletName}
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="v8-ghost-control inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-critical-background)] px-4 py-2 text-xs font-semibold text-[var(--color-critical-foreground)] transition-colors active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>{tx('shell.signOut', 'Keluar')}</span>
            </button>
          </div>
        </footer>
      </motion.div>
    </dialog>
  );
}

/**
 * Anchored Tablet Floating Navigation Popover (768px..1199px):
 * Connects visually above the Tablet Dock "Lainnya" trigger with automatic edge
 * clamping, bounded viewport height, internal scroll, and zero dock duplication.
 */
export function TabletMorePopover({
  open,
  onClose,
  anchorEl,
  groups,
  outlets,
  activeOutletId,
  activeOutletName,
  onSwitchOutlet,
  userName,
  userRole,
  onSignOut,
}: {
  open: boolean;
  onClose: () => void;
  anchorEl: HTMLElement | null;
  groups: AppMenuGroup[];
  outlets: AppMenuOutlet[];
  activeOutletId: string;
  activeOutletName: string;
  onSwitchOutlet: (id: string) => Promise<void>;
  userName: string;
  userRole: string;
  onSignOut: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const titleId = useId();
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const [pos, setPos] = useState<{
    bottom: number;
    right: number;
    maxHeight: number;
  }>({ bottom: 86, right: 16, maxHeight: 480 });

  useOverlayBack(open, onClose);

  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const updatePosition = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const panelWidth = Math.min(496, vw - 32);
      if (anchorEl && anchorEl.isConnected) {
        const rect = anchorEl.getBoundingClientRect();
        const dockEl =
          anchorEl.closest('.vdAppleDockGroup') ??
          anchorEl.closest('.mobileBottomNav') ??
          anchorEl;
        const dockRect = dockEl.getBoundingClientRect();
        const bottom = Math.max(82, vh - dockRect.top + 12);
        const preferredRight = vw - rect.right;
        const right = Math.max(
          16,
          Math.min(preferredRight, vw - panelWidth - 16),
        );
        // Let the panel grow over the (backdrop-covered) dock when the menu would otherwise be clipped.
        const panel = panelRef.current;
        const scroller = panel?.querySelector<HTMLElement>('.v8-scroll-y');
        const needed = panel && scroller
          ? panel.offsetHeight - scroller.clientHeight + scroller.scrollHeight
          : 0;
        const room = vh - bottom - 16;
        const lifted = needed > room ? Math.max(16, vh - needed - 16) : bottom;
        const finalBottom = Math.min(bottom, lifted);
        const maxHeight = Math.max(0, Math.min(Math.max(640, needed), vh - finalBottom - 16));
        setPos({ bottom: finalBottom, right, maxHeight });
      } else {
        setPos({
          bottom: 84,
          right: Math.max(16, (vw - panelWidth) / 2),
          maxHeight: Math.max(0, Math.min(640, vh - 100)),
        });
      }
    };

    updatePosition();
    const dockEl =
      anchorEl?.closest('.vdAppleDockGroup') ??
      anchorEl?.closest('.mobileBottomNav') ??
      anchorEl ??
      null;
    let ro: ResizeObserver | null = null;
    if (dockEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updatePosition);
      ro.observe(dockEl);
    }
    const rafId = window.requestAnimationFrame(updatePosition);
    const settleTimer = window.setTimeout(updatePosition, 280);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      ro?.disconnect();
      window.removeEventListener('resize', updatePosition);
    };
  }, [anchorEl, open]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const opener =
      anchorEl && anchorEl.isConnected
        ? anchorEl
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

    panelRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      // aria-modal promises a trap: keep Tab inside the panel and return to the dock trigger.
      if (event.key !== 'Tab' || !panelRef.current) return;
      if (!panelRef.current.contains(document.activeElement)) {
        event.preventDefault();
        panelRef.current.focus({ preventScroll: true });
        return;
      }
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
      if (!focusables.length) return;
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (opener && opener.isConnected && opener !== document.body) {
        requestAnimationFrame(() => opener.focus({ preventScroll: true }));
      }
    };
  }, [anchorEl, onClose, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] backdrop-blur-[4px]"
      style={{ backgroundColor: 'rgb(17 17 17 / 32%)' }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={panelRef}
        id="drawer-navigation"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        variants={dsVariants.popover}
        initial="initial"
        animate="animate"
        transition={resolveTransition(dsTransitions.popover, reducedMotion)}
        style={{
          bottom: `${pos.bottom}px`,
          right: `${pos.right}px`,
          maxHeight: `${pos.maxHeight}px`,
        }}
        className="tabletMorePopoverSurface fixed flex w-[min(460px,calc(100vw-32px))] flex-col overflow-hidden rounded-[28px] border-0 bg-[var(--vd-surface,#ffffff)] shadow-[0_28px_72px_-20px_rgb(17_17_17/30%),0_0_0_0.5px_rgb(17_17_17/8%)] focus:outline-none"
      >
        <MoreMenuHeader
          title={tx('shell.allNavMenus', 'Semua menu navigasi')}
          titleId={titleId}
          subtitle={activeOutletName}
          closeLabel={tx('shell.closeMenu', 'Tutup menu')}
          onClose={onClose}
        />

        <div className="v8-scroll-y vdNoScrollbar overscroll-contain flex min-h-0 flex-1 flex-col gap-5 p-5">
          {groups.map((group) => (
            <div key={group.label} className="flex flex-col gap-3">
              <p className="text-[13.5px] font-bold tracking-[-0.015em] text-[var(--vd-ink,#111111)]">
                {group.label}
              </p>
              <div className="moreMenuGrid moreMenuIconOnlyGrid">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={item.active ? 'page' : undefined}
                    onPointerEnter={() => item.onPrefetch?.()}
                    onFocus={() => item.onPrefetch?.()}
                    onClick={() => {
                      item.onSelect();
                      onClose();
                    }}
                    className={cn(
                      'v8-ghost-control moreMenuItem moreMenuIconAction relative flex cursor-pointer flex-col items-center justify-start gap-2 rounded-2xl border-0 bg-transparent p-1.5 text-center shadow-none transition-transform hover:scale-[1.03] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--violet-500,#7a5cd6)]',
                      item.active
                        ? 'font-semibold text-[var(--vd-ink,#111111)]'
                        : 'font-medium text-[var(--vd-ink-2,#3f4249)] hover:text-[var(--vd-ink,#111111)]',
                    )}
                  >
                    <span
                      className={cn(
                        'moreMenuTileIcon relative inline-flex size-[52px] shrink-0 items-center justify-center rounded-full transition-colors',
                        item.active
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'bg-[var(--vd-subtle)] text-[var(--vd-ink)]',
                      )}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="max-w-full text-[12px] leading-[1.28] text-balance">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Outlet switch sits after navigation so Sistem (Pengaturan) stays visible without scrolling. */}
          {outlets.length > 1 && (
            <div className="rounded-[18px] bg-[var(--vd-subtle,#f5f5f7)] p-3 shadow-none">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--vd-ink-3,#6b6e75)]">
                <Store className="size-3.5" aria-hidden="true" />
                <span>{tx('shell.switchOutlet', 'Ganti outlet')}</span>
              </div>
              <OutletPicker
                outlets={outlets}
                value={activeOutletId}
                onChange={onSwitchOutlet}
              />
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] bg-[var(--vd-surface)] px-4 py-2.5 shadow-none">
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-xs font-semibold text-[var(--vd-ink)]">
              {userName}
            </strong>
            <span className="block truncate text-[11px] font-medium text-[var(--vd-ink-2)]">
              {userRole} · {activeOutletName}
            </span>
          </div>
          {THEME_MODE_ENABLED && <ThemeSwitcher compact />}
          <button
            type="button"
            aria-label={tx('shell.signOut', 'Keluar')}
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="v8-ghost-control inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-critical-background)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-critical-foreground)] transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>{tx('shell.signOut', 'Keluar')}</span>
          </button>
        </footer>
      </motion.div>
    </div>
  );
}
