import { proCost } from './pricing-model';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';

// Satu sumber jawaban untuk Beranda, Harga, dan Pertanyaan umum.
export type Faq = { id: string; q: string; a: string };

export const faqGroups: { title: string; items: Faq[] }[] = [
  {
    title: 'Mulai jualan',
    items: [
      { id: 'free-batas-waktu', q: 'Apa Free punya batas waktu?', a: 'Tidak. Kamu bisa memakai Free selama kebutuhanmu sesuai dengan batas paket.' },
      { id: 'mulai-satu-menu', q: 'Bisa mulai dari satu menu?', a: 'Bisa. Free menampung hingga 50 produk aktif.' },
      { id: 'coba-sebelum-daftar', q: 'Bisa mencoba sebelum daftar?', a: 'Bisa. Pilih Coba satu shift untuk mencoba dengan data contoh di browser.' },
    ],
  },
  {
    title: 'Pesanan dan pembayaran',
    items: [
      { id: 'nomor-meja', q: 'Apa pelanggan perlu memilih nomor meja?', a: 'Dengan QR per meja di Pro, nomor meja sudah ikut tercatat. QR umum Free tidak menyertakan nomor meja.' },
      { id: 'qr-pembayaran', q: 'Apakah QR menu juga menerima pembayaran?', a: 'QR menu dipakai untuk memesan. Untuk QRIS statis, kasir perlu mengecek dan mengonfirmasi pembayaran secara manual.' },
      { id: 'koneksi-terputus', q: 'Bagaimana kalau koneksi terputus?', a: 'Di kasir Android, cek status koneksi dan antrean transaksi. Tunggu sampai sinkronisasi selesai sebelum pindah perangkat.' },
    ],
  },
  {
    title: 'Tim dan paket',
    items: [
      { id: 'akses-kasir-pelayan', q: 'Bisa membedakan akses kasir dan pelayan?', a: 'Bisa di Pro dan Custom. Atur izin sesuai tugas masing-masing.' },
      { id: 'biaya-dua-outlet', q: 'Berapa biaya Pro untuk dua outlet?', a: `${uang(proCost(2))} per bulan untuk dua outlet. Setiap outlet mencakup hingga 30 akun aktif termasuk pemilik.` },
      { id: 'custom-satu-outlet', q: 'Kalau outlet saya baru satu, boleh pilih Custom?', a: 'Boleh. Ceritakan alur kerja yang kamu perlukan agar tim kami bisa menyiapkan penawaran.' },
    ],
  },
];

export const allFaqs = faqGroups.flatMap((group) => group.items);

/** Empat jawaban Beranda: Free, QR, akses tim, dan biaya outlet. */
export const homeFaqs = ['free-batas-waktu', 'nomor-meja', 'akses-kasir-pelayan', 'biaya-dua-outlet'].map(
  (id) => allFaqs.find((faq) => faq.id === id)!,
);
