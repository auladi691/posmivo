import { manageLinks, serveLinks } from './site';
import {
  KasirMini, KaryawanMini, LaporanMini, MejaMini, PesananMini, SelfOrderMini, ShiftMini, StokMini,
  Steps, type Shot, type Step,
} from './mini';

const compare = '/harga/#perbandingan';
const tablet = (slug: string, alt: string, label?: string): Shot => ({ src: `/screens/${slug}.webp`, width: 1280, height: 800, alt, label });
const incoming = tablet('pesanan', 'Self order masuk di kasir: satu roti bakar Rp15.000 untuk Meja 4 menunggu konfirmasi.', 'Di kasir');

type Detail = {
  title: string; description: string; art: string; context: string; shots: Shot[];
  steps: [Step, Step, Step]; Mini: typeof KasirMini; question: string; answer: string;
  actions: [[string, string], [string, string]];
};

const details: Record<string, Detail> = {
  kasir: {
    title: 'Dua kopi susu. Yang satu pakai es',
    description: 'Pilih varian dan tulis permintaan untuk setiap minuman. Sebelum pelanggan membayar, cek lagi pesanannya bersama.',
    art: 'momen-0930', context: 'Di kasir, catatan “Es sedikit” hanya muncul di bawah Es kopi susu aren.',
    shots: [tablet('kasir-catatan', 'Daftar menu dan keranjang Kasir. Catatan Es sedikit hanya untuk Es kopi susu aren.')],
    steps: [
      { title: 'Pilih menu', body: 'Tambahkan kopi panas dan kopi dingin.', box: { x: 8, y: 32, w: 59, h: 34 } },
      { title: 'Catat permintaan', body: 'Tulis “Es sedikit” hanya untuk kopi dingin.', box: { x: 70, y: 33, w: 28, h: 17 } },
      { title: 'Terima pembayaran', body: 'Cek total dan catat cara pelanggan membayar.', box: { x: 70, y: 67, w: 28, h: 31 } },
    ],
    Mini: KasirMini, question: 'Bisa pakai QRIS?', answer: 'Bisa. Untuk QRIS statis, cek pembayaran yang masuk lalu konfirmasi secara manual di kasir.',
    actions: [['Coba satu shift', '/demo/'], ['Daftar Free', 'free']],
  },
  pesanan: {
    title: 'Ada pesanan masuk. Apa saja isinya?',
    description: 'Buka notifikasi dan cek menu yang dipilih pelanggan sebelum kamu mengonfirmasi pesanannya.',
    art: 'tentang', context: 'Kasir menerima permintaan dari QR meja 4 di Pro. Roti belum masuk ke tagihan.',
    shots: [incoming],
    steps: [
      { title: 'Cek pesanan baru', body: 'Lihat pesanan mandiri yang masuk.', box: { x: 9, y: 13, w: 47, h: 14 } },
      { title: 'Baca detailnya', body: 'Pilih Lihat detail. Periksa menu, jumlah, dan catatan.', box: { x: 10, y: 28, w: 21, h: 18 } },
      { title: 'Konfirmasi', body: 'Lanjutkan ke pembayaran atau tambahkan ke tagihan meja dengan Pro.' },
    ],
    Mini: PesananMini, question: 'Kalau ada pesanan dari aplikasi lain?', answer: 'Dengan Pro, tim bisa mencatat pesanan GoFood dan GrabFood secara manual.',
    actions: [['Lihat cara pelanggan memesan', '/fitur/self-order/'], ['Bandingkan paket', compare]],
  },
  meja: {
    title: 'Tambah satu roti untuk meja 4', description: 'Pelanggan bisa pesan beberapa kali dan bayar sekaligus sebelum pulang.',
    art: 'momen-1200', context: 'Di Tagihan aktif, kasir melihat dua kopi dan satu roti untuk meja 4. Tagihan terbuka tersedia di Pro.',
    shots: [tablet('meja-detail', 'Detail Meja 4: dua kopi Rp40.000 dan roti bakar Rp15.000, total tagihan Rp55.000.')],
    steps: [
      { title: 'Buka tagihan meja', body: 'Catat pesanan pertama.', box: { x: 28, y: 17, w: 44, h: 14 } },
      { title: 'Tambahkan menu', body: 'Pilih tagihan yang sama saat pelanggan memesan lagi.', box: { x: 28, y: 53, w: 44, h: 9 } },
      { title: 'Selesaikan tagihan', body: 'Cek semua menu bersama pelanggan sebelum menerima pembayaran.', box: { x: 28, y: 65, w: 44, h: 16 } },
    ],
    Mini: MejaMini, question: 'Paket apa yang mendukung tagihan terbuka?', answer: 'Pro dan Custom. Di Free, pelanggan tetap bisa makan di sini dengan pembayaran langsung.',
    actions: [['Pilih Pro', 'pro'], ['Lihat solusi restoran', '/solusi/restoran/']],
  },
  'self-order': {
    title: 'Pelanggan pilih menu, timmu cek pesanannya', description: 'Cukup pindai QR untuk melihat menu dan memesan. Pesanan masuk ke kasir untuk dikonfirmasi.',
    art: 'momen-1400', context: 'QR meja di Pro. Pelanggan memilih satu roti bakar Rp15.000. Setelah dikirim, pesanan yang sama menunggu konfirmasi di kasir.',
    shots: [{ src: '/screens/self-order.webp', width: 390, height: 844, label: 'Di meja pelanggan', alt: 'Keranjang pelanggan sebelum dikirim: satu roti bakar Rp15.000.' }, incoming],
    steps: [
      { title: 'Pindai QR', body: 'Pelanggan membuka menu.', box: { x: 5, y: 2, w: 91, h: 29 } },
      { title: 'Pilih pesanan', body: 'Pelanggan memilih varian yang tersedia.', box: { x: 5, y: 47, w: 91, h: 14 } },
      { title: 'Cek dan konfirmasi', body: 'Tim memeriksa pesanan yang masuk.', box: { shot: 1, x: 10, y: 27, w: 23, h: 20 } },
    ],
    Mini: SelfOrderMini, question: 'Apa bedanya QR Free dan Pro?', answer: 'Free punya satu QR umum untuk outlet. Dengan Pro, nomor meja ikut tercatat saat pelanggan memindai QR meja. Tersedia juga QR umum untuk take away.',
    actions: [['Daftar Free', 'free'], ['Bandingkan pilihan QR', compare]],
  },
  stok: {
    title: 'Masih ada berapa roti di rak?', description: 'Cek stok produk jadi. Kalau kamu meracik minuman sendiri, gunakan resep untuk memantau bahan yang terpakai.',
    art: 'momen-1700', context: 'Pemilik membuka Stok bahan di Pro. Susu segar di bar sudah menipis.',
    shots: [tablet('stok', 'Persediaan bahan di Pro dengan kondisi stok susu segar di bar.')],
    steps: [
      { title: 'Produk jadi', body: 'Lihat sisa roti yang siap dijual.' },
      { title: 'Resep di Pro', body: 'Tentukan takaran susu untuk satu gelas di Menu & resep.', box: { x: 2, y: 52, w: 17, h: 7 } },
      { title: 'Bahan di Pro', body: 'Saat minuman terjual, stok bahan berkurang sesuai resep.', box: { x: 24, y: 87, w: 73, h: 9 } },
    ],
    Mini: StokMini, question: 'Perlu Pro untuk mulai mencatat stok?', answer: 'Free sudah mencakup stok produk jadi hingga 50 produk aktif. Resep dan pengurangan stok bahan otomatis tersedia di Pro.',
    actions: [['Daftar Free', 'free'], ['Lihat fitur Pro', '/harga/#pro']],
  },
  karyawan: {
    title: 'Siapa yang melayani meja, siapa yang menerima pembayaran?', description: 'Atur akses sesuai tugas supaya setiap orang tahu apa yang bisa dikerjakan lewat akunnya.',
    art: 'bantuan', context: 'Pemilik membuka Tim & akses. Di Pro, kamu bisa menambahkan pelayan dan mengatur izin per peran.',
    shots: [tablet('karyawan', 'Tim & akses menampilkan anggota tim, peran dan pilihan Ubah akses.')],
    steps: [
      { title: 'Pilih peran', body: 'Tentukan tugas anggota tim.', box: { x: 41, y: 34, w: 9, h: 23 } },
      { title: 'Atur akses', body: 'Sesuaikan izin per peran di Pro.', box: { x: 34, y: 12, w: 13, h: 7 } },
      { title: 'Cek tampilan', body: 'Bandingkan menu yang muncul untuk pelayan dan kasir.' },
    ],
    Mini: KaryawanMini, question: 'Berapa akun yang termasuk?', answer: 'Free untuk pemilik dan satu kasir. Pro mencakup hingga 30 akun aktif per outlet, termasuk pemilik.',
    actions: [['Bandingkan paket', compare], ['Kenali shift dan kas', '/fitur/shift/']],
  },
  shift: {
    title: 'Uang di laci sudah cocok?', description: 'Catat kas awal dan cek hasilnya lagi saat waktunya pulang.',
    art: 'momen-0700', context: 'Kasir mencatat uang yang ada di laci sebelum menerima pembayaran pertama.',
    shots: [tablet('shift-buka', 'Form Buka shift dengan kas awal laci Rp100.000.')],
    steps: [
      { title: 'Buka shift', body: 'Siapkan Rp100.000 di laci.', box: { x: 10, y: 45, w: 80, h: 12 } },
      { title: 'Catat penjualan', body: 'Pelanggan membayar tunai Rp20.000.' },
      { title: 'Tutup shift', body: 'Cocokkan uang yang kamu hitung dengan Rp120.000 di catatan.' },
    ],
    Mini: ShiftMini, question: 'Bagaimana kalau ada uang keluar untuk belanja?', answer: 'Di Pro, kamu bisa mencatat kas keluar dan menelusuri selisih saat menutup shift.',
    actions: [['Coba satu shift', '/demo/'], ['Lihat laporan', '/fitur/laporan/']],
  },
  laporan: {
    title: 'Hari ini, berapa yang sudah terjual?', description: 'Pilih periode dan telusuri transaksi yang membentuk angka penjualanmu.',
    art: 'momen-2100', context: 'Pemilik melihat laporan per outlet di Pro. Angka di layar ini terpisah dari latihan dua transaksi di bawah.',
    shots: [tablet('laporan', 'Ringkasan Laporan berisi rentang tanggal, penjualan lunas dan rincian penjualan.')],
    steps: [
      { title: 'Pilih periode', body: 'Tentukan tanggal yang ingin dicek.', box: { x: 23, y: 12, w: 30, h: 9 } },
      { title: 'Lihat rinciannya', body: 'Buka riwayat penjualan.', box: { x: 23, y: 25, w: 18, h: 25 } },
      { title: 'Simpan untuk nanti', body: 'Ekspor riwayat saat kamu perlu memeriksanya lagi.' },
    ],
    Mini: LaporanMini, question: 'Bisa lihat hasil setiap outlet?', answer: 'Pro menyediakan laporan per outlet. Pilih outlet yang ingin kamu periksa.',
    actions: [['Daftar Free', 'free'], ['Hitung biaya outlet', '/harga/#kalkulator']],
  },
};

