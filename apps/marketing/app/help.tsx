'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { whatsapp } from './site';
import { Button } from '@/components/design-system/button';
import { FormField, NativeSelect, SearchField, Textarea, TextInput } from '@/components/design-system/form-controls';
import { allFaqs, faqGroups } from './faq';
import { FaqList } from './faq-list';

const steps = [
  { id: 'outlet', title: 'Cek outlet', text: 'Pastikan nama outlet yang kamu buka sudah sesuai.', screen: 'outlet', focus: 'Nama outlet yang sedang aktif' },
  { id: 'menu', title: 'Siapkan menu', text: 'Masukkan nama produk, harga, dan pilihan yang tersedia.', screen: 'menu', focus: 'Nama dan harga produk' },
  { id: 'tim', title: 'Siapkan tim', text: 'Berikan akun sesuai peran masing-masing. Free mencakup satu kasir selain pemilik.', screen: 'karyawan', focus: 'Peran setiap karyawan' },
  { id: 'pesanan', title: 'Coba alur pesanan', text: 'Buka demo untuk berlatih tanpa mencatat transaksi di outlet.', screen: 'kasir', focus: 'Daftar menu di Kasir' },
  { id: 'shift', title: 'Saat siap berjualan', text: 'Hitung uang di laci dan catat kas awal sebelum melayani pelanggan pertama.', screen: 'shift', focus: 'Kas awal saat buka shift' },
];

const topics = [
  ...steps.map(({ id, title, text, focus }) => ({ title, text: `${text} ${focus}`, href: `/bantuan/memulai/#${id}` })),
  ...allFaqs.map(({ id, q, a }) => ({ title: q, text: a, href: `/bantuan/faq/#${id}` })),
];

function HelpHero({ title, lead, art, children }: { title: string; lead: string; art: string; children: ReactNode }) {
  return (
    <header className="pageHero warm">
      <div className="wrap helpHero">
        <div className="intro left">
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
          {children}
        </div>
        <img src={`/art/${art}.webp`} width="720" height="480" alt="" />
      </div>
    </header>
  );
}

export function Help() {
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase().split(/\s+/);
  const results = topics.filter(({ title, text }) => {
    const content = `${title} ${text}`.toLowerCase();
    return words.every((word) => content.includes(word));
  });
  return (
    <>
      <HelpHero title="Apa yang ingin kamu lakukan?" lead="Cari panduan untuk menyiapkan outlet, menerima pesanan, atau mengecek hasil jualan." art="bantuan">
        <search className="helpSearch">
          <SearchField ariaLabel="Cari panduan" placeholder="Coba cari ‘buka shift’" value={query} onChange={setQuery} />
        </search>
        <nav className="helpQuick" aria-label="Tautan cepat">
          <a href="/bantuan/memulai/#outlet">Mulai jualan</a>
          <a href="/bantuan/memulai/#tim">Atur tim</a>
          <a href="/bantuan/faq/#nomor-meja">Terima pesanan QR</a>
          <a href="/bantuan/faq/#biaya-dua-outlet">Cek paket</a>
        </nav>
      </HelpHero>
      <section className="section tight narrow helpTopics">
        <h2>{results.length ? 'Panduan dan pertanyaan umum' : 'Panduan belum ditemukan'}</h2>
        <p className="srOnly" role="status">{query.trim() ? `${results.length} hasil pencarian` : ''}</p>
        {results.length ? (
          <ul>{results.map(({ href, title }) => <li key={href}><a className="textLink" href={href}>{title}</a></li>)}</ul>
        ) : <p>Coba kata yang lebih singkat atau hubungi kami.</p>}
        <div className="actions">
          {!results.length && <Button variant="secondary" onClick={() => { setQuery(''); document.querySelector<HTMLInputElement>('.helpSearch input')?.focus(); }}>Hapus pencarian</Button>}
          <a className="cta alt" href="/hubungi-kami/">Hubungi kami</a>
        </div>
      </section>
    </>
  );
}

type Section = { id: string; title: string };

