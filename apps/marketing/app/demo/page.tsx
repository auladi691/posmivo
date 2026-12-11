'use client';

import { useState } from 'react';
import { Button } from '@/components/design-system/button';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';

const steps = [
  ['Buka shift', 'Kas awal di laci', 100000, 'Buka shift contoh'],
  ['Catat pesanan', 'Satu kopi, bawa pulang', 20000, 'Tambahkan kopi'],
  ['Terima tunai', 'Pelanggan membayar dengan uang pas', 20000, 'Catat pembayaran contoh'],
  ['Cocokkan laci', 'Kas awal + satu penjualan tunai', 120000, 'Tutup shift contoh'],
  ['Shift selesai', 'Kas akhir cocok. Selisih', 0, 'Ulangi demo'],
] as const;

export default function Demo() {
  const [step, setStep] = useState(0);
  const [heading, label, amount, action] = steps[step]!;
  return <main id="utama" className="wrap demo"><h1>Satu shift di kedai kopi</h1>
    <p>Demo tanpa akun. Semua nominal adalah contoh dan hanya ditampilkan di browser ini.</p>
    <section className="counter"><div role="status" aria-live="polite" aria-atomic="true">
      <small>Langkah {step + 1} dari {steps.length}</small><h2>{heading}</h2>
      <p>{label}</p><strong>{uang(amount)}</strong>
    </div><Button onClick={() => setStep((step + 1) % steps.length)}>{action}</Button></section>
    <a href="/#paket">Bandingkan paket</a>
  </main>;
}
