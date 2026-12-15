import { HeroTry } from './hero-try';
import { HeroMotion } from './hero-motion';

/** Hero Beranda: panorama pagi Kopi Senja, tablet Kasir asli di tengah, ponsel pemilik dan kartu pesanan sebagai aksen. */
export function Hero({ free }: { free: string }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <picture className="heroScene" aria-hidden="true">
        <source media="(max-width: 47.99rem)" type="image/avif" srcSet="/art/hero-ponsel.avif" />
        <source media="(max-width: 47.99rem)" srcSet="/art/hero-ponsel.webp" />
        <source media="(max-width: 74.99rem)" type="image/avif" srcSet="/art/hero-tablet.avif" />
        <source media="(max-width: 74.99rem)" srcSet="/art/hero-tablet.webp" />
        <source type="image/avif" srcSet="/art/hero-desktop.avif" />
        <img src="/art/hero-desktop.webp" width="1920" height="1600" alt="" fetchPriority="high" />
      </picture>
      <svg className="morningClouds" viewBox="0 0 1440 320" aria-hidden="true" focusable="false">
        <path d="M-28 247Q35 232 67 239C79 218 96 217 112 221C143 168 197 185 205 209Q233 200 248 225Q276 221 301 242Q160 259-28 247" />
        <path d="M1127 169q32-15 57-10q13-19 33-15c22-43 76-41 90-8q29-8 50 22q42-5 89 8q-134 15-319 3" />
      </svg>
      <div className="heroCopy">
        <h1 id="hero-title">Jualan lebih tenang, <br />usaha lebih tertata</h1>
        <p className="heroLead">Catat pesanan, terima pembayaran, dan cek hasil jualan di satu aplikasi kasir untuk kedai dan restoran.</p>
        <div className="actions center" data-event-category="hero">
          <a className="cta" href={free}>
            Daftar Free
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 16 16 4M5 4h11v11" />
            </svg>
          </a>
          <a className="cta alt" href="/demo/">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
              <path d="M3 2a1 1 0 0 1 1.5-.87l10 6a1 1 0 0 1 0 1.74l-10 6A1 1 0 0 1 3 14Z" />
            </svg>
            Coba satu shift
          </a>
        </div>
        <p className="heroNote">Gratis untuk satu outlet. Tanpa batas waktu.</p>
      </div>

      <div className="heroStage">
        <figure className="tablet" data-parallax="device">
          <div className="tabletScreen">
            <img
              src="/screens/kasir.webp" srcSet="/screens/kasir-760.webp 760w, /screens/kasir.webp 1280w" sizes="(max-width: 767px) 90vw, 1280px"
              width="1280"
              height="800"
              fetchPriority="high"
              alt="Layar Kasir Posmivo dengan contoh data Kopi Senja: kategori, foto menu, dan keranjang berisi Americano dan Es kopi susu aren, total Rp40.000."
            />
            <div className="tryLayer"><HeroTry /></div>
          </div>
          <figcaption className="srOnly">Contoh layar Kasir di tablet.</figcaption>
        </figure>
        <a className="tryMobile" href="/demo/">Coba demo kasir</a>
        <div className="companions">
        <figure className="phone" data-parallax="phone">
          <img loading="lazy" src="/screens/beranda-224.webp" width="390" height="844" alt="Beranda pemilik di ponsel, contoh outlet Kopi Senja Pusat pada pagi hari." />
        </figure>
        <aside className="orderCard" data-parallax="card" aria-label="Contoh pesanan baru">
          <p className="orderKicker"><span className="dot" aria-hidden="true" />Pesanan baru · Meja 4</p>
          <p className="orderItem"><span>1 × Kopi susu</span><span>Es sedikit</span></p>
          <p className="orderMeta">Contoh · 09.30</p>
        </aside>
        </div>
      </div>
      <HeroMotion />
    </section>
  );
}
