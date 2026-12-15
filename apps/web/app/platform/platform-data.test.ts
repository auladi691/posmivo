import { describe, expect, it } from 'vitest';
import { sourceError, sourceLoading, sourceOk } from './platform-data';

describe('platform source status', () => {
  it('keeps error distinct from empty data', () => {
    const error = sourceError<string[]>(new Error('jaringan terputus'));
    expect(error.status).toBe('error');
    expect(error).not.toMatchObject({ data: [] });
  });

  it('marks successful load with a sync time', () => {
    const ok = sourceOk([1, 2]);
    expect(ok.status).toBe('ok');
    if (ok.status === 'ok') {
      expect(ok.data).toEqual([1, 2]);
      expect(ok.syncedAt).toBeGreaterThan(0);
    }
  });

  it('starts loading without data', () => {
    expect(sourceLoading<number[]>().status).toBe('loading');
  });
});
