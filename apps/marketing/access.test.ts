import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

// access.ts membaca env saat modul dimuat, jadi tiap kasus dijalankan di proses terpisah.
const load = (env: Record<string, string>) =>
  execFileSync(process.execPath, ['--import', 'tsx', '-e', "import('./app/access.ts').then((m) => console.log(JSON.stringify({ a: m.access, s: m.siteOrigin })))"], {
    cwd: new URL('.', import.meta.url),
    env: { PATH: process.env.PATH!, ...env },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

test('tujuan Masuk dan pendaftaran Free/Pro mengikuti origin kasir resmi', () => {
  const { a, s } = JSON.parse(load({ POSMIVO_CASHIER_ORIGIN: 'https://kasir.example.id' }));
  assert.deepEqual(a, {
    free: 'https://kasir.example.id/?daftar=free',
    pro: 'https://kasir.example.id/?daftar=pro',
    login: 'https://kasir.example.id/',
  });
  assert.equal(s, null);
});

test('origin dengan kredensial atau protokol lain ditolak', () => {
  assert.throws(() => load({ POSMIVO_CASHIER_ORIGIN: 'https://u:p@kasir.example.id' }));
  assert.throws(() => load({ POSMIVO_CASHIER_ORIGIN: 'javascript:alert(1)' }));
});

test('domain publik website wajib https dan bukan localhost', () => {
  assert.equal(JSON.parse(load({ POSMIVO_SITE_ORIGIN: 'https://www.example.id', POSMIVO_CASHIER_ORIGIN:'https://kasir.example.id' })).s, 'https://www.example.id');
  assert.throws(() => load({ POSMIVO_SITE_ORIGIN: 'http://www.example.id' }));
  assert.throws(() => load({ POSMIVO_SITE_ORIGIN: 'https://localhost' }));
});

test('publikasi perlu dua domain HTTPS permanen', () => {
  const site = { POSMIVO_SITE_ORIGIN: 'https://www.example.id' };
  assert.throws(() => load(site));
  for (const origin of ['http://kasir.example.id','https://demo.instabox.tech','https://demo.prized.dev','https://127.0.0.1','https://localhost:3192','https://u:p@site.id']) {
    assert.throws(() => load({ ...site, POSMIVO_CASHIER_ORIGIN: origin }),origin);
  }
});
