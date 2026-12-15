import { pageMetadata } from '../access';
import { CafeMap } from './map';
import '../pages.css';

export const metadata = pageMetadata('/cara-kerja/', {
  title: 'Cara kerja Posmivo: dari meja 4 sampai ke kasir',
  description: 'Ikuti satu pesanan tambahan dari lima sudut pandang: pelanggan, pelayan, dapur, kasir, dan pemilik. Contoh alur restoran dengan Pro.',
});

export default function Page() {
  return (
    <main id="utama">
      <section className="pageHero">
        <div className="wrap intro">
          <h1>Dari meja 4 sampai ke kasir</h1>
          <p className="lead">Dua kopi sudah dipesan. Sekarang pelanggan ingin menambah satu roti. Ikuti pesanan ini dari lima sudut pandang.</p>
          <div className="actions center">
            <a className="cta" href="#denah">Ikuti pesanan</a>
            <a className="cta alt" href="/demo/">Coba satu shift</a>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap"><CafeMap /></div>
      </section>
      <section className="section warm tight">
        <div className="narrow planAnswer">
          <h2>Sekarang giliranmu di kasir</h2>
          <p className="lead">Coba transaksi tunai yang lebih sederhana. Satu Americano, satu pelanggan, satu shift.</p>
          <div className="actions" data-event-category="cara-kerja">
            <a className="cta" href="/demo/">Coba satu shift</a>
            <a className="cta alt" href="/harga/#pro">Lihat harga Pro</a>
          </div>
        </div>
      </section>
    </main>
  );
}
