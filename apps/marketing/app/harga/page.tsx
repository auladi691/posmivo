import { access, pageMetadata } from '../access';
import { whatsapp } from '../site';
import { monthlyOutletPrices } from '@pos/contracts';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';
import { Pricing } from '../pricing';
import { FaqList } from '../faq-list';
import { faqGroups } from '../faq';
import '../pricing.css';

export const metadata = pageMetadata('/harga/', {
  title: `Harga Free, Pro ${uang(monthlyOutletPrices.pro)} per outlet, dan Custom`,
  description: `Mulai gratis untuk satu outlet. Pro ${uang(monthlyOutletPrices.pro)} per outlet per bulan hingga tiga outlet dan 30 akun aktif per outlet. Hitung biaya dan bandingkan fitur.`,
});

export default function Page() {
  return (
    <main id="utama">
      <Pricing access={access} />
      <section className="section" aria-labelledby="harga-faq">
        <div className="narrow">
          <div className="intro"><h2 id="harga-faq">Pertanyaan tentang paket</h2></div>
          <FaqList items={faqGroups[2]!.items} />
          <a className="textLink" href={whatsapp}>Tanya paket lewat WhatsApp</a>
        </div>
      </section>
    </main>
  );
}
