'use client';

import { useRef, useState } from 'react';
import { monthlyOutletPrices } from '@pos/contracts';
import { formatCurrencyIDR as uang } from '@/lib/design-system/i18n/formatters';
import { Button } from '@/components/design-system/button';
import { Checkbox, RadioGroup } from '@/components/design-system/form-controls';
import { Plans } from './plans';
import { track } from './events';
import { comparison, customHref, isSameRow, needs, proCost, recommend, type Answers, type Need, type Outlets } from './pricing-model';

type Access = { free: string; pro: string; login: string };
type Props = { access: Access };

const outletOptions = [
  { value: '1', label: '1 outlet' },
  { value: '2', label: '2 outlet' },
  { value: '3', label: '3 outlet' },
  { value: '4', label: '4+ outlet' },
];
const accountOptions = [
  { value: '2', label: '1–2 orang' },
  { value: '30', label: '3–30 orang' },
  { value: '31', label: 'Lebih dari 30 orang' },
];
const outcome = {
  custom: { title: 'Yuk, bahas kebutuhanmu', cta: 'Bahas paket Custom' },
  pro: { title: 'Pro cocok untuk usahamu', cta: 'Pilih Pro' },
  free: { title: 'Free sudah cukup untuk mulai', cta: 'Daftar Free' },
  compare: { title: 'Masih ingin membandingkan?', cta: 'Bandingkan fitur' },
} as const;

