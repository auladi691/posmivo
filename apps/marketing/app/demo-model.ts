// Satu Americano take away, satu shift. Semua angka contoh; langkah hanya maju lewat tindakan pengguna.
export const opening = 100_000;
export const americano = 20_000;

export const steps = [
  { title: 'Buka shift', guide: 'Ada Rp100.000 di laci sebelum kamu mulai jualan.', action: 'Buka shift contoh' },
  { title: 'Catat pesanan', guide: 'Pelanggan memesan satu Americano seharga Rp20.000 untuk take away.', action: 'Tambahkan Americano' },
  { title: 'Terima tunai', guide: 'Pelanggan membayar pas Rp20.000.', action: 'Catat pembayaran contoh' },
  { title: 'Cocokkan laci', guide: 'Kas awal Rp100.000 + penjualan tunai Rp20.000. Uang di laci Rp120.000.', action: 'Tutup shift contoh' },
  { title: 'Shift selesai', guide: 'Kasnya cocok.', action: null },
] as const;

export type DemoState = { step: number };

export function summary({ step }: DemoState) {
  const sold = step >= 2 ? americano : 0;
  const paid = step >= 3 ? americano : 0;
  return {
    cart: step >= 2 ? 1 : 0,
    sales: paid,
    expected: opening + paid,
    counted: step >= 4 ? opening + paid : null,
    difference: step >= 4 ? 0 : null,
    total: sold,
    done: step >= 4,
  };
}

export const next = ({ step }: DemoState): DemoState => ({ step: Math.min(step + 1, steps.length - 1) });

const key = 'posmivo:demo:step';
export function load(): DemoState {
  let n: number;
  try { n = Number(sessionStorage.getItem(key)); } catch { return { step: 0 }; }
  return { step: Number.isInteger(n) && n >= 0 && n < steps.length ? n : 0 };
}
export function save(state: DemoState) {
  try {
    if (state.step) sessionStorage.setItem(key, String(state.step));
    else sessionStorage.removeItem(key);
  } catch { /* Mode privat tetap memakai state React selama tab terbuka. */ }
}
export function reset(): DemoState {
  save({ step: 0 });
  return { step: 0 };
}
