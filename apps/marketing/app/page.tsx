import { monthlyOutletPrices } from '@pos/contracts';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';
import { ActionLink } from '@/components/design-system/button';

const cashier = new URL(process.env.POSMIVO_CASHIER_ORIGIN ?? 'http://localhost:3192');
if (!['http:', 'https:'].includes(cashier.protocol) || cashier.username || cashier.password) {
  throw new Error('POSMIVO_CASHIER_ORIGIN harus berupa alamat web kasir.');
}
const signup = new URL('/?daftar=free', cashier).href;
const proSignup = new URL('/?daftar=pro', cashier).href;

export default function Home() {
  return <main id="utama" className="wrap">
    <section className="hero">
      <div><h1>Kasir untuk kedai dan toko kecil.</h1>
        <p>Catat pesanan saat antrean ramai. Saat giliran jaga selesai, cocokkan penjualan tunai dengan uang di laci.</p>
        <div className="actions"><a className="primaryLink" href={signup}>Daftar Free</a><ActionLink href="/demo/" tone="neutral">Coba satu shift</ActionLink></div>
        <small>Satu outlet mulai dari {uang(0)}. Tanpa masa percobaan.</small>
      </div>
      <img className="poster" src="/shift-contoh.webp" width="1280" height="800" fetchPriority="high" alt="Beranda kasir pada tablet uji: dua tagihan contoh lunas dengan penjualan Rp35.000." />
    </section>
    <section id="paket" className="section"><h2>Paket per outlet</h2>
      <dl className="prices">
        <div><dt>Free</dt><dd><strong>{uang(0)}</strong><p>Satu outlet, satu perangkat kasir, Pemilik dan satu Kasir. Kelola hingga 50 produk aktif, catat tunai atau QRIS statis manual, dan ekspor riwayat penjualan.</p></dd></div>
        <div><dt>Pro</dt><dd><strong>{uang(monthlyOutletPrices.pro)} <small>/ outlet / bulan</small></strong><p>Untuk tim hingga 30 akun aktif per outlet, termasuk Pemilik. Maksimal tiga outlet per organisasi. Termasuk hosting standar dan bantuan jarak jauh pada jam kerja.</p><a className="primaryLink" href={proSignup}>Langganan Pro</a></dd></div>
        <div><dt>Custom</dt><dd><strong>Sesuai penawaran</strong><p>Mulai satu outlet dengan dasar Pro. Kebutuhan khusus, biaya pemasangan, dan biaya berulang dirinci terpisah.</p></dd></div>
      </dl>
    </section>
    <section className="section"><h2>Sebelum kamu daftar</h2>
      <details><summary>Kalau sudah ada 50 produk, apakah kasir berhenti?</summary><p>Tidak. Batas Free berlaku untuk jumlah produk aktif. Produk yang sudah aktif tetap bisa dijual tanpa kuota transaksi.</p></details>
      <details><summary>Bagaimana kasir memastikan pembayaran QRIS statis?</summary><p>Kasir memeriksa uang masuk di aplikasi pembayaran milik toko sebelum menandai transaksi lunas di Posmivo.</p></details>
      <details><summary>Berapa biaya Pro untuk tiga outlet?</summary><p>Tiga outlet × {uang(monthlyOutletPrices.pro)} = {uang(monthlyOutletPrices.pro * 3)} per bulan.</p></details>
    </section>
  </main>;
}
