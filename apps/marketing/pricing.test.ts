import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { proCost, customHref, recommend } from './app/pricing-model';

test('biaya Pro mengikuti jumlah outlet 1–3, 4+ tanpa harga fiktif', () => {
  assert.equal(proCost(1), 49_000);
  assert.equal(proCost(2), 98_000);
  assert.equal(proCost(3), 147_000);
  assert.equal(proCost(4), null);
  assert.equal(proCost(0), null);
});

test('tautan Custom membawa jumlah outlet, 4 untuk 4+', () => {
  assert.equal(customHref(2), '/hubungi-kami/?outlet=2#custom');
  assert.equal(customHref(4), '/hubungi-kami/?outlet=4#custom');
});

test('rekomendasi: jawaban belum lengkap tidak menghasilkan paket', () => {
  assert.equal(recommend({ accounts: 2, needs: ['kasir'] }), null);
  assert.equal(recommend({ outlets: 1, needs: ['kasir'] }), null);
  assert.equal(recommend({ outlets: 1, accounts: 2, needs: [] }), null);
});

test('rekomendasi: Free hanya untuk 1 outlet, maksimal 2 akun, kebutuhan dasar', () => {
  const r = recommend({ outlets: 1, accounts: 2, needs: ['kasir', 'qrUmum', 'shift'] });
  assert.equal(r?.plan, 'free');
  assert.deepEqual(r?.reasons, ['Kamu bisa mencatat penjualan dan mengelola stok produk jadi tanpa biaya langganan.']);
});

test('rekomendasi: pemilik + pelayan diarahkan ke Pro lewat pilihan peran', () => {
  const r = recommend({ outlets: 1, accounts: 2, needs: ['kasir', 'peran'] });
  assert.equal(r?.plan, 'pro');
  assert.deepEqual(r?.reasons, ['Kamu ingin memakai peran tambahan seperti pelayan atau manajer.', 'Biayanya Rp49.000 per bulan.']);
});

test('rekomendasi: batas akun 2/3/30/31', () => {
  assert.equal(recommend({ outlets: 1, accounts: 2, needs: ['kasir'] })?.plan, 'free');
  assert.equal(recommend({ outlets: 1, accounts: 3, needs: ['kasir'] })?.plan, 'pro');
  assert.equal(recommend({ outlets: 1, accounts: 30, needs: ['kasir'] })?.plan, 'pro');
  const custom = recommend({ outlets: 1, accounts: 31, needs: ['kasir'] });
  assert.equal(custom?.plan, 'custom');
  assert.deepEqual(custom?.reasons, ['Tim kamu membutuhkan lebih dari 30 akun di satu outlet.', 'Kami bisa membahas pilihan Custom bersama kamu.']);
});

test('rekomendasi: batas produk 50/51 lewat pilihan kebutuhan', () => {
  assert.equal(recommend({ outlets: 1, accounts: 2, needs: ['kasir'] })?.plan, 'free');
  assert.equal(recommend({ outlets: 1, accounts: 2, needs: ['produk'] })?.plan, 'pro');
});

test('rekomendasi: batas outlet 1/2/3/4+ dan alasan sesuai jawaban', () => {
  const two = recommend({ outlets: 2, accounts: 2, needs: ['qrMeja'] });
  assert.equal(two?.plan, 'pro');
  assert.deepEqual(two?.reasons, ['Kamu mengelola 2 outlet.', 'Kamu ingin memakai QR per meja.', 'Biayanya Rp98.000 per bulan.']);
  assert.deepEqual(recommend({ outlets: 3, accounts: 30, needs: ['kasir'] })?.reasons, [
    'Kamu mengelola 3 outlet.',
    'Tim terbesarmu membutuhkan 3–30 akun.',
    'Biayanya Rp147.000 per bulan.',
  ]);
  assert.deepEqual(recommend({ outlets: 4, accounts: 2, needs: ['kasir'] })?.reasons, [
    'Kamu mengelola 4 outlet atau lebih.',
    'Kami bisa membahas pilihan Custom bersama kamu.',
  ]);
});

