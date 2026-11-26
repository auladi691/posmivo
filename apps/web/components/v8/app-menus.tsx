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
  Check,
  LogOut,
  Store,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useOverlayBack } from '@/lib/overlay-back';
import { useOptionalI18n } from '@/lib/v8/i18n';
import { resolveTransition, v8Transitions, v8Variants } from '@/lib/v8/motion';
import { BrandLogo, OutletPicker } from '@/app/components';
import {
  MobileServiceIcon,
  hasMobileServiceIcon,
} from '@/app/mobile-home-icons';
import { ThemeSwitcher } from './navigation';
import { APPEARANCE_CUSTOMIZATION_ENABLED } from '@/app/brand-theme';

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
  return (
    <header className="moreMenuHeader">
      <span className="moreMenuMark" aria-hidden="true">
        <img src="/images/posmivo-symbol-ink.svg" alt="" width={22} height={22} />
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
      className="v8MoreMenuDialog fixed inset-0 m-0 h-dvh max-h-dvh w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-[var(--color-text-primary)]"
    >
      <motion.div
        variants={v8Variants.sheet}
        initial="initial"
        animate="animate"
        transition={resolveTransition(v8Transitions.sheet, reducedMotion)}
        className="flex h-full w-full flex-col bg-[var(--color-background-page)]"
      >
        <MoreMenuHeader
          title={tx('shell.allMenus', 'Semua menu')}
          titleId={titleId}
          closeLabel={tx('shell.closeMenu', 'Tutup menu')}
          onClose={onClose}
        />

        <div
          data-more-sheet-body
          tabIndex={-1}
          className="v8-scroll-y overscroll-contain flex min-h-0 flex-1 flex-col gap-3.5 px-4 py-3.5 pb-[calc(24px+env(safe-area-inset-bottom))] focus:outline-none"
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
                <div className="moreMenuOutlet">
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
              className="flex flex-col gap-1.5"
            >
              <h3 className="!m-0 px-1.5 text-[11px] leading-tight font-bold tracking-wider text-[var(--color-text-tertiary)] uppercase">
                {group.label}
              </h3>
              <div className="moreMenuGrid">
                {group.items.map((item) => {
                  const useIllustratedIcon = hasMobileServiceIcon(item.id);
                  return (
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
                        'v8-ghost-control flex moreMenuItem min-h-13 cursor-pointer items-center gap-2.5 rounded-[20px] px-2.5 py-2 text-left text-[13.5px] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                        item.active
                          ? 'bg-[var(--primary-soft)] font-semibold text-[var(--primary-deep)] ring-1 ring-[var(--primary-border)]'
                          : 'bg-[var(--color-background-surface)] font-medium text-[var(--color-text-primary)] shadow-[var(--shadow-card)] active:scale-[0.98]',
                      )}
                    >
                      {useIllustratedIcon ? (
                        <span
                          className="moreMenuServiceIcon inline-flex shrink-0 items-center justify-center"
                          aria-hidden="true"
                        >
                          <MobileServiceIcon id={item.id} size={38} variant="service" />
                        </span>
                      ) : (
                        <span
                          className={cn(
                            'inline-flex size-8 shrink-0 items-center justify-center rounded-full',
                            item.active
                              ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                              : 'bg-[var(--color-background-subtle)] text-[var(--color-text-secondary)]',
                          )}
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 leading-tight [overflow-wrap:anywhere]">{item.label}</span>
                      {item.active && (
                        <Check
                          className="mr-1 size-3.5 shrink-0 text-[var(--primary-deep)]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          <section
            className="mt-1 flex flex-col gap-3 rounded-[22px] bg-[var(--color-background-surface)] p-3.5 shadow-[var(--shadow-card)]"
          >
            {APPEARANCE_CUSTOMIZATION_ENABLED && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {tx('shell.appearanceTheme', 'Tema tampilan')}
                </span>
                <ThemeSwitcher />
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="v8-ghost-control flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-full bg-[var(--color-background-subtle)] py-1.5 pr-1.5 pl-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-sm font-bold text-[var(--color-text-primary)]">
                  {userName}
                </strong>
                <span className="block truncate text-[11px] font-medium text-[var(--color-text-secondary)]">
                  {userRole} · {tx('shell.signOut', 'Keluar')}
                </span>
              </span>
              <span
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-critical-action,#ef4444)] text-white"
                aria-hidden="true"
              >
                <LogOut className="size-4" />
              </span>
            </button>
          </section>
        </div>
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
      const panelWidth = Math.min(436, vw - 32);
      if (anchorEl && anchorEl.isConnected) {
        const rect = anchorEl.getBoundingClientRect();
        const dockEl = anchorEl.closest('.mobileBottomNav') ?? anchorEl;
        const dockRect = dockEl.getBoundingClientRect();
        const bottom = Math.max(82, vh - dockRect.top + 12);
        const preferredRight = vw - rect.right;
        const right = Math.max(
          16,
          Math.min(preferredRight, vw - panelWidth - 16),
        );
        const maxHeight = Math.max(0, Math.min(620, vh - bottom - 16));
        setPos({ bottom, right, maxHeight });
      } else {
        setPos({
          bottom: 86,
          right: Math.max(16, (vw - panelWidth) / 2),
          maxHeight: Math.max(0, Math.min(600, vh - 102)),
        });
      }
    };

    updatePosition();
    const dockEl = anchorEl?.closest('.mobileBottomNav') ?? anchorEl ?? null;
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
      className="fixed inset-0 z-[70]"
      style={{ backgroundColor: 'var(--color-overlay)' }}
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
        variants={v8Variants.popover}
        initial="initial"
        animate="animate"
        transition={resolveTransition(v8Transitions.popover, reducedMotion)}
        style={{
          bottom: `${pos.bottom}px`,
          right: `${pos.right}px`,
          maxHeight: `${pos.maxHeight}px`,
        }}
        className="fixed flex w-[min(436px,calc(100vw-32px))] flex-col overflow-hidden rounded-[28px] border-0 bg-[var(--color-background-page)] shadow-[var(--shadow-float)] focus:outline-none"
      >
        <MoreMenuHeader
          title={tx('shell.allNavMenus', 'Semua menu navigasi')}
          titleId={titleId}
          subtitle={activeOutletName}
          closeLabel={tx('shell.closeMenu', 'Tutup menu')}
          onClose={onClose}
        />

        <div className="v8-scroll-y overscroll-contain flex min-h-0 flex-1 flex-col gap-3.5 p-3.5">
          {outlets.length > 1 && (
            <div className="rounded-[18px] bg-[var(--color-background-surface)] p-3 shadow-[var(--shadow-card)]">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[var(--color-text-tertiary)] uppercase">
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

          {groups.map((group) => (
            <div key={group.label} className="flex flex-col gap-2">
              <p className="px-1.5 text-[11px] font-bold tracking-wider text-[var(--color-text-tertiary)] uppercase">
                {group.label}
              </p>
              <div className="moreMenuGrid">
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
                      'v8-ghost-control flex moreMenuItem min-h-12 cursor-pointer items-center gap-2 rounded-full px-2.5 py-2 text-left text-[13.5px] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                      item.active
                        ? 'bg-[var(--primary-soft)] font-semibold text-[var(--primary-deep)] ring-1 ring-[var(--primary-border)]'
                        : 'bg-[var(--color-background-surface)] font-medium text-[var(--color-text-primary)] shadow-[var(--shadow-card)] hover:bg-[var(--color-background-hover)]',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex size-8 shrink-0 items-center justify-center rounded-full',
                        item.active
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'bg-[var(--color-background-subtle)] text-[var(--color-text-secondary)]',
                      )}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1 leading-tight [overflow-wrap:anywhere]">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <footer className="flex items-center justify-end gap-2.5 bg-[var(--color-background-surface)] px-3.5 py-3 shadow-[0_-4px_18px_rgb(11_12_13/4%)]">
          {APPEARANCE_CUSTOMIZATION_ENABLED && <ThemeSwitcher className="mr-auto" compact />}
          <button
            type="button"
            aria-label={tx('shell.signOut', 'Keluar')}
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="v8-ghost-control flex min-h-11 max-w-[230px] cursor-pointer items-center gap-2.5 rounded-full bg-[var(--color-background-subtle)] py-1 pr-1 pl-3.5 text-left transition-colors hover:bg-[var(--color-background-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-xs font-bold text-[var(--color-text-primary)]">
                {userName}
              </strong>
              <span className="block truncate text-[11px] font-medium text-[var(--color-text-secondary)]">
                {userRole} · {tx('shell.signOut', 'Keluar')}
              </span>
            </span>
            <span
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-critical-action,#ef4444)] text-white"
              aria-hidden="true"
            >
              <LogOut className="size-4" />
            </span>
          </button>
        </footer>
      </motion.div>
    </div>
  );
}
