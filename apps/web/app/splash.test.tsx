// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BrandSplash } from './splash';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let host: HTMLDivElement;
let root: Root;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const motion = vi.hoisted(() => ({
  callbacks: undefined as
    { onStart: () => void; onFinish: () => void } | undefined,
}));
vi.mock('./splash-motion', () => ({
  SplashMotion: (callbacks: NonNullable<typeof motion.callbacks>) => {
    motion.callbacks = callbacks;
    return null;
  },
}));
beforeEach(() => {
  vi.useFakeTimers();
  motion.callbacks = undefined;
  document.documentElement.dataset.entry = 'cold';
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  delete document.documentElement.dataset.entry;
  sessionStorage.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('holds cold entry until playback has been visible for five seconds AND ends', () => {
  act(() => root.render(<BrandSplash />));
  advance(1000);
  act(() => motion.callbacks!.onStart());
  advance(6000);
  expect(host.querySelector('[aria-label="Memuat Posmivo"]')).not.toBeNull();
  act(() => motion.callbacks!.onFinish());
  advance(300);
  expect(host.querySelector('[aria-label="Memuat Posmivo"]')).toBeNull();
});

it('keeps the still poster under reduced motion', () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({
    matches: true,
  } as MediaQueryList);
  act(() => root.render(<BrandSplash />));
  expect(motion.callbacks).toBeUndefined();
  advance(4999);
  expect(host.querySelector('[aria-label="Memuat Posmivo"]')).not.toBeNull();
  advance(300);
  expect(host.querySelector('[aria-label="Memuat Posmivo"]')).toBeNull();
});

it('never traps the app when media stalls', () => {
  act(() => root.render(<BrandSplash />));
  advance(12_400);
  expect(host.querySelector('[aria-label="Memuat Posmivo"]')).toBeNull();
});

it('keeps the poster visible for five seconds if the video fails', () => {
  act(() => root.render(<BrandSplash />));
  act(() => motion.callbacks!.onFinish());
  advance(4999);
  expect(host.querySelector('[aria-label="Memuat Posmivo"]')).not.toBeNull();
  advance(300);
  expect(host.querySelector('[aria-label="Memuat Posmivo"]')).toBeNull();
});