test('rekomendasi: prioritas Custom, lalu Pro, lalu Free', () => {
  assert.equal(recommend({ outlets: 2, accounts: 31, needs: ['khusus', 'resep'] })?.plan, 'custom');
  assert.deepEqual(recommend({ outlets: 1, accounts: 2, needs: ['khusus', 'resep'] })?.reasons, [
    'Kamu punya kebutuhan khusus.',
    'Kami bisa membahas pilihan Custom bersama kamu.',
  ]);
  assert.deepEqual(recommend({ outlets: 1, accounts: 2, needs: ['meja', 'resep', 'laporan'] })?.reasons, [
    'Kamu ingin memakai tagihan meja terbuka, resep dan stok bahan, dan rekap shift atau laporan per outlet.',
    'Biayanya Rp49.000 per bulan.',
  ]);
});

test('rekomendasi: belum yakin tanpa pemicu paket diarahkan ke perbandingan', () => {
  assert.equal(recommend({ outlets: 1, accounts: 2, needs: ['kasir', 'bantuan'] })?.plan, 'compare');
  assert.equal(recommend({ outlets: 2, accounts: 2, needs: ['bantuan'] })?.plan, 'pro');
});

test('tautan Custom tanpa jumlah outlet untuk kartu paket', () => {
  assert.equal(customHref(), '/hubungi-kami/#custom');
});

// ---------- UI (happy-dom dari apps/web, tanpa framework) ----------
import { Window } from '../web/node_modules/happy-dom/lib/index.js';
import * as React from 'react';

const win = new Window({ url: 'http://localhost/harga/' });
Object.defineProperty(globalThis, 'navigator', { value: win.navigator, configurable: true });
Object.assign(globalThis, { window: win, document: win.document, HTMLElement: win.HTMLElement, Element: win.Element, Node: win.Node, MouseEvent: win.MouseEvent, CustomEvent: win.CustomEvent, getComputedStyle: win.getComputedStyle.bind(win), requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0), cancelAnimationFrame: clearTimeout, React, IS_REACT_ACT_ENVIRONMENT: true });

after(() => win.happyDOM.close());

const access = { free: 'https://kasir.example/?daftar=free', pro: 'https://kasir.example/?daftar=pro', login: 'https://kasir.example/' };

