// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

// QA-D05: a save shortly after load must not leave the old copy in sessionStorage, or the next
// page load shows stale data (e.g. the old store address) for up to 3 minutes.
it('never serves an older persisted copy after a newer write within the throttle window', async () => {
  sessionStorage.clear();
  const first = await import('./store-workspace');
  first.writeCachedData('u:o:/settings', { address: 'lama' });
  first.writeCachedData('u:o:/settings', { address: 'baru' });
  vi.resetModules(); // simulate a full page reload: fresh in-memory cache, same sessionStorage
  const reloaded = await import('./store-workspace');
  expect(reloaded.readCachedData('u:o:/settings')?.data.address ?? 'refetch').not.toBe('lama');
}, 30_000); // imports the full page module twice