function Contents({ sections, label }: { sections: Section[]; label: string }) {
  const [current, setCurrent] = useState(sections[0]?.id);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const sectionsOnPage = sections.map(({ id }) => document.getElementById(id));
    function update() {
      const line = Math.max(180, window.innerHeight * 0.3);
      const active = sectionsOnPage.findLast((item) => item && item.getBoundingClientRect().top <= line);
      setCurrent(active?.id ?? sections[0]?.id);
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [sections]);

  const list = <ol>{sections.map(({ id, title }, index) => (
    <li key={id}>
      <a href={`#${id}`} aria-current={id === current ? 'location' : undefined} onClick={() => {
        if (menu.current) menu.current.open = false;
        document.getElementById(id)?.focus({ preventScroll: true });
      }}><span>{index + 1}.</span> {title}</a>
    </li>
  ))}</ol>;
  return (
    <nav className="helpContents" aria-label={label}>
      {list}
      <details ref={menu} onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}>
        <summary>{label}</summary>
        {list}
      </details>
    </nav>
  );
}

export function Guide({ login }: { login: string }) {
  return (
    <>
      <header className="pageHero">
        <div className="narrow intro">
          <h1>Siapkan outlet pertamamu</h1>
          <p className="lead">Mulai dari satu menu yang sering dipesan. Kamu bisa menambahkan menu lainnya setelah itu.</p>
        </div>
      </header>
      <div className="wrap section tight helpReading">
        <Contents sections={steps} label="Lihat langkah" />
        <div className="helpSteps">
          {steps.map(({ id, title, text, screen, focus }, index) => (
            <section key={id} aria-labelledby={id}>
              <h2 tabIndex={-1} id={id}>{index + 1}. {title}</h2>
              <p className="lead">{text}</p>
              <figure>
                <img src={`/screens/${screen}.webp`} width="1280" height="800" loading={index ? 'lazy' : 'eager'} alt={`Tampilan ${title.toLowerCase()} di Posmivo`} />
                <figcaption>Contoh · {focus}</figcaption>
              </figure>
              {id === 'pesanan' && <a href="/demo/" className="cta">Coba satu shift</a>}
              {id === 'shift' && <a href={login} className="cta">Masuk ke Posmivo</a>}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

export function FAQ() {
  return (
    <>
      <header className="pageHero"><div className="intro narrow"><h1>Yang sering ditanyakan sebelum mulai jualan</h1></div></header>
      <div className="section tight narrow helpGroups">
        {faqGroups.map((group) => (
          <section key={group.title}>
            <h2>{group.title}</h2>
            <FaqList items={group.items} />
          </section>
        ))}
        <div className="actions"><a href="/bantuan/" className="cta alt">Cari panduan</a><a href="/hubungi-kami/" className="textLink">Hubungi kami</a></div>
      </div>
    </>
  );
}



function Consultation() {
  const [ready, setReady] = useState(false);
  const [outlet, setOutlet] = useState('1');
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const preview = useRef<HTMLHeadingElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  const business = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setReady(true);
    const count = new URLSearchParams(location.search).get('outlet');
    if (count && /^[1-4]$/.test(count)) setOutlet(count);
  }, []);
  useEffect(() => {
    if (draft) preview.current?.focus();
  }, [draft]);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? '').trim();
    const count = outlet === '4' ? '4 atau lebih' : outlet;
    setNotice('');
    setDraft(`Halo tim Posmivo, saya ingin membahas paket Custom untuk ${read('usaha')}. Kami menjalankan ${read('jenis')} dengan ${count} outlet. Kami perlu bantuan untuk ${read('kebutuhan').replace(/\.$/, '')}.`);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setNotice('Pesan disalin.');
    } catch {
      if (message.current) window.getSelection()?.selectAllChildren(message.current);
      setNotice('Pesan belum tersalin. Pilih teks pesan lalu salin secara manual.');
    }
  }

  return (
    <section aria-labelledby="custom">
      <h2 id="custom" tabIndex={-1}>Konsultasi Custom</h2>
      <p>Isi formulir ini untuk menyiapkan draf di browser. Jangan cantumkan PIN, kata sandi, atau data pelanggan.</p>
      <noscript>Aktifkan JavaScript untuk meninjau draf atau gunakan tautan bantuan WhatsApp.</noscript>
      <form method="dialog" autoComplete="off" onSubmit={review} onChange={() => setDraft('')} onInput={({ target }) => {
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
          target.setCustomValidity(target.value && !target.value.trim() ? 'Isi kolom ini.' : '');
        }
      }}>
        <fieldset disabled={!ready}>
          <FormField label="Nama usaha" required><TextInput id="nama-usaha" name="usaha" ref={business} maxLength={80} /></FormField>
          <FormField label="Jenis usaha" required><TextInput id="jenis-usaha" name="jenis" maxLength={60} placeholder="Contoh: kedai kopi" /></FormField>
          <FormField label="Jumlah outlet" required>
            <NativeSelect id="jumlah-outlet" value={outlet} onChange={(event) => setOutlet(event.target.value)}>
              <option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4+</option>
            </NativeSelect>
          </FormField>
          <FormField label="Apa yang ingin kamu kelola?" required>
            <Textarea id="kebutuhan" name="kebutuhan" rows={4} maxLength={500} placeholder="Contoh: mengatur akses tim di tiap outlet" />
          </FormField>
          {!draft && <Button type="submit" size="lg">Tinjau pesan</Button>}
        </fieldset>
      </form>
      {draft && (
        <section id="tinjauan-pesan" className="helpReview">
          <h3 ref={preview} tabIndex={-1}>Draf pesan</h3>
          <p ref={message}>{draft}</p>
          <p>WhatsApp akan terbuka dengan draf pesan. Kamu bisa mengubahnya sebelum mengirim.</p>
          <div className="actions">
            <a className="cta" data-custom-contact="" href={`${whatsapp}?text=${encodeURIComponent(draft)}`} target="_blank" rel="noopener noreferrer">Lanjut ke WhatsApp</a>
            <Button variant="secondary" onClick={copy}>Salin pesan</Button>
            <Button variant="link" onClick={() => { setDraft(''); business.current?.focus(); }}>Ubah pesan</Button>
          </div>
          <p role="status">{notice}</p>
        </section>
      )}
      <noscript>Aktifkan JavaScript untuk meninjau pesan, atau hubungi kami lewat WhatsApp.</noscript>
    </section>
  );
}