export const featurePages: Record<string, { title: string; description: string }> = Object.fromEntries(
  Object.entries(details).map(([slug, { title, description }]) => [slug, { title, description }]),
);

const groups = [
  { id: 'pelanggan', title: 'Melayani pelanggan', art: 'momen-1200', links: serveLinks },
  { id: 'tim-stok', title: 'Menyiapkan tim dan stok', art: 'momen-1700', links: manageLinks.slice(0, 2).reverse() },
  { id: 'hasil', title: 'Mengecek hasil jualan', art: 'momen-2100', links: manageLinks.slice(2) },
];

export function Features() {
  return <>
    <section className="pageHero fDirectory">
      <div className="intro wrap">
        <h1>Apa yang ingin kamu bereskan hari ini?</h1>
        <p className="lead">Pilih kegiatan yang paling sering menyita waktumu. Lihat bagaimana timmu bisa mengerjakannya di Posmivo.</p>
      </div>
      <nav className="wrap fWindows" aria-label="Pilih kegiatan">
        {groups.map(g => <a key={g.id} href={`#${g.id}`}>
          <img src={`/art/${g.art}.webp`} width="1536" height="1024" alt="" />
          <span>{g.title}</span>
        </a>)}
      </nav>
    </section>
    <div className="wrap section tight fGroups">
      {groups.map(g => <section key={g.id} id={g.id} tabIndex={-1}>
        <h2>{g.title}</h2>
        <ul>{g.links.map(link => {
          const slug = link.href.split('/')[2]!;
          return <li key={slug}><a href={link.href}>
            <img style={{ viewTransitionName: `fitur-${slug}` }} src={`/art/${details[slug]!.art}.webp`} width="120" height="80" alt="" loading="lazy" />
            <span><strong>{link.label}</strong>{link.note}</span>
          </a></li>;
        })}</ul>
      </section>)}
      <div className="actions center"><a className="cta" href="/demo/">Coba satu shift</a><a className="cta alt" href={compare}>Bandingkan paket</a></div>
    </div>
  </>;
}

