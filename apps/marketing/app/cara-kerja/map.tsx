'use client';

import { useEffect, useRef, useState } from 'react';

const people = [
  { name: 'Pelanggan', title: 'Boleh tambah satu roti?', body: 'Dua kopi Rp40.000 sudah masuk tagihan. Pelanggan memindai QR meja 4 dan memilih roti Rp15.000.', status: 'Menunggu konfirmasi', screen: '/screens/self-order.webp', alt: 'Keranjang pelanggan Meja 4 berisi satu Roti bakar Rp15.000.', x: 24, y: 11, phone: true },
  { name: 'Pelayan', title: 'Untuk meja 4, ya', body: 'Buka rincian tambahan dan cek nomor meja. Setelah konfirmasi, roti masuk ke tagihan yang sama.', status: 'Setelah dikonfirmasi: bayar di kasir', screen: '/screens/pesanan.webp', alt: 'Self order Meja 4 menunggu konfirmasi pelayan.', x: 48, y: 45 },
  { name: 'Dapur', title: 'Satu roti siap disajikan', body: 'Roti berpindah dari meja persiapan ke meja 4. Pelayan mengecek nomor meja sebelum menyajikannya.', status: 'Siap disajikan', screen: '/art/benefit-stok.webp', alt: 'Roti yang disiapkan untuk Meja 4.', x: 80, y: 20 },
  { name: 'Kasir', title: 'Semuanya Rp55.000', body: 'Cek dua kopi dan satu roti di Tagihan aktif. Setelah pembayaran contoh, tagihan menjadi lunas.', status: 'Setelah pembayaran contoh: lunas · Rp55.000', screen: '/screens/meja-detail.webp', alt: 'Tagihan Meja 4: dua kopi dan satu roti, total Rp55.000.', x: 70, y: 76 },
  { name: 'Pemilik', title: 'Penjualan tadi sudah tercatat', body: 'Buka riwayat penjualan. Transaksi meja 4 senilai Rp55.000 ikut tercatat.', status: 'Penjualan tercatat', screen: '/screens/laporan.webp', alt: 'Laporan penjualan Posmivo dengan data contoh.', x: 22, y: 78 },
] as const;

export function CafeMap() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = Array.from(list.current!.children);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setActive(items.indexOf(entry.target));
    }, { rootMargin: '-40% 0px -40% 0px' });
    items.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const p = people[active]!;
  return (
    <div className="mapDemo" id="denah">
      <p className="example">Contoh alur restoran dengan Pro</p>
      <div className="mapGrid">
        <div>
          <div className="floor" aria-label="Denah Kopi Senja, pilih satu tokoh">
            <svg viewBox="0 0 600 440" aria-hidden="true" className="floorArt">
              {/* Dinding dan jendela */}
              <rect x="8" y="8" width="584" height="424" rx="32" fill="var(--m-warm)" stroke="var(--service-ink)" strokeWidth="5" />
              <path d="M64 8h180M320 8h150" stroke="var(--primary)" strokeWidth="10" strokeLinecap="round" />
              <path d="M305 10v180h285M305 270v160" fill="none" stroke="var(--service-ink)" strokeWidth="4" />
              {/* Meja 4 dan dua kursi */}
              <ellipse cx="142" cy="115" rx="70" ry="52" fill="var(--service-ochre)" />
              <circle cx="142" cy="115" r="42" fill="var(--service-paper)" />
              <circle cx="68" cy="115" r="20" fill="var(--service-teal)" />
              <circle cx="216" cy="115" r="20" fill="var(--service-teal)" />
              <text x="142" y="122" textAnchor="middle" fontSize="22" fontWeight="650" fill="var(--vd-ink)">4</text>
              {/* Pot biru di jendela */}
              <path d="M80 28h28l-4 22H84z" fill="var(--primary)" />
              <path d="M94 29c-16-20-30 0 0 0M94 29c18-20 32 0 0 0" fill="var(--service-mint)" stroke="var(--service-teal)" strokeWidth="2" />
              {/* Dapur, mesin espresso, konter kasir */}
              <rect x="330" y="34" width="230" height="58" rx="14" fill="var(--service-teal)" />
              <rect x="358" y="46" width="65" height="34" rx="7" fill="var(--service-paper)" />
              <circle cx="464" cy="63" r="16" fill="var(--service-paper)" />
              <circle cx="513" cy="63" r="16" fill="var(--service-paper)" />
              <rect x="355" y="250" width="190" height="105" rx="18" fill="var(--service-ochre)" />
              <rect x="380" y="266" width="84" height="52" rx="8" fill="var(--vd-ink)" />
              <rect x="388" y="274" width="68" height="36" rx="4" fill="var(--m-sky)" />
              {/* Jalur pesanan */}
              <path d="M142 160Q238 225 285 180T473 121L446 262Q407 370 164 340" fill="none" stroke="var(--service-coral)" strokeWidth="5" strokeDasharray="5 13" strokeLinecap="round" />
              <circle className="mapHighlight" cx={p.x * 6} cy={p.y * 4.4} r="64" fill="var(--primary-soft)" fillOpacity=".52" stroke="var(--primary)" strokeWidth="3" />
            </svg>
            {people.map((person, index) => (
              <button key={person.name} type="button" className="mapPin" aria-pressed={index === active} style={{ left: `${person.x}%`, top: `${person.y}%` }} onClick={() => setActive(index)}>
                <span className="mapDot" aria-hidden="true" />{person.name}
              </button>
            ))}
          </div>
          <div className="mapPager">
            <button type="button" className="cta alt small" disabled={active === 0} onClick={() => setActive(active - 1)}>Sebelumnya</button>
            <span className="num">{active + 1} / {people.length}</span>
            <button type="button" className="cta alt small" disabled={active === people.length - 1} onClick={() => setActive(active + 1)}>Berikutnya</button>
          </div>
        </div>
        <div className="perspective" aria-live="polite">
          <p className="eyebrow">Dari sisi {p.name.toLowerCase()}</p>
          <h2>{p.title}</h2>
          <p>{p.body}</p>
          <figure className={p.name === 'Dapur' ? 'kitchenArt' : 'phone' in p ? 'shot phone' : 'shot'}>
            <img src={p.screen} alt={p.alt} width={'phone' in p ? 390 : 1280} height={'phone' in p ? 844 : 800} loading="lazy" />
          </figure>
          <p className="mapStatus"><span className="dot" aria-hidden="true" />{p.status}</p>
          {active === 4 && <a className="textLink" href="/fitur/laporan/">Lihat laporan</a>}
        </div>
      </div>
      <details className="mapTranscript">
        <summary>Baca semua sudut pandang</summary>
        <ol ref={list}>{people.map((person, index) => <li key={person.name}>
          <h3><button type="button" aria-pressed={active === index} onClick={() => setActive(index)}>{person.name}: {person.title}</button></h3>
          <p>{person.body}</p><p>{person.status}</p>
        </li>)}</ol>
      </details>
    </div>
  );
}
