'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { useReadingPosition } from './reading-position';
import { Button } from '@/components/design-system/button';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';
import { americano, opening } from './demo-model';

// Delapan mini demo halaman fitur. Semua angka contoh, hanya berubah lewat tindakan pengunjung, tanpa penyimpanan.
const kopi = 20_000;
const roti = 15_000;

function Mini({ id, title, hint, status, actions, children }: {
  id: string; title: string; hint: string; status: string; actions: ReactNode; children: ReactNode;
}) {
  return (
    <div className="mini" data-mini={id}>
      <div className="miniHead">
        <span className="example">Contoh</span>
        <p className="miniTitle">{title}</p>
      </div>
      <p className="miniHint">{hint}</p>
      <div className="miniBody">{children}</div>
      <p className="miniStatus" role="status">{status}</p>
      <div className="actions miniActions">{actions}</div>
    </div>
  );
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <Button variant={on ? 'primary' : 'secondary'} aria-pressed={on} onClick={onClick}>{children}</Button>;
}

function Reset({ disabled, onClick }: { disabled: boolean; onClick: () => void }) {
  return <Button variant="tertiary" disabled={disabled} onClick={onClick}>Ulangi contoh</Button>;
}

function Line({ label, value, note, on }: { label: string; value: string; note?: string; on?: boolean }) {
  return (
    <li className="miniLine" data-on={on || undefined}>
      <span>{label}{note && <small className="miniNote">{note}</small>}</span>
      <span className="money">{value}</span>
    </li>
  );
}

function Total({ label = 'Total', value }: { label?: string; value: number }) {
  return <p className="miniTotal"><span>{label}</span><strong className="money">{uang(value)}</strong></p>;
}

/* 1 · Kasir: pilih gelas untuk memeriksa catatannya. */
const glasses = [
  { id: 'panas', label: 'Kopi susu panas', note: undefined },
  { id: 'dingin', label: 'Kopi susu dingin', note: 'Es sedikit' },
] as const;

export function KasirMini() {
  const [pick, setPick] = useState<(typeof glasses)[number]['id'] | null>(null);
  const glass = glasses.find((g) => g.id === pick);
  return (
    <Mini
      id="kasir" title="Keranjang · 2 item" hint="Pilih gelas untuk memeriksa catatannya."
      status={glass ? `${glass.label}: ${glass.note ?? 'tanpa catatan'}.` : 'Belum ada gelas yang dipilih.'}
      actions={<Reset disabled={!pick} onClick={() => setPick(null)} />}
    >
      <div className="miniGlasses">
        {glasses.map((g) => (
          <button key={g.id} type="button" className="miniGlass" aria-pressed={pick === g.id} onClick={() => setPick(g.id)}>
            {g.id === 'panas' ? <HotCup /> : <IcedGlass />}
            <span>{g.label}</span>
          </button>
        ))}
      </div>
      <ul className="miniLines">
        {glasses.map((g) => <Line key={g.id} label={`1 × ${g.label}`} note={g.note} value={uang(kopi)} on={pick === g.id} />)}
      </ul>
      <Total value={kopi * 2} />
    </Mini>
  );
}

/* 2 · Pesanan: buka satu pesanan mandiri, baca detail, konfirmasi. Tanpa bunyi. */
export function PesananMini() {
  const [step, setStep] = useState(0);
  const status = ['Ada 1 pesanan baru menunggu konfirmasi.', 'Detail pesanan terbuka.', 'Pesanan contoh dikonfirmasi. Lanjutkan ke pembayaran atau tambahkan ke tagihan meja dengan Pro.'][step]!;
  return (
    <Mini
      id="pesanan" title="Pesanan mandiri" hint="Buka pesanan yang masuk, lalu cek isinya sebelum konfirmasi." status={status}
      actions={<>
        {step < 2 && <Button onClick={() => setStep(step + 1)}>{step ? 'Konfirmasi pesanan contoh' : 'Lihat pesanan'}</Button>}
        <Reset disabled={step === 0} onClick={() => setStep(0)} />
      </>}
    >
      <div className="miniOrder" data-state={['baru', 'detail', 'konfirmasi'][step]}>
        <p className="miniOrderHead">
          <span className="dot" aria-hidden="true" />
          <strong>Meja 4</strong>
          <span className="tag pro">QR meja · Pro</span>
          <span className="miniBadge">{step === 2 ? 'Dikonfirmasi' : 'Menunggu konfirmasi'}</span>
        </p>
        <ul className="miniLines" key={step}>
          <Line label="1 × Roti bakar" value={uang(roti)} note={step > 0 ? 'Tanpa catatan' : undefined} />
        </ul>
        {step > 0 && <Total value={roti} />}
      </div>
    </Mini>
  );
}

