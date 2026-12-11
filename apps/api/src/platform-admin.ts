import { createDatabase } from '@pos/database';
import { z } from 'zod';
import { loadConfig } from './config.js';
import { configurePlatformAdmin, platformAdminAction } from './modules/platform-auth.js';

const action = platformAdminAction.parse(process.argv[2]);
const reason = z.string().trim().min(8).max(200).parse(process.argv[3]);
const config = loadConfig();
const email = z.string().trim().toLowerCase().email().parse(process.env.PLATFORM_ADMIN_EMAIL);
const passwordHash = action === 'disable' ? undefined : z.string().startsWith('$argon2id$').parse(process.env.PLATFORM_ADMIN_PASSWORD_HASH);
if (action !== 'disable' && !process.stdout.isTTY) throw new Error('Gunakan terminal privat untuk menerima kunci MFA.');

const db = createDatabase(config.DATABASE_URL);
try {
  const enrollment = await configurePlatformAdmin(db.client, config.JWT_SECRET, { action, email, passwordHash, reason });
  if (enrollment) {
    console.log(`Posmivo (${email}): masukkan kunci di aplikasi autentikator (berbasis waktu, 6 digit).`);
    console.log(`Kunci autentikator: ${enrollment.key}`);
    console.log(`Kode cadangan sekali pakai: ${enrollment.backupCodes.join(' ')}`);
  }
} finally {
  await db.close();
}
