'use client';

import { useState } from 'react';
import { solutionLinks } from './site';

type Access = { free: string; pro: string };
type Step = { title: string; body: string; screen: string; alt: string; phone?: boolean; pro?: boolean };
type Solution = {
  slug: 'kedai-kopi' | 'restoran' | 'cepat-saji';
  title: string; lead: string; art: string;
  steps: Step[];
  question: string; answer: string;
  ctas: (a: Access) => { href: string; label: string; alt?: boolean }[];
};

export const solutions: Record<Solution['slug'], Solution> = {
  'kedai-kopi': {
    slug: 'kedai-kopi',
    title: 'Kopi favoritnya sama, takaran esnya beda',
    lead: 'Pilih panas atau dingin dan tulis permintaan untuk tiap gelas. Dengan Pro, kamu juga bisa mengecek pemakaian bahan sesuai resep.',
    art: '/art/solusi-kedai-kopi.webp',
    steps: [
      { title: '“Yang satu esnya sedikit, ya”', body: 'Catatan hanya menempel pada gelas yang diminta, jadi barista tidak salah membuat.', screen: '/screens/kasir-catatan.webp', alt: 'Keranjang Kasir: Es kopi susu aren dengan catatan Es sedikit, Americano tanpa catatan.' },
      { title: 'Dua gelas, berapa banyak susu?', body: 'Resep contoh memakai 150 ml susu per gelas. Saat dua gelas terjual, stok bahan berkurang 300 ml.', screen: '/screens/stok.webp', alt: 'Daftar persediaan bahan dengan susu segar berstatus menipis.', pro: true },
      { title: 'Sebelum pulang, cek laci dulu', body: 'Cocokkan uang di laci dengan catatan penjualan tunai saat tutup shift.', screen: '/screens/shift-buka.webp', alt: 'Layar Buka shift dengan kas awal contoh Rp100.000.' },
    ],
    question: 'Mulai dari mana?',
    answer: 'Gunakan Free untuk varian dan catatan. Pilih Pro saat kamu perlu menghitung pemakaian bahan dari resep.',
    ctas: (a) => [{ href: '/demo/', label: 'Coba satu shift' }, { href: a.free, label: 'Daftar Free', alt: true }],
  },
  restoran: {
    slug: 'restoran',
    title: 'Satu meja bisa pesan berkali-kali',
    lead: 'Catat pesanan pertama, tambahkan menu berikutnya, lalu selesaikan dalam satu tagihan.',
    art: '/art/solusi-restoran.webp',
    steps: [
      { title: 'Baru duduk', body: 'Pelanggan di Meja 4 membuka menu lewat QR meja dan memilih satu roti.', screen: '/screens/self-order.webp', alt: 'Menu pelanggan Meja 4 di ponsel dengan satu Roti bakar Rp15.000 di keranjang.', phone: true, pro: true },
      { title: 'Tambah roti', body: 'Pelayan mengecek permintaan Meja 4 dan mengonfirmasinya ke tagihan yang sama.', screen: '/screens/pesanan.webp', alt: 'Daftar Pesanan dengan satu self order Meja 4 menunggu konfirmasi.', pro: true },
      { title: 'Siap pulang', body: 'Kasir mengecek tagihan Meja 4: dua kopi Rp40.000 dan satu roti Rp15.000, total Rp55.000.', screen: '/screens/meja-detail.webp', alt: 'Detail Meja 4 dengan Americano, Es kopi susu aren, dan Roti bakar, total Rp55.000.' },
    ],
    question: 'Bagaimana kalau bayar langsung?',
    answer: 'Free mendukung makan di sini dengan pembayaran langsung. Untuk QR per meja dan tagihan terbuka, pilih Pro.',
    ctas: (a) => [{ href: a.pro, label: 'Pilih Pro' }, { href: '/harga/#perbandingan', label: 'Bandingkan paket', alt: true }],
  },
  'cepat-saji': {
    slug: 'cepat-saji',
    title: 'Makan di sini atau take away?',
    lead: 'Tentukan jenis pesanan sejak awal, cek isi pesanan, lalu catat pembayarannya.',
    art: '/art/solusi-cepat-saji.webp',
    steps: [
      { title: 'Di depan kasir', body: 'Pilih jenis pesanan dan menu sebelum pelanggan membayar.', screen: '/screens/kasir.webp', alt: 'Layar Kasir dengan kategori, foto menu, dan keranjang.' },
      { title: 'Di bagian persiapan', body: 'Di Pro, tiket Bar dan Dapur dipisah per kategori menu. Contohnya, kopi disiapkan di Bar dan roti di Dapur.', screen: '/screens/menu.webp', alt: 'Daftar Menu dan resep dengan kategori minuman dan makanan.', pro: true },
      { title: 'Saat pelanggan membayar', body: 'Catat tunai, atau cek QRIS statis yang masuk lalu konfirmasi manual di kasir.', screen: '/screens/kasir.webp', alt: 'Keranjang Kasir siap dibayar dengan total Rp40.000.' },
    ],
    question: 'Bisa mencatat pesanan dari mitra?',
    answer: 'Di Pro, kamu bisa memasukkan pesanan GoFood dan GrabFood secara manual.',
    ctas: (a) => [{ href: a.free, label: 'Daftar Free' }, { href: '/fitur/kasir/', label: 'Lihat fitur kasir', alt: true }],
  },
};