export function Feature({ slug, access }: { slug: string; access: { free: string; pro: string; login: string } }) {
  const page = details[slug];
  if (!page || !Object.hasOwn(details, slug)) return null;
  const name = [...serveLinks, ...manageLinks].find(link => link.href === `/fitur/${slug}/`)!.label;
  const { Mini } = page;
  return <article className="fDetail" data-feature={slug}>
    <header className="pageHero">
      <div className="wrap fOpening">
        <div>
          <p className="eyebrow"><a href="/fitur/">Semua fitur</a> / {name}{slug === 'meja' && <span className="tag pro">Pro</span>}</p>
          <h1>{page.title}</h1>
          <p className="lead">{page.description}</p>
          <a href="#contoh" className="textLink">Coba contoh {name.toLowerCase()}</a>
        </div>
        <figure style={{ viewTransitionName: `fitur-${slug}` }}>
          <img src={`/art/${page.art}.webp`} width="1536" height="1024" fetchPriority="high" alt="" />
        </figure>
      </div>
    </header>
    <section className="wrap section tight">
      <div className="intro"><h2>Tiga langkah di {name}</h2><p className="lead">Contoh Kopi Senja · {page.context}</p></div>
      <Steps id={slug} shots={page.shots} steps={page.steps} />
    </section>
    <section className="section tight warm" id="contoh" aria-label={`Contoh ${name} di Kopi Senja`}><Mini /></section>
    <section className="narrow section tight fAnswer" data-event-category={`fitur-${slug}`}>
      <h2>{page.question}</h2><p className="lead">{page.answer}</p>
      <div className="actions center">{page.actions.map(([label, dest], i) => (
        <a className={i ? 'cta alt' : 'cta'} key={label} href={dest === 'free' || dest === 'pro' ? access[dest] : dest}>{label}</a>
      ))}</div>
    </section>
  </article>;
}
