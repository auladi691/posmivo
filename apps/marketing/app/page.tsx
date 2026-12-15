import { access, pageMetadata } from './access';
import { Hero } from './hero';
import { DayStory } from './home-sections';
import { Benefits, DemoInvite, NightClose, Solutions } from './home-blocks';
import { Plans } from './plans';
import { FaqList } from './faq-list';
import { homeFaqs } from './faq';
import './home.css';
import './pricing.css';

export const metadata = pageMetadata('/', {
  title: 'Aplikasi kasir untuk kedai dan restoran',
  description: 'Catat pesanan, terima pembayaran, dan cek hasil jualan di satu aplikasi kasir untuk kedai dan restoran. Mulai gratis untuk satu outlet.',
});

export default function Home() {
  return (
    <main id="utama">
      <link rel="preload" as="image" fetchPriority="high" type="image/avif" media="(max-width:47.99rem)" href="/art/hero-ponsel.avif" />
      <link rel="preload" as="image" fetchPriority="high" type="image/avif" media="(min-width:48rem) and (max-width:74.99rem)" href="/art/hero-tablet.avif" />
      <link rel="preload" as="image" fetchPriority="high" type="image/avif" media="(min-width:75rem)" href="/art/hero-desktop.avif" />
      <Hero free={access.free} />
      <Benefits />
      <DayStory />
      <Solutions />
      <DemoInvite />
      <section id="paket" className="section warm homePlans" aria-labelledby="paket-title">
        <div className="wrap">
          <div className="intro"><p className="eyebrow">Paket</p><h2 id="paket-title">Mulai gratis, tambah fitur saat kamu perlu</h2></div>
          <Plans access={access} />
          <p className="allPlans"><a className="textLink" href="/harga/#perbandingan">Bandingkan semua fitur</a></p>
        </div>
      </section>
      <section className="section" aria-labelledby="faq-title">
        <div className="narrow">
          <div className="intro"><p className="eyebrow">Pertanyaan umum</p><h2 id="faq-title">Masih ada yang ingin kamu tahu?</h2></div>
          <FaqList items={homeFaqs} />
          <p className="allPlans"><a className="textLink" href="/bantuan/faq/">Lihat semua pertanyaan</a></p>
        </div>
      </section>
      <NightClose free={access.free} />
    </main>
  );
}
