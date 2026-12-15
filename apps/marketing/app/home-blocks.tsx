import { solutionLinks } from './site';

const benefits = [
  { title: 'Pesanan lebih rapi', body: 'Cek permintaan pelanggan saat menyiapkan pesanan.', art: '/art/benefit-pesanan.webp', tone: 'blue', href: '/fitur/pesanan/' },
  { title: 'Stok lebih mudah dipantau', body: 'Lihat produk yang tersisa sebelum kamu belanja lagi.', art: '/art/benefit-stok.webp', tone: 'mint', href: '/fitur/stok/' },
  { title: 'Penjualan lebih jelas', body: 'Cek transaksi hari ini dan lihat berapa yang sudah dibayar.', art: '/art/benefit-laporan.webp', tone: 'peach', href: '/fitur/laporan/' },
];

export function Benefits() {
  return (
    <section className="section" aria-labelledby="manfaat-title">
      <div className="wrap">
        <div className="intro"><p className="eyebrow">Manfaat</p><h2 id="manfaat-title">Lebih banyak waktu buat pelangganmu</h2></div>
        <ul className="benefits">
          {benefits.map((b) => (
            <li key={b.title} className="benefit" data-tone={b.tone}>
              <a href={b.href}>
                <img src={b.art} width="384" height="384" alt="" loading="lazy" fetchPriority="low" decoding="async" />
                <h3>{b.title}</h3>
                <p>{b.body}</p>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Solutions() {
  return (
    <section id="solusi" className="section warm" aria-labelledby="solusi-title">
      <div className="wrap">
        <div className="intro"><p className="eyebrow">Solusi usaha</p><h2 id="solusi-title">Setiap usaha punya cara jualannya sendiri</h2></div>
        <ul className="windows">
          {solutionLinks.map((s) => (
            <li key={s.href} className="window">
              <a href={s.href}>
                <span className="windowGlass"><img src={s.art} width="960" height="600" alt="" loading="lazy" fetchPriority="low" decoding="async" style={{ viewTransitionName: `solusi-${s.href.split('/')[2]}` }} /></span>
                <span className="windowLabel">{s.label}</span>
                <strong>{s.note}</strong>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function DemoInvite() {
  return (
    <section className="section" aria-labelledby="demo-title">
      <div className="wrap demoInvite">
        <figure className="demoStill" aria-hidden="true">
          <img src="/art/americano.webp" width="600" height="450" alt="" loading="lazy" />
          <div className="receiptMini">
            <p>Contoh · Americano</p>
            <p className="num"><strong>Rp20.000</strong></p>
            <p>Tunai · pas</p>
          </div>
        </figure>
        <div className="demoCopy">
          <h2 id="demo-title">Mau coba jadi kasir?</h2>
          <p className="lead">Layani satu pelanggan dari awal sampai akhir. Cukup pakai browser, tanpa daftar.</p>
          <a className="cta" href="/demo/">Mulai demo</a>
        </div>
      </div>
    </section>
  );
}

export function NightClose({ free }: { free: string }) {
  return (
    <section className="nightClose" aria-labelledby="malam-title">
      <picture className="nightScene">
        <source media="(max-width:47.99rem)" srcSet="/art/panorama-malam-ponsel.webp" />
        <img src="/art/panorama-malam.webp" width="1760" height="733" alt="" loading="lazy" />
      </picture>
      <div className="nightCopy">
        <h2 id="malam-title">Besok mulai jualan pakai Posmivo?</h2>
        <p className="lead">Siapkan menu dan akun kasirmu hari ini. Kamu bisa mulai gratis.</p>
        <div className="actions center" data-event-category="penutup">
          <a className="cta" href={free}>Daftar Free</a>
          <a className="cta alt" href="/demo/">Coba satu shift</a>
        </div>
      </div>
    </section>
  );
}