export function Contact() {
  return (
    <>
      <HelpHero title="Apa yang ingin kamu bahas?" lead="Pilih topiknya supaya kami bisa memahami kebutuhanmu." art="kontak">
        <nav className="actions" aria-label="Topik">
          <a className="cta alt" href="#bantuan-penggunaan">Bantuan penggunaan</a>
          <a className="cta" href="#custom">Konsultasi Custom</a>
        </nav>
      </HelpHero>
      <div className="wrap section tight helpContact">
        <section aria-labelledby="bantuan-penggunaan">
          <h2 id="bantuan-penggunaan" tabIndex={-1}>Bantuan penggunaan</h2>
          <p>Di Free, kamu bisa mengikuti panduan mandiri. Pro juga menyediakan bantuan lewat chat pada jam kerja. Untuk Custom, cek bantuan yang disepakati dalam kontrak.</p>
          <div className="actions"><a className="cta soft" href="/bantuan/">Cari panduan</a><a className="textLink" href="/harga/">Cek paket</a></div>
          <p>Jangan kirim PIN, kata sandi, atau data pelanggan.</p>
          <a className="textLink" href={whatsapp} target="_blank" rel="noopener noreferrer">Chat di WhatsApp</a>
        </section>
        <Consultation />
      </div>
    </>
  );
}

function policySections(titles: string[]) {
  return titles.map((title) => ({ title, id: title.toLowerCase().replaceAll(' ', '-') }));
}
const privacy = policySections(['Data akun', 'Data outlet dan pelanggan', 'Demo', 'WhatsApp', 'Analitik', 'Penyimpanan', 'Hak pengguna', 'Kontak']);
const terms = policySections(['Tanggung jawab akun', 'Akses tim', 'Tagihan', 'Perubahan paket', 'Penghentian layanan', 'Data', 'Kontak']);

function Policy({ title, lead, sections }: { title: string; lead: string; sections: Section[] }) {
  return (
    <article className="wrap helpPolicy">
      <header className="intro left">
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        <p className="helpDraft"><strong>Belum siap terbit.</strong> Dokumen ini baru berupa kerangka. Naskah resmi dan tanggal berlaku belum disahkan.</p>
      </header>
      <div className="helpReading">
        <Contents sections={sections} label="Daftar isi" />
        <div>{sections.map(({ id, title }, index) => (
          <section key={id}>
            <h2 id={id} tabIndex={-1}>{index + 1}. {title}</h2>
            <p>Menunggu naskah resmi.</p>
            {id === 'kontak' && <a className="textLink" href="/hubungi-kami/">Hubungi kami</a>}
          </section>
        ))}</div>
      </div>
    </article>
  );
}

export function Privacy() {
  return <Policy title="Kebijakan privasi" lead="Pelajari bagaimana data kamu digunakan saat mengunjungi website dan memakai Posmivo." sections={privacy} />;
}

export function Terms() {
  return <Policy title="Syarat dan ketentuan" lead="Baca ketentuan penggunaan akun, paket, dan layanan Posmivo." sections={terms} />;
}
