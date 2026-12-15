import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { draftRoutes, routes, footerLinks } from './app/site.ts';
import { eventForHref } from './app/events.ts';
import { allFaqs, homeFaqs } from './app/faq.ts';

test('inventaris memuat tepat 24 rute unik sesuai draf', () => {
  assert.equal(routes.length, 24);
  assert.equal(new Set(routes).size, 24);
  for (const r of routes) assert.match(r, /^\/([a-z-]+\/)*$/);
});

test('setiap rute punya halaman App Router', () => {
  for (const r of routes) {
    const file = new URL(`./app${r}page.tsx`, import.meta.url);
    assert.ok(existsSync(file), `halaman hilang untuk ${r}`);
  }
});

test('halaman kebijakan ditandai belum siap dan tetap tertaut di footer', () => {
  assert.deepEqual(draftRoutes, ['/privasi/', '/syarat/']);
  for (const r of draftRoutes) assert.ok(footerLinks.some((l) => l.href === r));
});

test('klik pendaftaran dan WhatsApp dipetakan ke event klik, bukan konversi', () => {
  assert.equal(eventForHref('https://kasir.example/?daftar=free'), 'signup_free_click');
  assert.equal(eventForHref('https://kasir.example/?daftar=pro'), 'signup_pro_click');
  assert.equal(eventForHref('https://wa.me/62895364463252'), null);
  assert.equal(eventForHref('https://wa.me/62895364463252?text=Halo', true), 'custom_contact_click');
  assert.equal(eventForHref('/harga/'), null);
});

test('FAQ satu sumber: id unik dan empat jawaban beranda ada', () => {
  assert.equal(new Set(allFaqs.map((f) => f.id)).size, allFaqs.length);
  assert.equal(homeFaqs.length, 4);
  assert.ok(homeFaqs.every(Boolean));
  assert.match(allFaqs.find((f) => f.id === 'biaya-dua-outlet')!.a, /Rp98\.000/);
});
