'use client';

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  AnimatePresence,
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

const LABEL_ENTER = {
  duration: 0.2,
  delay: 0.05,
  ease: [0.22, 1, 0.36, 1] as const,
};

const LABEL_EXIT = {
  duration: 0.11,
  ease: [0.4, 0, 1, 1] as const,
};

/**
 * Smooth, hysteretic scroll-intent hook driving mobile/tablet dock morphing
 * without frame-by-frame CSS layout thrashing or momentum micro-reversal jitter.
 */
export function useDockScrollState(disabled: boolean, resetKey: string) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (disabled) {
      setCompact(false);
      root.removeAttribute('data-nav-compact');
      root.removeAttribute('data-nav-scrolling');
      return;
    }

    let lastY = Math.max(0, window.scrollY);
    let anchorY = lastY;
    let activeScroller: EventTarget | null = window;
    let rafId = 0;
    let pendingTarget: EventTarget | null = window;
    let idleTimer = 0;
    let pointerDown = false;
    let pendingIdleExpand = false;
    let isCompact = false;
    let lastToggleAt = 0;

    const clearIdle = () => {
      if (idleTimer) {
        window.clearTimeout(idleTimer);
        idleTimer = 0;
      }
    };

    const applyCompact = (next: boolean, force = false) => {
      if (isCompact === next) return;
      const now = performance.now();
      // Cooldown prevents momentum micro-bounces from double-triggering mid-spring
      if (!force && now - lastToggleAt < 220) return;
      lastToggleAt = now;
      isCompact = next;
      setCompact(next);
      root.toggleAttribute('data-nav-compact', next);
    };

    const scheduleIdleRestore = () => {
      clearIdle();
      idleTimer = window.setTimeout(() => {
        idleTimer = 0;
        if (pointerDown) {
          pendingIdleExpand = true;
          return;
        }
        pendingIdleExpand = false;
        applyCompact(false, true);
      }, 1500);
    };

    const getScrollMetrics = (target: EventTarget | null) => {
      if (
        target instanceof HTMLElement &&
        target !== document.documentElement &&
        target !== document.body
      ) {
        if (
          target.closest(
            'dialog, [role="dialog"], .topbarPopover, .tableWrap, .mobileHomeQuickRail, .mobileBottomNav, .cartLines',
          )
        ) {
          return null;
        }
        const maxScroll = Math.max(0, target.scrollHeight - target.clientHeight);
        if (maxScroll < 140 || target.clientHeight < 220) return null;
        return {
          isWindow: false,
          y: Math.min(maxScroll, Math.max(0, target.scrollTop)),
          maxScroll,
        };
      }
      const docEl = document.scrollingElement ?? document.documentElement;
      const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
      return {
        isWindow: true,
        y: Math.min(maxScroll, Math.max(0, window.scrollY)),
        maxScroll,
      };
    };

    const syncScroll = () => {
      rafId = 0;
      const target = pendingTarget;
      const metrics = getScrollMetrics(target);
      if (!metrics) return;

      const { isWindow, y, maxScroll } = metrics;
      const wasPageScrolled = root.hasAttribute('data-page-scrolled');
      root.toggleAttribute('data-page-scrolled', wasPageScrolled ? y > 6 : y > 18);

      if (isWindow) {
        const threshold = window.innerWidth < 768 ? 104 : 172;
        const wasHeroScrolled = root.hasAttribute('data-hero-scrolled');
        root.toggleAttribute(
          'data-hero-scrolled',
          wasHeroScrolled ? y > threshold - 18 : y > threshold,
        );
      }

      if (maxScroll < 140) {
        clearIdle();
        pendingIdleExpand = false;
        applyCompact(false, true);
        lastY = y;
        anchorY = y;
        activeScroller = target;
        return;
      }

      if (target !== activeScroller) {
        activeScroller = target;
        lastY = y;
        anchorY = y;
      }

      const nearTop = y <= 40;
      const nearBottom = y >= maxScroll - 64;
      if (nearTop || nearBottom) {
        clearIdle();
        pendingIdleExpand = false;
        applyCompact(false, true);
        anchorY = y;
        lastY = y;
        return;
      }

      const moved = Math.abs(y - lastY);
      if (moved < 2) return;

      pendingIdleExpand = false;
      const directionChanged =
        (y > lastY && lastY < anchorY) || (y < lastY && lastY > anchorY);
      if (directionChanged) {
        anchorY = lastY;
      }

      const deltaFromAnchor = y - anchorY;
      if (deltaFromAnchor >= 30 && y > 92) {
        applyCompact(true);
        anchorY = y;
        scheduleIdleRestore();
      } else if (deltaFromAnchor <= -20) {
        clearIdle();
        applyCompact(false);
        anchorY = y;
      } else if (isCompact) {
        scheduleIdleRestore();
      }
      lastY = y;
    };

    const scheduleSync = (target: EventTarget | null) => {
      pendingTarget = target;
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncScroll);
      }
    };

    const onWindowScroll = () => scheduleSync(window);
    const onCaptureScroll = (event: Event) => {
      const target = event.target;
      if (
        target === document ||
        target === document.documentElement ||
        target === document.body
      ) {
        scheduleSync(window);
        return;
      }
      if (target instanceof HTMLElement) {
        scheduleSync(target);
      }
    };
    const onPointerStart = () => {
      pointerDown = true;
    };
    const onPointerEnd = () => {
      pointerDown = false;
      if (pendingIdleExpand) {
        pendingIdleExpand = false;
        clearIdle();
        idleTimer = window.setTimeout(() => {
          idleTimer = 0;
          applyCompact(false, true);
        }, 360);
      }
    };

    applyCompact(false, true);
    syncScroll();
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    document.addEventListener('scroll', onCaptureScroll, {
      passive: true,
      capture: true,
    });
    window.addEventListener('resize', onWindowScroll, { passive: true });
    window.addEventListener('pointerdown', onPointerStart, { passive: true });
    window.addEventListener('pointerup', onPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onPointerEnd, { passive: true });
    window.addEventListener('touchstart', onPointerStart, { passive: true });
    window.addEventListener('touchend', onPointerEnd, { passive: true });
    window.addEventListener('touchcancel', onPointerEnd, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      clearIdle();
      window.removeEventListener('scroll', onWindowScroll);
      document.removeEventListener('scroll', onCaptureScroll, true);
      window.removeEventListener('resize', onWindowScroll);
      window.removeEventListener('pointerdown', onPointerStart);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('touchstart', onPointerStart);
      window.removeEventListener('touchend', onPointerEnd);
      window.removeEventListener('touchcancel', onPointerEnd);
      root.removeAttribute('data-nav-compact');
      root.removeAttribute('data-nav-scrolling');
      root.removeAttribute('data-hero-scrolled');
    };
  }, [disabled, resetKey]);

  return {
    compact,
    expandNow: () => {
      setCompact(false);
      document.documentElement.removeAttribute('data-nav-compact');
    },
  };
}

