import { beforeEach, describe, expect, it, vi } from 'vitest';
let connection: typeof import('./server-connection');
beforeEach(async () => {
  vi.resetModules();
  connection = await import('./server-connection');
});
const queue = { pending: 0, failed: 0, conflict: 0, total: 0 };
describe('koneksi server', () => {
  it('tidak menyebut terhubung sebelum server memberi respons', () => {
    expect(
      connection.connectionPresentation(
        true,
        connection.serverSnapshot(),
        queue,
      ).text,
    ).toBe('Memeriksa');
  });
  it('membedakan internet, server, dan antrean sinkronisasi', () => {
    connection.finishServerRequest(connection.beginServerRequest(), true);
    expect(
      connection.connectionPresentation(
        false,
        connection.serverSnapshot(),
        queue,
      ).text,
    ).toBe('Offline');
    expect(
      connection.connectionPresentation(true, connection.serverSnapshot(), {
        ...queue,
        pending: 2,
        total: 2,
      }).text,
    ).toBe('2 menunggu');
    expect(
      connection.connectionPresentation(true, connection.serverSnapshot(), {
        ...queue,
        failed: 1,
        total: 1,
      }).text,
    ).toBe('Perlu tinjau');
    expect(
      connection.connectionPresentation(true, connection.serverSnapshot(), {
        pending: 4,
        failed: 1,
        conflict: 2,
        total: 7,
      }).detail,
    ).toBe('3 pesanan perlu ditinjau sebelum dikirim.');
    connection.finishServerRequest(connection.beginServerRequest(), false);
    expect(
      connection.connectionPresentation(
        true,
        connection.serverSnapshot(),
        queue,
      ).text,
    ).toBe('Server terputus');
  });
  it('mengabaikan kegagalan permintaan lama setelah permintaan baru berhasil', () => {
    const old = connection.beginServerRequest();
    const current = connection.beginServerRequest();
    connection.finishServerRequest(current, true);
    connection.finishServerRequest(old, false);
    expect(connection.serverSnapshot().state).toBe('connected');
  });
  it('memulihkan status setelah server kembali dan melepaskan subscription', () => {
    const listener = vi.fn();
    const stop = connection.subscribeServer(listener);
    connection.finishServerRequest(connection.beginServerRequest(), false);
    connection.finishServerRequest(connection.beginServerRequest(), true);
    expect(connection.serverSnapshot().lastSuccess).toBeGreaterThan(0);
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
    connection.finishServerRequest(connection.beginServerRequest(), true);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
