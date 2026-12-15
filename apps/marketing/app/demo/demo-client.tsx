'use client';

import { useEffect, useRef, useState } from 'react';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';
import { americano, load, next, opening, reset, save, steps, summary, type DemoState } from '../demo-model';
import { track } from '../events';

export function DemoClient({ free }: { free: string }) {
  const [state, setState] = useState<DemoState>({ step: 0 });
  const [ready, setReady] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // Langkah tersimpan di sessionStorage agar rotasi atau muat ulang tidak mengulang demo.
  useEffect(() => { setState(load()); setReady(true); }, []);
  useEffect(() => { if (ready) save(state); }, [state, ready]);

  const step = steps[state.step]!;
  const s = summary(state);

  const advance = () => {
    if (state.step === 0) track('demo_start', 'demo');
    const n = next(state);
    if (n.step === steps.length - 1) track('demo_complete', 'demo');
    setState(n);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const restart = () => { setState(reset()); requestAnimationFrame(() => heading.current?.focus()); };

  return (
    <div className="demoApp" data-step={state.step}>
      <div className="demoBar">
        <span className="example">Contoh</span>
        <p className="num" aria-live="polite">Langkah {state.step + 1} dari {steps.length}</p>
        <a className="demoExit" href="/">Keluar dari demo</a>
      </div>
      <ol className="demoSteps" aria-label="Langkah demo">
        {steps.map((item, i) => (
          <li key={item.title} aria-current={i === state.step ? 'step' : undefined} data-done={i < state.step || undefined}>{item.title}</li>
        ))}
      </ol>

      <div className="demoBody">
        <section className="demoGuide" aria-labelledby="demo-step-title">
          <h2 id="demo-step-title" ref={heading} tabIndex={-1}>{s.done ? 'Kasnya cocok.' : step.title}</h2>
          <p className="lead">{s.done ? `Penjualan ${uang(s.sales)}, kas akhir ${uang(s.expected)}, selisih ${uang(0)}.` : step.guide}</p>
          <div className="actions">
            {step.action ? (
              <button type="button" className="cta" onClick={advance}>{step.action}</button>
            ) : (
              <>
                <a className="cta" href={free}>Daftar Free</a>
                <button type="button" className="cta alt" onClick={restart}>Ulangi demo</button>
              </>
            )}
          </div>
        </section>

        <section className="demoScreen" aria-label="Layar kasir contoh">
          <div className="demoRow"><span>Kas awal</span><strong className="num">{state.step >= 1 ? uang(opening) : 'Belum dibuka'}</strong></div>
          <div className="demoOrder">
            <p className="tryLabel">Pesanan · Take away</p>
            {s.cart ? (
              <div className="demoItem">
                <img src="/art/americano.webp" width="64" height="64" alt="" />
                <span>1 × Americano</span>
                <strong className="num">{uang(americano)}</strong>
              </div>
            ) : <p className="tryEmpty">Belum ada pesanan.</p>}
          </div>
          <div className="demoRow"><span>Pembayaran tunai</span><strong className="num">{state.step >= 3 ? `${uang(s.sales)} · pas` : '—'}</strong></div>
          <div className="demoRow"><span>Uang di laci</span><strong className="num">{state.step >= 1 ? uang(s.expected) : '—'}</strong></div>
          {s.done && (
            <div className="demoReceipt" role="status">
              <p><strong>Shift selesai</strong></p>
              <p className="num"><span>Kas awal</span><span>{uang(opening)}</span></p>
              <p className="num"><span>Penjualan tunai</span><span>{uang(s.sales)}</span></p>
              <p className="num"><span>Kas akhir</span><span>{uang(s.counted ?? 0)}</span></p>
              <p className="num total"><span>Selisih</span><span>{uang(s.difference ?? 0)}</span></p>
            </div>
          )}
        </section>
      </div>
      <p className="demoFoot">Tanpa login, data toko, printer, atau pembayaran nyata. Semua angka hanya contoh di browser ini.</p>
    </div>
  );
}