/* 3 · Meja: tambah roti ke tagihan aktif Meja 4. */
export function MejaMini() {
  const [added, setAdded] = useState(false);
  const total = kopi * 2 + (added ? roti : 0);
  return (
    <Mini
      id="meja" title="Tagihan aktif · Meja 4" hint="Pelanggan di meja 4 minta tambah satu roti."
      status={added ? `Roti masuk ke tagihan yang sama. Total ${uang(total)}.` : `Dua kopi sudah tercatat. Total ${uang(total)}.`}
      actions={<>
        <Button onClick={() => setAdded(true)} disabled={added}>Tambah roti</Button>
        <Reset disabled={!added} onClick={() => setAdded(false)} />
      </>}
    >
      <p className="miniMeta"><span className="tag pro">Pro</span> Tagihan terbuka</p>
      <ul className="miniLines">
        <Line label="2 × Kopi susu" value={uang(kopi * 2)} />
        {added && <Line label="1 × Roti bakar" value={uang(roti)} on />}
      </ul>
      <Total value={total} />
    </Mini>
  );
}

/* 4 · Self order: pelanggan mengirim, kasir mengecek. Total hanya dihitung sekali. */
export function SelfOrderMini() {
  const [step, setStep] = useState(0);
  const status = [
    'Pelanggan sedang memilih menu.',
    'Pesanan masuk ke kasir dan menunggu konfirmasi.',
    'Pesanan contoh dikonfirmasi oleh tim.',
  ][step]!;
  return (
    <Mini
      id="self-order" title="Satu pesanan, dua layar" hint="Kirim pesanan dari ponsel pelanggan, lalu cek di kasir." status={status}
      actions={<Reset disabled={step === 0} onClick={() => setStep(0)} />}
    >
      <div className="miniSplit">
        <section className="miniSide" aria-label="Di meja pelanggan">
          <p className="miniSideLabel">Di meja pelanggan</p>
          <QrArt />
          <ul className="miniLines"><Line label="1 × Roti bakar" value={uang(roti)} /></ul>
          <Button size="sm" disabled={step > 0} onClick={() => setStep(1)}>{step > 0 ? 'Pesanan terkirim' : 'Kirim pesanan contoh'}</Button>
        </section>
        <section className="miniSide" aria-label="Di kasir">
          <p className="miniSideLabel">Di kasir</p>
          {step === 0 ? (
            <p className="miniEmpty">Belum ada pesanan baru.</p>
          ) : (
            <div className="miniOrder" data-state={step === 2 ? 'konfirmasi' : 'baru'}>
              <p className="miniOrderHead">
                <span className="dot" aria-hidden="true" /><strong>Meja 4</strong>
                <span className="tag pro">QR meja · Pro</span>
                <span className="miniBadge">{step === 2 ? 'Dikonfirmasi' : 'Menunggu konfirmasi'}</span>
              </p>
              <ul className="miniLines"><Line label="1 × Roti bakar" value={uang(roti)} /></ul>
              {step === 1 && <Button size="sm" onClick={() => setStep(2)}>Konfirmasi pesanan</Button>}
            </div>
          )}
        </section>
      </div>
    </Mini>
  );
}

/* 5 · Stok: resep contoh 150 ml susu per gelas. */
export function StokMini() {
  const [cups, setCups] = useState<1 | 2>(1);
  return (
    <Mini
      id="stok" title="Resep Kopi susu" hint="Pilih jumlah gelas yang terjual."
      status={`${cups} gelas terjual, susu terpakai ${cups * 150} ml.`}
      actions={<Reset disabled={cups === 1} onClick={() => setCups(1)} />}
    >
      <p className="miniMeta"><span className="tag pro">Pro</span> Resep dan stok bahan</p>
      <div className="actions" role="group" aria-label="Jumlah gelas terjual">
        <Choice on={cups === 1} onClick={() => setCups(1)}>1 gelas</Choice>
        <Choice on={cups === 2} onClick={() => setCups(2)}>2 gelas</Choice>
      </div>
      <ul className="miniLines">
        <Line label="Takaran susu per gelas" value="150 ml" />
        <Line label={`Susu terpakai untuk ${cups} gelas`} value={`${cups * 150} ml`} on />
      </ul>
    </Mini>
  );
}

