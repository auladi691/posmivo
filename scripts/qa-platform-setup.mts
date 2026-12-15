// Fixture Super Admin untuk database QA loopback yang sudah dibuat terpisah.
// Pakai migrasi dan CLI admin resmi agar pendaftaran MFA tetap lewat terminal privat.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { QA_DATABASE_URL, JWT_SECRET, PLATFORM_ADMIN_EMAIL, PLATFORM_ADMIN_PASSWORD_HASH } = process.env;
if (!QA_DATABASE_URL || process.env.NODE_ENV === 'production') {
  throw new Error('Gunakan QA_DATABASE_URL khusus pengujian lokal di luar produksi.');
}
const db = new URL(QA_DATABASE_URL);
if (!['postgres:', 'postgresql:'].includes(db.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(db.hostname) ||
    db.pathname !== '/posmivo_platform_qa' || db.search || db.hash) {
  throw new Error('Hanya database posmivo_platform_qa di loopback tanpa parameter tambahan.');
}
if (!JWT_SECRET || JWT_SECRET.length < 32 || !PLATFORM_ADMIN_EMAIL?.endsWith('.test') ||
    !PLATFORM_ADMIN_PASSWORD_HASH?.startsWith('$argon2id$')) {
  throw new Error('Isi JWT_SECRET khusus QA, PLATFORM_ADMIN_EMAIL berdomain .test dan PLATFORM_ADMIN_PASSWORD_HASH Argon2id.');
}
if (!process.stdout.isTTY) throw new Error('Jalankan di terminal privat untuk pendaftaran MFA.');

function run(...args: string[]) {
  execFileSync(process.execPath, ['--import', 'tsx', ...args], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    env: { ...process.env, NODE_ENV: 'test', DATABASE_URL: QA_DATABASE_URL },
    stdio: 'inherit',
  });
}

run('packages/database/src/migrate.ts');
run('apps/api/src/platform-admin.ts', 'bootstrap', 'Fixture QA Super Admin lokal');
