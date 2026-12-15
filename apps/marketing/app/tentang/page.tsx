import { pageMetadata } from '../access';
import '../pages.css';

export const metadata = pageMetadata('/tentang/', {
  title: 'Tentang Posmivo',
  description: 'Posmivo membantu tim kedai mencatat pesanan, menyiapkan minuman, menerima pembayaran, dan menghitung hasil jualan dalam satu alur.',
});

const scenes = [
  { title: 'Di balik meja kasir', body: 'Setiap permintaan pelanggan perlu sampai ke orang yang menyiapkan pesanan.', art: '/art/momen-0930.webp' },
  { title: 'Di balik angka penjualan', body: 'Saat hari berakhir, pemilik perlu tahu apa yang terjual dan berapa uang yang masuk.', art: '/art/momen-2100.webp' },
  { title: 'Untuk kedai yang baru mulai', body: 'Siapkan satu outlet dengan Free. Saat tim bertambah, pilih fitur sesuai kebutuhanmu.', art: '/art/paket-free.webp' },
];

export default function Page() {
  return (
    <main id="utama">
      <section className="pageHero warm">
        <div className="wrap intro">
          <h1>Ada banyak hal yang terjadi di balik satu cangkir kopi</h1>
          <p className="lead">Ada yang mencatat pesanan, menyiapkan minuman, menerima pembayaran, lalu menghitung hasil jualan. Posmivo membantu tim kedai mengerjakan semuanya dalam satu alur.</p>
        </div>
        <img className="pageArt" src="/art/tentang.webp" width="960" height="640" alt="" />
      </section>
      <section className="section">
        <ul className="wrap aboutScenes">
          {scenes.map((s) => (
            <li key={s.title}>
              <img src={s.art} alt="" loading="lazy" width="960" height="640" />
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </li>
          ))}
        </ul>
        <div className="wrap actions center aboutActions">
          <a className="cta" href="/fitur/">Kenali produk</a>
          <a className="cta alt" href="/hubungi-kami/">Hubungi kami</a>
        </div>
      </section>
    </main>
  );
}
