import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, next, reset, save, steps, summary } from './app/demo-model.ts';

const store = new Map<string, string>();
globalThis.sessionStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
} as Storage;

test('demo selesai dengan kas cocok: awal Rp100.000, jual Rp20.000, akhir Rp120.000, selisih Rp0', () => {
  let state = { step: 0 };
  for (let i = 0; i < 10; i++) state = next(state);
  assert.equal(state.step, steps.length - 1);
  assert.deepEqual(summary(state), { cart: 1, sales: 20_000, expected: 120_000, counted: 120_000, difference: 0, total: 20_000, done: true });
});

test('belum ada penjualan sebelum pembayaran dicatat', () => {
  assert.equal(summary({ step: 2 }).sales, 0);
  assert.equal(summary({ step: 2 }).total, 20_000);
  assert.equal(summary({ step: 3 }).sales, 20_000);
});

test('langkah bertahan saat dimuat ulang dan ulangi demo menghapusnya', () => {
  save({ step: 3 });
  assert.equal(load().step, 3);
  assert.equal(reset().step, 0);
  assert.equal(load().step, 0);
});

test('nilai tersimpan yang rusak kembali ke langkah pertama', () => {
  store.set('posmivo:demo:step', '99');
  assert.equal(load().step, 0);
});

test('simulasi tetap berjalan saat penyimpanan diblokir', () => {
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new DOMException('Blocked', 'SecurityError'); } });
  assert.equal(load().step, 0);
  save(next(load()));
  assert.equal(reset().step, 0);
});
