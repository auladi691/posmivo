import type { Transition, Variants } from 'motion/react';

/**
 * Calibrated starting timing constants for V8 UI transitions.
 * Kept short and interruptible so operational POS actions never feel delayed.
 */
export const V8_DURATION = {
  checkboxBounce: 0.1,
  press: 0.12,
  popover: 0.15,
  control: 0.18,
  sheetSlide: 0.2,
  stepperFade: 0.24,
  panel: 0.26,
  sheet: 0.26,
} as const;

export const V8_EASE = {
  out: [0.22, 0.61, 0.36, 1] as const,
  swift: [0.2, 0, 0, 1] as const,
  decelerate: [0, 0, 0.2, 1] as const,
} as const;

export const v8Transitions = {
  press: {
    duration: V8_DURATION.press,
    ease: V8_EASE.swift,
  } satisfies Transition,
  control: {
    duration: V8_DURATION.control,
    ease: V8_EASE.out,
  } satisfies Transition,
  tabIndicator: {
    type: 'spring',
    stiffness: 460,
    damping: 36,
    mass: 0.85,
  } satisfies Transition,
  navActivate: {
    type: 'spring',
    stiffness: 420,
    damping: 32,
  } satisfies Transition,
  dialog: {
    type: 'spring',
    stiffness: 380,
    damping: 32,
    mass: 0.9,
  } satisfies Transition,
  sheet: {
    duration: V8_DURATION.sheetSlide,
    ease: V8_EASE.decelerate,
  } satisfies Transition,
  checkboxBounce: {
    duration: V8_DURATION.checkboxBounce,
    ease: V8_EASE.swift,
  } satisfies Transition,
  popover: {
    duration: V8_DURATION.popover,
    ease: V8_EASE.out,
  } satisfies Transition,
  accordion: {
    duration: V8_DURATION.control,
    ease: V8_EASE.out,
  } satisfies Transition,
  panel: {
    duration: V8_DURATION.panel,
    ease: V8_EASE.out,
  } satisfies Transition,
  toolbar: {
    duration: V8_DURATION.panel,
    ease: V8_EASE.out,
  } satisfies Transition,
  instant: {
    duration: 0,
  } satisfies Transition,
} as const;

export function resolveTransition(
  transition: Transition,
  reducedMotion: boolean | null | undefined,
): Transition {
  return reducedMotion ? v8Transitions.instant : transition;
}

export const v8Variants = {
  dialog: {
    initial: { opacity: 0, scale: 0.97, y: 8 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.97, y: 4 },
  } satisfies Variants,
  sheet: {
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 24 },
  } satisfies Variants,
  popover: {
    initial: { opacity: 0, scale: 0.97, y: -4 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.97, y: -4 },
  } satisfies Variants,
  toolbar: {
    initial: { opacity: 0, y: -10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  } satisfies Variants,
  toast: {
    initial: { opacity: 0, y: 12, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: 8, scale: 0.98 },
  } satisfies Variants,
  sideSheet: {
    initial: { opacity: 0, x: 32 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 32 },
  } satisfies Variants,
  accordion: {
    initial: { opacity: 0, height: 0 },
    animate: { opacity: 1, height: 'auto' },
    exit: { opacity: 0, height: 0 },
  } satisfies Variants,
} as const;
