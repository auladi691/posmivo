'use client';

import {
  useEffect,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  MotionConfig,
  motion,
  useReducedMotion,
} from 'motion/react';

export interface FloatingDockItem {
  id: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  isPhoneOnly?: boolean;
  isTabletOnly?: boolean;
  isCenterCta?: boolean;
  onPrefetch?: () => void;
  onSelect: () => void;
}

export interface FloatingDockMoreAction {
  active: boolean;
  menuOpen: boolean;
  isTabletOnly?: boolean;
  label: string;
  icon: ReactNode;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onToggle: () => void;
}

/**
 * Critically damped Apple iOS/iPadOS spring (zeta ~0.95):
 * immediate lift-off, zero rubbery overshoot, and 100% interruptible mid-scroll.
 */
const DOCK_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.78,
};

/**
 * Lightweight passive scroll-state hook for topbar glass transitions only.
 * The floating Apple Liquid Glass dock stays steady in its normal expanded
 * layout (no scroll-collapse morphing) for zero stutter across Tablet & Mobile.
 */
export function useDockScrollState(disabled: boolean, resetKey: string) {
  useEffect(() => {
    const root = document.documentElement;
    root.removeAttribute('data-nav-compact');
    root.removeAttribute('data-nav-scrolling');
    if (disabled) {
      root.removeAttribute('data-hero-scrolled');
      root.removeAttribute('data-page-scrolled');
      return;
    }

    let rafId = 0;

    const syncScroll = () => {
      rafId = 0;
      const y = Math.max(0, window.scrollY);
      const wasPageScrolled = root.hasAttribute('data-page-scrolled');
      root.toggleAttribute('data-page-scrolled', wasPageScrolled ? y > 6 : y > 18);

      const threshold = window.innerWidth < 768 ? 104 : 172;
      const wasHeroScrolled = root.hasAttribute('data-hero-scrolled');
      root.toggleAttribute(
        'data-hero-scrolled',
        wasHeroScrolled ? y > threshold - 18 : y > threshold,
      );
    };

    const scheduleSync = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncScroll);
      }
    };

    syncScroll();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      root.removeAttribute('data-nav-compact');
      root.removeAttribute('data-nav-scrolling');
      root.removeAttribute('data-hero-scrolled');
      root.removeAttribute('data-page-scrolled');
    };
  }, [disabled, resetKey]);

  return {
    compact: false,
    expandNow: () => {
      document.documentElement.removeAttribute('data-nav-compact');
    },
  };
}

/**
 * Apple Liquid Glass Floating Navigation Dock (Mobile & Tablet):
 * Steady normal state with smooth active glass lens glide and zero scroll jank.
 */
export function FloatingLiquidDock({
  items,
  moreAction,
  onExpand,
}: {
  items: FloatingDockItem[];
  moreAction: FloatingDockMoreAction;
  compact: boolean;
  onExpand: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const springTransition = reducedMotion ? { duration: 0.01 } : DOCK_SPRING;

  return (
    <MotionConfig reducedMotion="user">
      <div className="vdDockAnchor">
        <div className="vdAppleDockGroup">
          <nav
            style={{ borderRadius: 9999 }}
            className="mobileBottomNav v8-glass-nav vdMotionDock vdAppleGlassPill"
            aria-label="Navigasi utama"
          >
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`bottomNavItem ${item.isPhoneOnly ? 'bottomNavPhoneOnly ' : ''}${item.isTabletOnly ? 'bottomNavTabletOnly ' : ''}${item.isCenterCta ? 'bottomNavCenterCta ' : ''}${item.active ? 'active' : ''}`}
                aria-current={item.active ? 'page' : undefined}
                onPointerDown={() => item.onPrefetch?.()}
                onClick={() => {
                  onExpand();
                  item.onSelect();
                }}
              >
                {item.active && (
                  <motion.span
                    layoutId="vd-dock-active-pill"
                    layout={!reducedMotion ? 'position' : false}
                    transition={springTransition}
                    style={{ borderRadius: 9999 }}
                    className="vdDockActiveBg vdAppleGlassLens"
                    aria-hidden="true"
                  />
                )}
                <span className="bottomNavIcon">{item.icon}</span>
                <span className="bottomNavLabel">{item.label}</span>
              </button>
            ))}
          </nav>

          <button
            ref={moreAction.triggerRef}
            type="button"
            style={{ borderRadius: 9999 }}
            className={`vdAppleGlassOrb${moreAction.isTabletOnly ? ' bottomNavTabletOnly' : ''}${moreAction.active ? ' isActive' : ''}${moreAction.menuOpen ? ' isMenuOpen' : ''}`}
            aria-label={moreAction.label}
            title={moreAction.label}
            aria-controls="drawer-navigation"
            aria-haspopup="dialog"
            aria-expanded={moreAction.menuOpen}
            onClick={() => {
              onExpand();
              moreAction.onToggle();
            }}
          >
            <span className="vdAppleOrbIcon" aria-hidden="true">
              {moreAction.icon}
            </span>
            {moreAction.active && (
              <span className="vdAppleOrbDot" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </MotionConfig>
  );
}