/**
 * Apple Liquid Glass Floating Navigation Dock (Mobile & Tablet):
 * Powered by Motion (`motion/react`) FLIP layout springs + shared active pill
 * so scroll compact/expand and tab switching run on the GPU compositor with zero layout jank.
 */
export function FloatingLiquidDock({
  items,
  moreAction,
  compact,
  onExpand,
}: {
  items: FloatingDockItem[];
  moreAction: FloatingDockMoreAction;
  compact: boolean;
  onExpand: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const groupRef = useRef<HTMLDivElement | null>(null);

  const effectiveCompact = compact && !hovered && !focused;
  const springTransition = reducedMotion ? { duration: 0.01 } : DOCK_SPRING;

  return (
    <MotionConfig reducedMotion="user">
      <div className="vdDockAnchor">
        <motion.div
          ref={groupRef}
          layout={!reducedMotion}
          transition={springTransition}
          animate={{
            y: effectiveCompact ? 3 : 0,
          }}
          className={`vdAppleDockGroup${effectiveCompact ? ' isCompact' : ''}`}
          onMouseEnter={() => {
            if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
              setHovered(true);
            }
          }}
          onMouseLeave={() => setHovered(false)}
          onFocus={(event) => {
            if (
              event.target instanceof HTMLElement &&
              event.target.matches(':focus-visible')
            ) {
              setFocused(true);
            }
          }}
          onBlur={(event) => {
            if (!groupRef.current?.contains(event.relatedTarget as Node | null)) {
              setFocused(false);
            }
          }}
        >
          <motion.nav
            layout={!reducedMotion}
            transition={springTransition}
            style={{ borderRadius: 9999 }}
            className={`mobileBottomNav v8-glass-nav vdMotionDock vdAppleGlassPill${effectiveCompact ? ' isCompact' : ''}`}
            aria-label="Navigasi utama"
          >
            {items.map((item) => (
              <motion.button
                key={item.id}
                type="button"
                layout={!reducedMotion ? 'position' : false}
                transition={springTransition}
                whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                className={`bottomNavItem ${item.isPhoneOnly ? 'bottomNavPhoneOnly ' : ''}${item.isTabletOnly ? 'bottomNavTabletOnly ' : ''}${item.isCenterCta ? 'bottomNavCenterCta ' : ''}${item.active ? 'active' : ''}`}
                aria-current={item.active ? 'page' : undefined}
                aria-label={effectiveCompact ? item.label : undefined}
                onPointerDown={() => item.onPrefetch?.()}
                onClick={() => {
                  onExpand();
                  item.onSelect();
                }}
              >
                {item.active && (
                  <motion.span
                    layoutId="vd-dock-active-pill"
                    transition={springTransition}
                    style={{ borderRadius: 9999 }}
                    className="vdDockActiveBg vdAppleGlassLens"
                    aria-hidden="true"
                  />
                )}
                <motion.span
                  layout={!reducedMotion ? 'position' : false}
                  transition={springTransition}
                  className="bottomNavIcon"
                >
                  {item.icon}
                </motion.span>
                <AnimatePresence initial={false} mode="popLayout">
                  {!effectiveCompact && (
                    <motion.span
                      key={`${item.id}-label`}
                      initial={
                        reducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, scale: 0.88 }
                      }
                      animate={{
                        opacity: 1,
                        scale: 1,
                        transition: reducedMotion ? { duration: 0.01 } : LABEL_ENTER,
                      }}
                      exit={
                        reducedMotion
                          ? { opacity: 0, transition: { duration: 0.01 } }
                          : { opacity: 0, scale: 0.86, transition: LABEL_EXIT }
                      }
                      className="bottomNavLabel"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            ))}
          </motion.nav>

          <motion.button
            ref={moreAction.triggerRef}
            type="button"
            layout={!reducedMotion}
            transition={springTransition}
            whileTap={reducedMotion ? undefined : { scale: 0.92 }}
            style={{ borderRadius: 9999 }}
            className={`vdAppleGlassOrb${moreAction.isTabletOnly ? ' bottomNavTabletOnly' : ''}${moreAction.active ? ' isActive' : ''}${moreAction.menuOpen ? ' isMenuOpen' : ''}${effectiveCompact ? ' isCompact' : ''}`}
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
          </motion.button>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
