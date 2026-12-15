import { monthlyOutletPrices } from '@pos/contracts';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';

/** 4 berarti 4 outlet atau lebih. */
export type Outlets = 1 | 2 | 3 | 4;
/** Akun di outlet dengan tim terbesar, termasuk pemilik. Pilihan UI: 2 (1–2), 30 (3–30), 31 (lebih dari 30). */
export type Accounts = number;
export type Plan = 'free' | 'pro' | 'custom';

/** Biaya Pro per bulan; null di luar 1–3 outlet karena 4+ masuk konsultasi Custom. */
export function proCost(outlets: 1 | 2 | 3): number;
export function proCost(outlets: number): number | null;
export function proCost(outlets: number) {
  return Number.isInteger(outlets) && outlets >= 1 && outlets <= 3 ? outlets * monthlyOutletPrices.pro : null;
}

export const customHref = (outlets?: Outlets) => `/hubungi-kami/${outlets ? `?outlet=${outlets}` : ''}#custom`;

/** Pilihan pertanyaan ketiga. `pro` berisi frasa alasan; urutan di sini = urutan tampil. */
export const needs = {
  kasir: { label: 'Kasir dan stok produk jadi, hingga 50 produk aktif', tier: 'free' },
  qrUmum: { label: 'QR umum untuk outlet', tier: 'free' },
  shift: { label: 'Buka dan tutup shift', tier: 'free' },
  produk: { label: 'Lebih dari 50 produk aktif', tier: 'pro', phrase: 'lebih dari 50 produk aktif' },
  meja: { label: 'Tagihan meja terbuka', tier: 'pro', phrase: 'tagihan meja terbuka' },
  qrMeja: { label: 'QR per meja', tier: 'pro', phrase: 'QR per meja' },
  peran: { label: 'Peran tambahan seperti pelayan atau manajer', tier: 'pro', phrase: 'peran tambahan seperti pelayan atau manajer' },
  campuran: { label: 'Pembayaran sebagian atau campuran', tier: 'pro', phrase: 'pembayaran sebagian atau campuran' },
  resep: { label: 'Resep dan stok bahan', tier: 'pro', phrase: 'resep dan stok bahan' },
  laporan: { label: 'Rekap shift atau laporan per outlet', tier: 'pro', phrase: 'rekap shift atau laporan per outlet' },
  khusus: { label: 'Kebutuhan khusus di luar daftar ini', tier: 'custom' },
  bantuan: { label: 'Belum yakin, bantu saya memilih', tier: 'help' },
} as const satisfies Record<string, { label: string; tier: string; phrase?: string }>;
export type Need = keyof typeof needs;

export type Answers = { outlets?: Outlets; accounts?: Accounts; needs: Need[] };
export type Recommendation = { plan: Plan | 'compare'; reasons: string[] };

const list = new Intl.ListFormat('id', { type: 'conjunction' });
const customClose = 'Kami bisa membahas pilihan Custom bersama kamu.';

/** Prioritas Custom, lalu Pro, lalu Free. Null selama jawaban belum lengkap. Alasan hanya dari jawaban yang memicu hasil. */
export function recommend({ outlets, accounts, needs: picked }: Answers): Recommendation | null {
  if (!outlets || !accounts || picked.length === 0) return null;

  const custom = [
    outlets === 4 && 'Kamu mengelola 4 outlet atau lebih.',
    accounts > 30 && 'Tim kamu membutuhkan lebih dari 30 akun di satu outlet.',
    picked.includes('khusus') && 'Kamu punya kebutuhan khusus.',
  ].filter((r): r is string => !!r);
  if (custom.length) return { plan: 'custom', reasons: [...custom, customClose] };

  const proNeeds = (Object.keys(needs) as Need[]).filter((n) => picked.includes(n) && needs[n].tier === 'pro');
  const pro = [
    outlets > 1 && `Kamu mengelola ${outlets} outlet.`,
    accounts > 2 && 'Tim terbesarmu membutuhkan 3–30 akun.',
    proNeeds.length > 0 && `Kamu ingin memakai ${list.format(proNeeds.map((n) => (needs[n] as { phrase: string }).phrase))}.`,
  ].filter((r): r is string => !!r);
  if (pro.length) return { plan: 'pro', reasons: [...pro, `Biayanya ${uang(proCost(outlets)!)} per bulan.`] };

  if (picked.includes('bantuan')) return { plan: 'compare', reasons: ['Lihat fitur yang membedakan setiap paket.'] };
  return { plan: 'free', reasons: ['Kamu bisa mencatat penjualan dan mengelola stok produk jadi tanpa biaya langganan.'] };
}

/** Tabel perbandingan, satu sumber dengan docs/PAKET_POSMIVO.md. Nilai [Free, Pro, Custom]. */
export const comparison: { id: string; title: string; rows: [string, string, string, string][] }[] = [
  { id: 'banding-tim', title: 'Akun dan tim', rows: [
    ['Outlet', '1', 'Hingga 3', 'Sesuai kebutuhan'],
    ['Akun aktif', 'Pemilik + 1 kasir', 'Hingga 30 per outlet, termasuk pemilik', 'Sesuai kontrak'],
    ['Peran tambahan dan izin per peran', 'Tidak termasuk', 'Termasuk', 'Termasuk'],
    ['Masuk dengan PIN untuk staf', 'Termasuk', 'Termasuk', 'Termasuk'],
  ] },
  { id: 'banding-pesanan', title: 'Kasir dan pesanan', rows: [
    ['QR', 'Umum', 'Per meja dan umum', 'Termasuk'],
    ['Tagihan meja terbuka', 'Tidak termasuk', 'Termasuk', 'Termasuk'],
    ['Catat pesanan GoFood dan GrabFood secara manual', 'Tidak termasuk', 'Termasuk', 'Termasuk'],
    ['Makan di sini dan take away', 'Termasuk', 'Termasuk', 'Termasuk'],
    ['Varian dan catatan item', 'Termasuk', 'Termasuk', 'Termasuk'],
    ['Diskon', 'Termasuk', 'Termasuk', 'Termasuk'],
  ] },
  { id: 'banding-pembayaran', title: 'Pembayaran', rows: [
    ['Pembayaran sebagian dan campuran', 'Tidak termasuk', 'Termasuk', 'Termasuk'],
    ['Tunai', 'Termasuk', 'Termasuk', 'Termasuk'],
    ['QRIS statis dengan konfirmasi manual', 'Termasuk', 'Termasuk', 'Termasuk'],
    ['EDC dengan nomor referensi', 'Termasuk', 'Termasuk', 'Termasuk'],
  ] },
  { id: 'banding-stok', title: 'Menu dan stok', rows: [
    ['Produk aktif', 'Hingga 50', 'Tanpa batas', 'Tanpa batas'],
    ['Stok', 'Produk jadi', 'Produk jadi dan bahan sesuai resep', 'Seperti Pro'],
  ] },
  { id: 'banding-laporan', title: 'Shift dan penjualan', rows: [
    ['Shift', 'Buka dan tutup', 'Termasuk kas masuk, kas keluar, dan penelusuran selisih', 'Seperti Pro'],
    ['Penjualan', 'Riwayat dan ekspor', 'Termasuk laporan per outlet dan rekap shift', 'Seperti Pro'],
  ] },
  { id: 'banding-bantuan', title: 'Bantuan', rows: [
    ['Bantuan', 'Mandiri', 'Chat pada jam kerja', 'Sesuai kontrak'],
  ] },
];

export const isSameRow = ([, free, pro, custom]: [string, string, string, string]) => free === pro && pro === custom;
