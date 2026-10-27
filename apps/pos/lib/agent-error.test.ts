import { describe, expect, it } from 'vitest';
import { printerAgentMessage } from './agent-error';

describe('pesan layanan printer', () => {
  it.each([
    'fetch failed: Fetch request has been canceled',
    'Network request failed',
    'The operation was aborted',
  ])('menyederhanakan kegagalan koneksi: %s', (message) => {
    expect(printerAgentMessage(new Error(message))).toBe(
      'Layanan printer sedang menyambung ulang.',
    );
  });

  it('mempertahankan pesan perangkat yang dapat ditindaklanjuti', () => {
    expect(printerAgentMessage(new Error('Printer kehabisan kertas.'))).toBe(
      'Printer kehabisan kertas.',
    );
  });
});
