import { posmivoSupportWhatsapp } from '@pos/contracts';

export const whatsapp = `https://wa.me/${posmivoSupportWhatsapp.international}`;

// Inventaris rute dan navigasi publik. Satu sumber untuk menu, footer, sitemap, dan tes rute.
export type Link = { href: string; label: string; note?: string };

export const serveLinks: Link[] = [
  { href: '/fitur/kasir/', label: 'Kasir', note: 'Catat menu dan pembayaran' },
  { href: '/fitur/pesanan/', label: 'Pesanan', note: 'Cek pesanan masuk' },
  { href: '/fitur/meja/', label: 'Meja', note: 'Kelola tagihan per meja' },
  { href: '/fitur/self-order/', label: 'Self order', note: 'Terima pesanan lewat QR' },
];

export const manageLinks: Link[] = [
  { href: '/fitur/stok/', label: 'Stok', note: 'Pantau produk dan bahan' },
  { href: '/fitur/karyawan/', label: 'Karyawan', note: 'Atur akses tim' },
  { href: '/fitur/shift/', label: 'Shift dan kas', note: 'Cocokkan uang di laci' },
  { href: '/fitur/laporan/', label: 'Laporan', note: 'Lihat hasil penjualan' },
];

export const solutionLinks: (Link & { art: string; scene: string })[] = [
  { href: '/solusi/kedai-kopi/', label: 'Kedai kopi', note: 'Dua kopi, dua permintaan berbeda', art: '/art/solusi-kedai-kopi.webp', scene: 'Banyak pilihan minuman' },
  { href: '/solusi/restoran/', label: 'Restoran', note: 'Satu meja, beberapa kali pesan', art: '/art/solusi-restoran.webp', scene: 'Pelanggan sering tambah pesanan' },
  { href: '/solusi/cepat-saji/', label: 'Gerai cepat saji', note: 'Makan di sini atau take away?', art: '/art/solusi-cepat-saji.webp', scene: 'Antrean take away' },
];

export const helpLinks: Link[] = [
  { href: '/bantuan/', label: 'Pusat bantuan' },
  { href: '/bantuan/memulai/', label: 'Panduan memulai' },
  { href: '/bantuan/faq/', label: 'Pertanyaan umum' },
  { href: '/hubungi-kami/', label: 'Hubungi kami' },
];

export const footerLinks: Link[] = [
  { href: '/fitur/', label: 'Produk' },
  { href: '/solusi/', label: 'Solusi usaha' },
  { href: '/harga/', label: 'Harga' },
  { href: '/demo/', label: 'Demo' },
  { href: '/bantuan/', label: 'Bantuan' },
  { href: '/tentang/', label: 'Tentang Posmivo' },
  { href: '/hubungi-kami/', label: 'Hubungi kami' },
  { href: '/privasi/', label: 'Kebijakan privasi' },
  { href: '/syarat/', label: 'Syarat dan ketentuan' },
];

/** Halaman kebijakan belum punya naskah resmi: noindex dan keluar dari sitemap. */
export const draftRoutes = ['/privasi/', '/syarat/'];

export const routes = [
  '/', '/cara-kerja/',
  '/fitur/', ...serveLinks.map((l) => l.href), ...manageLinks.map((l) => l.href),
  '/solusi/', ...solutionLinks.map((l) => l.href),
  '/harga/', '/demo/',
  '/bantuan/', '/bantuan/memulai/', '/bantuan/faq/', '/hubungi-kami/',
  '/tentang/', '/privasi/', '/syarat/',
];