/* 6 · Karyawan: izin bawaan sesuai docs/ROLE_ACCESS_AND_NOTIFICATIONS.md. */
const roles = {
  pelayan: {
    label: 'Pelayan', start: 'Pesanan',
    items: ['Menu Pesanan baru dan Pesanan', 'Tambah pesanan meja dan konfirmasi pesanan QR ke tagihan meja'],
    pay: 'Tanpa akses pembayaran dan shift, pelanggan membayar di kasir',
  },
  kasir: {
    label: 'Kasir', start: 'Kasir',
    items: ['Menu Kasir, Pesanan, serta Shift dan kas', 'Konfirmasi pesanan QR dan terima pembayaran'],
    pay: 'Kontrol pembayaran tersedia',
  },
} as const;

export function KaryawanMini() {
  const [role, setRole] = useState<keyof typeof roles | null>(null);
  const r = role ? roles[role] : null;
  return (
    <Mini
      id="karyawan" title="Akses per peran" hint="Pilih peran untuk melihat apa yang muncul di akunnya."
      status={r ? `${r.label}: tampilan awal ${r.start}. ${r.pay}.` : 'Belum ada peran yang dipilih.'}
      actions={<Reset disabled={!role} onClick={() => setRole(null)} />}
    >
      <div className="actions" role="group" aria-label="Peran">
        {(Object.keys(roles) as (keyof typeof roles)[]).map((k) => (
          <Choice key={k} on={role === k} onClick={() => setRole(k)}>{roles[k].label}</Choice>
        ))}
      </div>
      {r && (
        <div className="miniRole">
          <p className="miniMeta">Tampilan awal: <strong>{r.start}</strong>{role === 'pelayan' && <span className="tag pro">Pro</span>}</p>
          <ul className="miniChecks">{r.items.map((i) => <li key={i}>{i}</li>)}</ul>
          <p className="miniMeta">{r.pay}</p>
        </div>
      )}
    </Mini>
  );
}

/* 7 · Shift: baris perhitungan muncul satu per satu seperti struk. */
const cashLines = [
  { label: 'Kas awal', value: uang(opening) },
  { label: 'Penjualan tunai', value: `+${uang(americano)}` },
  { label: 'Kas di catatan', value: uang(opening + americano) },
  { label: 'Uang yang kamu hitung', value: uang(opening + americano) },
  { label: 'Selisih', value: uang(0) },
];

export function ShiftMini() {
  const [shown, setShown] = useState(1);
  const done = shown === cashLines.length;
  return (
    <Mini
      id="shift" title="Tutup shift" hint="Tampilkan perhitungan baris demi baris."
      status={done ? 'Kasnya cocok. Selisih Rp0.' : `${shown} dari ${cashLines.length} baris tampil.`}
      actions={<>
        <Button disabled={done} onClick={() => setShown(shown + 1)}>Tampilkan baris berikutnya</Button>
        <Button variant="secondary" disabled={done} onClick={() => setShown(cashLines.length)}>Tampilkan semua</Button>
        <Reset disabled={shown === 1} onClick={() => setShown(1)} />
      </>}
    >
      <ul className="miniLines miniReceipt">
        {cashLines.slice(0, shown).map((l, i) => <Line key={l.label} label={l.label} value={l.value} on={done && i === cashLines.length - 1} />)}
      </ul>
      <p className="miniFoot">Contoh satu penjualan tunai tanpa kas masuk atau keluar lainnya.</p>
    </Mini>
  );
}

/* 8 · Laporan: satu angka, lalu dua transaksi yang membentuknya. */
export function LaporanMini() {
  const [open, setOpen] = useState(false);
  return (
    <Mini
      id="laporan" title="Penjualan · Hari ini" hint="Buka rincian untuk melihat transaksi di balik angkanya."
      status={open ? 'Dua transaksi contoh: Rp20.000 dan Rp55.000.' : 'Ringkasan hari ini tampil.'}
      actions={<>
        <Button aria-expanded={open} aria-controls="laporan-rincian" onClick={() => setOpen(!open)}>{open ? 'Tutup rincian' : 'Lihat rincian'}</Button>
        <Reset disabled={!open} onClick={() => setOpen(false)} />
      </>}
    >
      <p className="miniFigure" data-on={open || undefined}>
        <span>Penjualan</span><strong className="money">{uang(americano + kopi * 2 + roti)}</strong><span>2 transaksi</span>
      </p>
      <ul className="miniLines" id="laporan-rincian" hidden={!open}>
        <Line label="Americano · take away" value={uang(americano)} />
        <Line label="Meja 4 · 2 kopi dan 1 roti" value={uang(kopi * 2 + roti)} />
      </ul>
    </Mini>
  );
}

