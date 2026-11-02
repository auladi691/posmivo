import { afterEach, describe, expect, it, vi } from 'vitest';
import { waitForStartupShell } from './shell-refresh';
afterEach(() => vi.useRealTimers());
describe('UI shell refresh before offline WebView startup', () => {
  it('waits for fresh assets when they finish before the deadline', async () => {
    vi.useFakeTimers();
    let finish!: () => void;
    const refresh = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const loaded = vi.fn();
    const work = waitForStartupShell(refresh).then(loaded);
    await vi.advanceTimersByTimeAsync(1000);
    expect(loaded).not.toHaveBeenCalled();
    finish();
    await work;
    expect(loaded).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('loads the existing shell after two seconds without cancelling the safe background refresh', async () => {
    vi.useFakeTimers();
    let finish!: () => void;
    const refreshed = vi.fn();
    const refresh = new Promise<void>((resolve) => {
      finish = resolve;
    }).then(refreshed);
    const loaded = vi.fn();
    const work = waitForStartupShell(refresh).then(loaded);
    await vi.advanceTimersByTimeAsync(2000);
    await work;
    expect(loaded).toHaveBeenCalledOnce();
    expect(refreshed).not.toHaveBeenCalled();
    finish();
    await refresh;
    expect(refreshed).toHaveBeenCalledOnce();
  });
  it('does not block offline startup or leave a timer after a failed refresh', async () => {
    vi.useFakeTimers();
    await expect(
      waitForStartupShell(Promise.reject(new Error('offline'))),
    ).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });
});