async function mount(node: React.ReactElement) {
  const { createRoot } = await import('react-dom/client');
  const host = document.createElement('div');
  document.body.replaceChildren(host);
  const root = createRoot(host);
  await React.act(async () => root.render(node));
  return host;
}
const events = () => ((window as unknown as { posmivoEvents?: { name: string; category?: string }[] }).posmivoEvents ??= []);
const click = (el: Element | null | undefined) => React.act(async () => { (el as HTMLElement).click(); await new Promise((r) => setTimeout(r, 0)); });
const radio = (host: Element, group: string, value: string) => host.querySelector(`[role=radiogroup][aria-label="${group}"] input[value="${value}"]`);
const byText = (host: Element, sel: string, text: string) => [...host.querySelectorAll(sel)].find((e) => e.textContent?.trim() === text);
const text = (el: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

test('Plans: tiga kartu dengan harga dan tujuan, tanpa section, judul halaman, atau id', async () => {
  const { Plans } = await import('./app/plans');
  const host = await mount(React.createElement(Plans, { access }));
  assert.equal(host.querySelectorAll('section, h1, h2, [id]').length, 0);
  assert.deepEqual([...host.querySelectorAll('h3')].map(text), ['Free', 'Pro', 'Custom']);
  assert.match(text(host), /Rp0 tanpa batas waktu/);
  assert.match(text(host), /Rp49\.000 per outlet per bulan/);
  assert.deepEqual([...host.querySelectorAll('a')].map((a) => a.getAttribute('href')), [access.free, access.pro, '/hubungi-kami/#custom']);
});

test('Pricing: satu h1, kalkulator 1/2/3/4+ dan pengumuman hasil', async () => {
  const { Pricing } = await import('./app/pricing');
  const host = await mount(React.createElement(Pricing, { access }));
  assert.equal(host.querySelectorAll('h1').length, 1);
  assert.ok(!host.querySelector('main'));
  assert.deepEqual([...host.querySelectorAll('.plan[id]')].map((e) => e.id), ['free', 'pro', 'custom']);
  const result = host.querySelector('#kalkulator [aria-live]');
  assert.match(text(result), /1 × Rp49\.000 = Rp49\.000 per bulan/);
  assert.ok(byText(host, '#kalkulator a', 'Cek apakah Free sudah cukup'));
  events().length = 0;

  await click(radio(host, 'Jumlah outlet', '2'));
  assert.match(text(result), /2 × Rp49\.000 = Rp98\.000 per bulan/);
  assert.equal(byText(host, '#kalkulator a', 'Cek apakah Free sudah cukup'), undefined);
  assert.equal(byText(host, '#kalkulator a', 'Bahas paket Custom')?.getAttribute('href'), '/hubungi-kami/?outlet=2#custom');
  await click(radio(host, 'Jumlah outlet', '3'));
  assert.match(text(result), /3 × Rp49\.000 = Rp147\.000 per bulan/);
  await click(radio(host, 'Jumlah outlet', '4'));
  assert.match(text(result), /Mari hitung sesuai kebutuhanmu/);
  assert.doesNotMatch(text(result), /Rp/);
  assert.equal(byText(host, '#kalkulator a', 'Bahas paket Custom')?.getAttribute('href'), '/hubungi-kami/?outlet=4#custom');
  assert.deepEqual(events().map((e) => [e.name, e.category]), [['pricing_calculate', 'pro'], ['pricing_calculate', 'pro'], ['pricing_calculate', 'custom']]);
});

test('Pricing: outlet tersinkron dua arah, rekomendasi lengkap, ubah jawaban, mulai lagi', async () => {
  const { Pricing } = await import('./app/pricing');
  const host = await mount(React.createElement(Pricing, { access }));
  await click(radio(host, 'Jumlah outlet', '2'));
  await click(byText(host, '#rekomendasi button', 'Bantu pilih paket'));
  const q1 = radio(host, 'Berapa outlet yang kamu kelola?', '2') as HTMLInputElement;
  assert.equal(q1.checked, true);
  events().length = 0;

  await click(radio(host, 'Berapa outlet yang kamu kelola?', '1'));
  assert.equal((radio(host, 'Jumlah outlet', '1') as HTMLInputElement).checked, true);
  await click(radio(host, 'Berapa orang yang perlu akun di outlet dengan tim terbesar?', '2'));
  assert.equal(host.querySelector('#rekomendasi [aria-live]')?.textContent, '', 'belum ada hasil sebelum kebutuhan dipilih');
  await click(byText(host, '#rekomendasi label', 'Peran tambahan seperti pelayan atau manajer')?.querySelector('input'));
  const result = text(host.querySelector('#rekomendasi [aria-live]'));
  assert.match(result, /Pro cocok untuk usahamu/);
  assert.match(result, /peran tambahan seperti pelayan atau manajer/);
  assert.doesNotMatch(result, /QR/);
  assert.equal(byText(host, '#rekomendasi a', 'Pilih Pro')?.getAttribute('href'), access.pro);
  assert.deepEqual(events().map((e) => [e.name, e.category]), [['recommendation_complete', 'pro']]);

  await click(radio(host, 'Berapa outlet yang kamu kelola?', '4'));
  assert.equal((radio(host, 'Jumlah outlet', '4') as HTMLInputElement).checked, true);
  assert.equal(byText(host, '#rekomendasi a', 'Bahas paket Custom')?.getAttribute('href'), '/hubungi-kami/?outlet=4#custom');

  await click(byText(host, '#rekomendasi button', 'Ubah jawaban'));
  assert.ok(document.activeElement === radio(host, 'Berapa outlet yang kamu kelola?', '4'), 'fokus kembali ke jawaban terpilih');
  await click(byText(host, '#rekomendasi button', 'Mulai lagi'));
  assert.equal(host.querySelector('#rekomendasi [aria-live]')?.textContent, '');
  assert.equal(host.querySelectorAll('#rekomendasi input:checked').length, 0);
  assert.equal((radio(host, 'Jumlah outlet', '1') as HTMLInputElement).checked, true);
});

test('Pricing: tampilkan perbedaan saja menyembunyikan baris setara, batas tetap terlihat', async () => {
  const { Pricing } = await import('./app/pricing');
  const host = await mount(React.createElement(Pricing, { access }));
  const rows = () => [...host.querySelectorAll('#perbandingan tbody th[scope=row]')].map(text);
  assert.ok(rows().includes('Tunai'));
  await click(byText(host, '#perbandingan label', 'Tampilkan perbedaan saja')?.querySelector('input'));
  assert.ok(!rows().includes('Tunai'));
  for (const kept of ['Akun aktif', 'Produk aktif', 'QR']) assert.ok(rows().includes(kept), kept);
  assert.ok(host.querySelector('#banding-tim'), 'tautan langsung ke kelompok');
});
