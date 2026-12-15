'use client';

import { useRef, useState } from 'react';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';
import { americano } from './demo-model';
import { track } from './events';

/** Simulasi terbatas di layar tablet hero (desktop). Tidak ada akun, transaksi, atau penyimpanan. */
export function HeroTry() {
  const [active, setActive] = useState(false);
  const [qty, setQty] = useState(0);
  const opener = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);

  const start = () => {
    setActive(true);
    setQty(0);
    track('demo_start', 'hero');
    requestAnimationFrame(() => first.current?.focus());
  };
  const exit = () => {
    setActive(false);
    requestAnimationFrame(() => { if (document.activeElement === document.body) opener.current?.focus(); });
  };

  if (!active) {
    return (
      <button ref={opener} type="button" className="tryOpen" onClick={start}>
        Coba di layar ini
      </button>
    );
  }

  return (
    <div
      className="trySim"
      role="region"
      aria-label="Simulasi kasir, contoh"
      onKeyDown={(e) => { if (e.key === 'Escape') exit(); }}
    >
      <div className="tryBar">
        <span className="tryTag">Contoh</span>
        <button type="button" className="tryExit" onClick={exit}>Kembali ke tampilan awal</button>
      </div>
      <div className="tryBody">
        <div className="tryMenu">
          <p className="tryLabel">Kopi</p>
          <button ref={first} type="button" className="tryItem" aria-disabled={qty === 1} onClick={() => setQty(1)} aria-label={`Tambah Americano, ${uang(americano)}`}>
            <img src="/art/americano.webp" width="120" height="120" alt="" />
            <span><strong>Americano</strong>{uang(americano)}</span>
          </button>
        </div>
        <div className="tryCart" aria-live="polite">
          <p className="tryLabel">Keranjang</p>
          {qty === 0 ? (
            <p className="tryEmpty">Pilih Americano untuk menambahkannya.</p>
          ) : (
            <>
              <p className="tryLine"><span>{qty} × Americano</span><span>{uang(qty * americano)}</span></p>
              <p className="tryTotal"><span>Total</span><strong>{uang(qty * americano)}</strong></p>
            </>
          )}
          <div className="tryActions">
            <button type="button" className="tryReset" onClick={() => setQty(0)} disabled={qty === 0}>Ulangi</button>
            <a className="cta small" href="/demo/">Lanjut ke demo penuh</a>
          </div>
        </div>
      </div>
    </div>
  );
}