export function SolutionsIndex() {
  return (
    <>
      <section className="pageHero">
        <div className="wrap intro">
          <h1>Seperti apa jam sibuk di tempatmu?</h1>
          <p className="lead">Pilih situasi yang paling sering kamu temui. Kita mulai dari sana.</p>
        </div>
        <ul className="wrap windows street">
          {solutionLinks.map((s) => (
            <li key={s.href} className="window">
              <a href={s.href}>
                <span className="windowGlass"><img src={s.art} width="960" height="600" alt="" style={{ viewTransitionName: `solusi-${s.href.split('/')[2]}` }} /></span>
                <span className="windowLabel">{s.label}</span>
                <strong>{s.scene}</strong>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section className="section tight">
        <div className="wrap intro">
          <h2>Melayani lebih dari satu cara?</h2>
          <p className="lead">Banyak kedai juga punya meja dan antrean take away. Lihat semua fitur untuk menggabungkannya.</p>
          <a className="cta" href="/fitur/">Lihat semua fitur</a>
        </div>
      </section>
    </>
  );
}

export function SolutionPage({ slug, access }: { slug: Solution['slug']; access: Access }) {
  const s = solutions[slug];
  const [mode, setMode] = useState<'dine' | 'take'>('dine');
  return (
    <>
      <section className="pageHero warm">
        <div className="wrap solutionHead">
          <div className="intro left">
            <a className="crumb" href="/solusi/">Solusi usaha</a>
            <h1>{s.title}</h1>
            <p className="lead">{s.lead}</p>
          </div>
          <img className="solutionArt" src={s.art} width="960" height="600" alt="" style={{ viewTransitionName: `solusi-${slug}` }} />
        </div>
      </section>

      {slug === 'cepat-saji' && (
        <section className="section tight" aria-labelledby="jenis-title">
          <div className="wrap orderType">
            <h2 id="jenis-title">Pilih jenis pesanan</h2>
            <div className="segment" role="group" aria-label="Jenis pesanan">
              <button type="button" aria-pressed={mode === 'dine'} onClick={() => setMode('dine')}>Makan di sini</button>
              <button type="button" aria-pressed={mode === 'take'} onClick={() => setMode('take')}>Take away</button>
            </div>
            <div className="orderTicket" role="status">
              <span className="orderIcon" aria-hidden="true">{mode === 'dine' ? <TrayIcon /> : <BagIcon />}</span>
              <p><strong>{mode === 'dine' ? 'Makan di sini' : 'Take away'}</strong> · 2 menu · <span className="num">Rp40.000</span></p>
              <span className="example">Contoh</span>
            </div>
          </div>
        </section>
      )}

      <section className="section" aria-label="Langkah">
        <ol className="wrap solutionSteps">
          {s.steps.map((step, i) => (
            <li key={step.title} className="solutionStep">
              <div className="stepText">
                {slug === 'kedai-kopi' && <CoffeeJourney step={i} />}
                <p className="stepNum num">{String(i + 1).padStart(2, '0')}{step.pro && <span className="tag pro">Pro</span>}</p>
                <h2>{step.title}</h2>
                <p>{step.body}</p>
                {slug === 'kedai-kopi' && i === 2 && <a className="textLink" href="/demo/">Coba penjualan tunai</a>}
                {slug === 'restoran' && i === 2 && <a className="textLink" href="/fitur/meja/">Lihat dari sisi kasir</a>}
              </div>
              <figure className={step.phone ? 'shot phone' : 'shot'}>
                <img src={step.screen} width={step.phone ? 390 : 1280} height={step.phone ? 844 : 800} alt={step.alt} loading="lazy" decoding="async" />
              </figure>
            </li>
          ))}
        </ol>
      </section>

      <section className="section warm tight">
        <div className="narrow planAnswer">
          <h2>{s.question}</h2>
          <p className="lead">{s.answer}</p>
          <div className="actions" data-event-category={`solusi-${slug}`}>
            {s.ctas(access).map((c) => <a key={c.label} className={c.alt ? 'cta alt' : 'cta'} href={c.href}>{c.label}</a>)}
          </div>
        </div>
      </section>
    </>
  );
}

function TrayIcon() {
  return <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 26h30M8 26a12 12 0 0 1 24 0M20 12v2M3 30h34" /></svg>;
}
function BagIcon() {
  return <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M9 14h22l-2 21H11L9 14Z" /><path d="M15 14v-3a5 5 0 0 1 10 0v3" /></svg>;
}

function CoffeeJourney({ step }: { step: number }) {
  return (
    <svg className="coffeeJourney" viewBox="0 0 260 120" aria-hidden="true" stroke="var(--service-ink)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3">
      <path d="M6 95H254L236 110H18Z" fill="var(--service-ochre)" />
      {step === 0 && <g><path d="M104 16H208L194 73H93Z" fill="var(--service-teal)"/><path d="M140 73V86H112V94H166V86H152V73" fill="var(--service-paper)"/></g>}
      {step === 1 && <g><path d="M45 90V14H190V39H68V85H191V95H45Z" fill="var(--service-teal)"/><path d="M110 39V49H142V39M142 44H173" fill="var(--service-paper)"/><circle cx="63" cy="26" r="6" fill="var(--service-ochre)"/></g>}
      {step === 2 && <g><path d="M247 98L212 89L157 92Q148 91 151 83L182 78L168 63Q168 56 176 56L216 67L256 77" fill="var(--service-ochre)"/><path d="M233 67L259 70V106L222 97Z" fill="var(--service-mint)"/></g>}
      <g className="coffeeCup" transform={`translate(${[21,96,149][step]} ${step === 2 ? -13 : 0})`}>
        <path d="M56 58C82 49 80 82 55 78" fill="none" strokeWidth="5" />
        <path d="M7 53H59Q58 92 35 92Q10 92 7 53Z" fill="var(--primary)" />
        <ellipse cx="33" cy="53" rx="26" ry="5" fill="var(--service-paper)" />
        <path d="M10 92H62" strokeWidth="5" />
        {step !== 1 && <path d="M23 42Q14 34 22 25M40 44Q32 34 41 20" fill="none" stroke="var(--service-teal)"/>}
      </g>
    </svg>
  );
}
