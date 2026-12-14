'use client';

import {
  useEffect,
  type ReactNode,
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
  opensDialog?: boolean;
  isPhoneOnly?: boolean;
  isTabletOnly?: boolean;
  isCenterCta?: boolean;
  onPrefetch?: () => void;
  onSelect: () => void;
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

    const homeWorkspace = () => resetKey === 'dashboard'
      ? document.querySelector<HTMLElement>('.vdHome > .workspace')
      : null;

    const syncScroll = () => {
      rafId = 0;
      const y = Math.max(0, window.scrollY, homeWorkspace()?.scrollTop ?? 0);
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

    const syncWorkspace = (event: Event) => {
      if (event.target === homeWorkspace()) scheduleSync();
    };

    syncScroll();
    document.addEventListener('scroll', syncWorkspace, { capture: true, passive: true });
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('scroll', syncWorkspace, true);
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
  onExpand,
}: {
  items: FloatingDockItem[];
  compact: boolean;
  onExpand: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const lensLayout = reducedMotion ? undefined : 'vd-dock-active-pill';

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
                data-nav-id={item.id}
                type="button"
                className={`bottomNavItem ${item.isPhoneOnly ? 'bottomNavPhoneOnly ' : ''}${item.isTabletOnly ? 'bottomNavTabletOnly ' : ''}${item.isCenterCta ? 'bottomNavCenterCta ' : ''}${item.active ? 'active' : ''}`}
                aria-current={item.active ? 'page' : undefined}
                aria-haspopup={item.opensDialog ? 'dialog' : undefined}
                onPointerDown={item.onPrefetch}
                onFocus={item.onPrefetch}
                onClick={() => {
                  onExpand();
                  item.onSelect();
                }}
              >
                {item.active && (
                  <motion.span
                    layoutId={lensLayout}
                    layout={reducedMotion ? false : 'position'}
                    transition={DOCK_SPRING}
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

        </div>
      </div>
    </MotionConfig>
  );
}