/** Seluruh halaman Harga tanpa <main>: kartu, kalkulator, rekomendasi, dan perbandingan. */
export function Pricing({ access }: Props) {
  // Satu state jawaban: kalkulator dan pertanyaan 1 membaca `outlets` yang sama.
  const [answers, setAnswers] = useState<Answers>({ needs: [] });
  const [started, setStarted] = useState(false);
  const [diffOnly, setDiffOnly] = useState(false);
  const quiz = useRef<HTMLOListElement>(null);
  const outlets = answers.outlets ?? 1;
  const cost = proCost(outlets);
  const result = recommend(answers);

  const update = (next: Answers) => {
    const after = recommend(next);
    if (after && after.plan !== result?.plan) track('recommendation_complete', after.plan);
    setAnswers(next);
  };
  const focusQuiz = () => requestAnimationFrame(() => (quiz.current?.querySelector<HTMLInputElement>('input:checked') ?? quiz.current?.querySelector('input'))?.focus());
  const resultHref = (plan: keyof typeof outcome) =>
    ({ custom: customHref(outlets), pro: access.pro, free: access.free, compare: '#perbandingan' })[plan];

  return (
    <>
      <section className="pageHero" id="paket">
        <div className="wrap">
          <div className="intro">
            <h1>Mulai gratis, tambah fitur saat kamu perlu</h1>
            <p className="lead">Sudah tahu berapa outlet yang ingin kamu kelola? Hitung biayanya di sini.</p>
          </div>
          <Plans access={access} anchors />
        </div>
      </section>

      <section className="section" id="kalkulator" data-event-category="kalkulator">
        <div className="wrap calc">
          <div className="intro left">
            <h2>Berapa biaya untuk usahamu?</h2>
            <p>Tidak ada biaya tambahan per akun selama masih dalam kuota Pro.</p>
          </div>
          <div className="calcPanel">
            <RadioGroup name="kalkulator-outlet" ariaLabel="Jumlah outlet" orientation="horizontal" variant="card"
              value={String(outlets)} options={outletOptions}
              onChange={(v) => {
                const n = Number(v) as Outlets;
                track('pricing_calculate', n === 4 ? 'custom' : 'pro');
                update({ ...answers, outlets: n });
              }} />
            <div className="calcResult" aria-live="polite" aria-atomic="true">
              {cost === null ? (
                <><p className="calcLabel">4 outlet atau lebih</p><p className="calcLine"><strong>Mari hitung sesuai kebutuhanmu</strong></p></>
              ) : (
                <><p className="calcLabel">Biaya Pro per bulan</p>
                  <p className="calcLine money">{outlets} × {uang(monthlyOutletPrices.pro)} = <strong>{uang(cost)} per bulan</strong></p></>
              )}
            </div>
            <div className="actions">
              <a className={cost === null ? 'cta' : 'cta alt'} href={customHref(outlets)}>Bahas paket Custom</a>
              {outlets === 1 && <a className="textLink" href="#rekomendasi">Cek apakah Free sudah cukup</a>}
            </div>
          </div>
        </div>
      </section>

      <section className="section warm" id="rekomendasi" data-event-category="rekomendasi">
        <div className="wrap narrowWrap">
          <div className="intro">
            <h2>Masih bingung pilih paket?</h2>
            <p className="lead">Jawab tiga pertanyaan singkat. Kami bantu pilih paket yang sesuai dengan cara kamu jualan.</p>
            {!started && (
              <div className="actions center">
                <Button size="lg" onClick={() => { setStarted(true); focusQuiz(); }}>Bantu pilih paket</Button>
                <a className="cta alt" href="#perbandingan">Langsung bandingkan</a>
              </div>
            )}
          </div>
          {started && (
            <>
              <ol className="quiz" ref={quiz}>
                <li>
                  <h3>Berapa outlet yang kamu kelola?</h3>
                  <RadioGroup name="rekomendasi-outlet" ariaLabel="Berapa outlet yang kamu kelola?" orientation="horizontal" variant="card"
                    value={String(answers.outlets ?? '')} options={outletOptions}
                    onChange={(v) => update({ ...answers, outlets: Number(v) as Outlets })} />
                </li>
                <li>
                  <h3>Berapa orang yang perlu akun di outlet dengan tim terbesar?</h3>
                  <p>Hitung pemilik juga.</p>
                  <RadioGroup name="rekomendasi-akun" ariaLabel="Berapa orang yang perlu akun di outlet dengan tim terbesar?" orientation="horizontal" variant="card"
                    value={String(answers.accounts ?? '')} options={accountOptions}
                    onChange={(v) => update({ ...answers, accounts: Number(v) })} />
                </li>
                <li>
                  <fieldset>
                    <legend><h3>Apa saja yang kamu perlukan?</h3></legend>
                    <p>Bisa pilih beberapa.</p>
                    <div className="needs">
                      {(Object.keys(needs) as Need[]).map((n) => (
                        <Checkbox key={n} label={needs[n].label} checked={answers.needs.includes(n)}
                          onChange={(on) => update({ ...answers, needs: on ? [...answers.needs, n] : answers.needs.filter((x) => x !== n) })} />
                      ))}
                    </div>
                  </fieldset>
                </li>
              </ol>
              <div className="recoResult" aria-live="polite" aria-atomic="true">
                {result && (
                  <><h3>{outcome[result.plan].title}</h3>{result.reasons.map((r) => <p key={r}>{r}</p>)}</>
                )}
              </div>
              {!result && <p className="recoHint">Jawab ketiga pertanyaan untuk melihat paket yang sesuai.</p>}
              <div className="actions">
                {result && <a className="cta" href={resultHref(result.plan)}>{outcome[result.plan].cta}</a>}
                <Button variant="secondary" onClick={focusQuiz}>Ubah jawaban</Button>
                <Button variant="tertiary" onClick={() => { setAnswers({ needs: [] }); focusQuiz(); }}>Mulai lagi</Button>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="section" id="perbandingan">
        <div className="wrap">
          <div className="intro">
            <h2>Apa saja yang kamu dapat?</h2>
          </div>
          <div className="compareTools">
            <nav aria-label="Kelompok perbandingan">
              <ul className="jump">{comparison.map((g) => <li key={g.id}><a href={`#${g.id}`}>{g.title}</a></li>)}</ul>
            </nav>
            <Checkbox label="Tampilkan perbedaan saja" checked={diffOnly} onChange={setDiffOnly} />
          </div>
          <table className="compare">
            <caption className="srOnly">Perbandingan fitur Free, Pro, dan Custom</caption>
            <thead><tr><th scope="col">Fitur</th><th scope="col">Free</th><th scope="col">Pro</th><th scope="col">Custom</th></tr></thead>
            {comparison.map((g) => {
              const rows = diffOnly ? g.rows.filter((r) => !isSameRow(r)) : g.rows;
              return rows.length === 0 ? null : (
                <tbody key={g.id} id={g.id}>
                  <tr className="group"><th scope="colgroup" colSpan={4}>{g.title}</th></tr>
                  {rows.map(([feature, ...values]) => (
                    <tr key={feature}>
                      <th scope="row">{feature}</th>
                      {values.map((v, i) => (
                        <td key={i} data-label={['Free', 'Pro', 'Custom'][i]}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </table>
          <div className="actions center compareMore">
            <a className="textLink" href="/fitur/">Lihat semua fitur</a>
          </div>
        </div>
      </section>
    </>
  );
}
