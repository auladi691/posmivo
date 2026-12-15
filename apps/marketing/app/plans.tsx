import { monthlyOutletPrices } from '@pos/contracts';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';
import { customHref } from './pricing-model';

type Access = { free: string; pro: string; login: string };
type Props = { access: Access };
type PlansProps = Props & { /** Hanya di halaman Harga: id `free`, `pro`, `custom` untuk /harga/#pro. */ anchors?: boolean };

/** Tiga kartu paket. Dipakai Beranda dan Harga; tanpa section, judul, atau id. */
export function Plans({ access, anchors }: PlansProps) {
  const cards = [
    { tier: 'free', name: 'Free', title: 'Mulai dari satu kedai', price: uang(0), unit: 'tanpa batas waktu',
      items: ['1 outlet', 'Pemilik + 1 kasir', '50 produk aktif', 'QR umum dan stok produk jadi'], href: access.free, cta: 'Daftar Free' },
    { tier: 'pro', name: 'Pro', title: 'Saat tim dan menu bertambah', price: uang(monthlyOutletPrices.pro), unit: 'per outlet per bulan',
      items: ['Hingga 3 outlet', '30 akun aktif per outlet, termasuk pemilik', 'Produk tanpa batas', 'QR meja, resep, dan laporan per outlet'], href: access.pro, cta: 'Pilih Pro' },
    { tier: 'custom', name: 'Custom', title: 'Punya alur kerja khusus?', price: 'Harga dasar Pro', unit: '+ penawaran khusus',
      items: ['Bahas jumlah outlet, kebutuhan tim, dan pendampingan.', 'Biaya penyiapan dan biaya rutin dirinci terpisah.'], href: customHref(), cta: 'Ceritakan kebutuhanmu' },
  ];
  return (
    <div className="plans" data-event-category="paket">
      {cards.map((c) => (
        <article key={c.tier} id={anchors ? c.tier : undefined} className="plan" data-tier={c.tier}>
          <img src={`/art/paket-${c.tier}.webp`} width={1254} height={418} alt="" loading="lazy" decoding="async" />
          <div className="planBody">
            <h3 className="tierName">{c.name}</h3>
            <p className="planTitle">{c.title}</p>
            <p className="price"><strong className="money">{c.price}</strong> {c.unit}</p>
            <ul>{c.items.map((i) => <li key={i}>{i}</li>)}</ul>
            <a className={c.tier === 'custom' ? 'cta alt' : 'cta'} href={c.href}>{c.cta}</a>
          </div>
        </article>
      ))}
    </div>
  );
}
