import { Story, type Moment } from './story';

export const morning: Moment[] = [
  {
    id: 'jam-0700', time: '07.00', title: 'Siap buka kedai?',
    body: 'Catat uang di laci sebelum menerima pembayaran pertama.',
    link: { href: '/fitur/shift/', label: 'Lihat shift dan kas' },
    art: '/art/momen-0700.webp', screen: '/screens/shift-buka.webp',
    screenAlt: 'Layar Buka shift Posmivo dengan kas awal contoh Rp100.000.',
  },
  {
    id: 'jam-0930', time: '09.30', title: 'Satu kopi susu, esnya sedikit',
    body: 'Pilih menu dan tulis permintaan pelanggan langsung di pesanan.',
    link: { href: '/fitur/kasir/', label: 'Jelajahi kasir' },
    art: '/art/momen-0930.webp', screen: '/screens/kasir-catatan-640.webp',
    screenAlt: 'Layar Kasir dengan catatan Es sedikit di bawah Kopi susu.',
  },
  {
    id: 'jam-1200', time: '12.00', title: 'Meja 4 tambah satu roti',
    body: 'Buka tagihan yang sama dan tambahkan menunya.',
    note: 'Contoh: dua kopi Rp40.000 ditambah satu roti Rp15.000, total Rp55.000.',
    link: { href: '/fitur/meja/', label: 'Lihat cara kelola meja' },
    art: '/art/momen-1200.webp', screen: '/screens/meja-detail.webp', pro: true,
    screenAlt: 'Tagihan aktif Meja 4: dua kopi dan satu roti, total Rp55.000.',
  },
];

export const evening: Moment[] = [
  {
    id: 'jam-1400', time: '14.00', title: 'Mau pesan lagi dari meja?',
    body: 'Pelanggan bisa memindai QR. Tim kamu tinggal mengecek dan mengonfirmasi pesanan.',
    note: 'Contoh pesanan QR: satu roti bakar Rp15.000. Ini permintaan baru, belum masuk tagihan.',
    link: { href: '/fitur/self-order/', label: 'Kenali self order' },
    art: '/art/momen-1400.webp', screen: '/screens/pesanan.webp', pro: true,
    screenAlt: 'Pesanan mandiri dari Meja 4 menunggu konfirmasi di daftar Pesanan.',
  },
  {
    id: 'jam-1700', time: '17.00', title: 'Roti masih cukup untuk besok?',
    body: 'Cek stok yang tersisa sebelum memesan lagi ke pemasok. Di Pro, cek juga bahan yang mulai menipis.',
    link: { href: '/fitur/stok/', label: 'Cek fitur stok' },
    art: '/art/momen-1700.webp', screen: '/screens/stok.webp',
    screenAlt: 'Persediaan bahan di Pro. Susu segar menipis.',
  },
  {
    id: 'jam-2100', time: '21.00', title: 'Berapa hasil jualan hari ini?',
    body: 'Cocokkan kas saat tutup shift, lalu lihat riwayat penjualan.',
    link: { href: '/fitur/laporan/', label: 'Lihat laporan' },
    art: '/art/momen-2100.webp', screen: '/screens/beranda-malam.webp', phone: true,
    screenAlt: 'Beranda pemilik di ponsel pada malam hari dengan ringkasan penjualan contoh.',
  },
];

export function DayStory() {
  return (
    <section className="section dayStory" aria-labelledby="hari-title">
      <div className="wrap">
        <div className="intro">
          <p className="eyebrow">Satu hari di kedai</p>
          <h2 id="hari-title">Dari buka kedai sampai tutup shift</h2>
          <p className="lead">Ikuti satu hari di kedai. Pilih waktunya untuk langsung melihat cara kerjanya.</p>
          <p>Contoh di Kopi Senja, kedai fiktif.</p>
          <a className="textLink" href="#solusi">Lewati cerita</a>
        </div>
        <Story moments={morning} label="Pagi sampai siang" />
      </div>
      <div className="actions center"><a className="textLink" href="/cara-kerja/">Ikuti pesanan Meja 4 dari lima sudut pandang</a></div>
      <figure className="panoramaBreak" aria-hidden="true">
        <img src="/art/panorama-siang.webp" width="1774" height="887" alt="" loading="lazy" decoding="async" />
      </figure>
      <div className="wrap">
        <Story moments={evening} label="Siang sampai malam" />
      </div>
    </section>
  );
}