/* Tiga langkah dengan cuplikan asli. Kotak bernomor selalu tampil (tanpa JS, HP, gerak dikurangi);
   di layar lebar, langkah yang sedang dibaca ikut menyorot kotaknya. */
export type Shot = { src: string; width: number; height: number; alt: string; label?: string };
export type Step = { title: string; body: string; box?: { shot?: number; x: number; y: number; w: number; h: number } };

export function Steps({ id, shots, steps }: { id: string; shots: Shot[]; steps: Step[] }) {
  const { items, active } = useReadingPosition<HTMLLIElement>();

  return (
    <div className="fSteps" data-steps={id}>
      <div className="fShots" data-count={shots.length}>
        {id === 'kasir' && <><HotCup /><IcedGlass /></>}
        {shots.map((s, si) => (
          <figure key={s.src} className="fShot" data-phone={s.height > s.width || undefined}>
            {s.label && <figcaption className="fShotLabel">{s.label}</figcaption>}
            <div className="fShotFrame">
              <img src={s.src} width={s.width} height={s.height} alt={s.alt} loading="lazy" decoding="async" />
              {steps.map((st, i) => st.box && (st.box.shot ?? 0) === si && (
                <span
                  key={st.title}
                  className="fBox"
                  data-on={i === active || undefined}
                  aria-hidden="true"
                  style={{ '--x': `${st.box.x}%`, '--y': `${st.box.y}%`, '--w': `${st.box.w}%`, '--h': `${st.box.h}%` } as CSSProperties}
                >
                  <span className="fBoxNum">{i + 1}</span>
                </span>
              ))}
            </div>
          </figure>
        ))}
      </div>
      <ol className="fStepList">
        {steps.map((st, i) => (
          <li key={st.title} ref={(el) => { items.current[i] = el; }} data-index={i} data-on={i === active || undefined}>
            <span className="fStepNum" aria-hidden="true">{i + 1}</span>
            <h3>{st.title}</h3>
            <p>{st.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* Ilustrasi kecil orisinal. Dekoratif; informasi ada di teks. */
function HotCup() {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" className="miniArt">
      <path className="steam" d="M26 6c-3 4 3 6 0 10M36 6c-3 4 3 6 0 10" />
      <path className="cup" d="M14 22h32l-3 30a6 6 0 0 1-6 5H23a6 6 0 0 1-6-5z" />
      <path className="sleeve" d="M16 32h28l-1 10H17z" />
      <path className="handle" d="M46 28c8 0 8 12-1 12" />
    </svg>
  );
}

function IcedGlass() {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" className="miniArt">
      <path className="glass" d="M16 12h32l-4 44a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z" />
      <path className="milk" d="M19 30h26l-2 26a3 3 0 0 1-3 3H24a3 3 0 0 1-3-3z" />
      <rect className="ice" x="23" y="18" width="9" height="9" rx="2" />
      <rect className="ice" x="33" y="22" width="8" height="8" rx="2" />
      <path className="straw" d="M38 4l-4 20" />
    </svg>
  );
}

/** Pola QR ilustratif: tidak bisa dipindai dan tidak mengarah ke outlet mana pun. */
function QrArt() {
  const cells = [3, 5, 9, 11, 14, 16, 19, 22, 24, 27, 29, 31, 34, 36, 40, 43, 45];
  return (
    <svg viewBox="0 0 49 49" width="72" height="72" aria-hidden="true" className="miniQr">
      <rect className="qrBg" width="49" height="49" rx="4" />
      {[[4, 4], [31, 4], [4, 31]].map(([x, y]) => <rect key={`${x}${y}`} className="qrEye" x={x} y={y} width="14" height="14" rx="3" />)}
      {cells.map((c) => <rect key={c} className="qrDot" x={21 + (c % 7) * 3.4} y={8 + Math.floor(c / 7) * 5.6} width="3" height="3" rx="1" />)}
    </svg>
  );
}
