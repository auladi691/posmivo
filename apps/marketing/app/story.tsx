'use client';

import { useReadingPosition } from './reading-position';

export type Moment = {
  id: string;
  time: string;
  title: string;
  body: string;
  link: { href: string; label: string };
  art: string;
  screen: string;
  screenAlt: string;
  phone?: boolean;
  pro?: boolean;
  note?: string;
};

/**
 * Satu rangkaian tiga momen. Desktop: ilustrasi dan layar tetap terlihat (sticky) selama teks bergulir.
 * Jam bisa dipilih untuk melompat. HP dan gerak dikurangi: blok berurutan biasa tanpa kunci scroll.
 */
export function Story({ moments, label }: { moments: Moment[]; label: string }) {
  const { active, setActive, items } = useReadingPosition<HTMLElement>();
  const jump = (index: number) => {
    setActive(index);
    items.current[index]?.scrollIntoView({ block: 'center', behavior: 'instant' });
    items.current[index]?.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
  };

  const current = moments[active]!;

  return (
    <div className="story" aria-label={label} role="group">
      <div className="storyStage" aria-hidden="true">
        <div className="storyFrame" data-hour={current.time}>
          {moments.map((m, i) => (
            <img key={m.id} className="storyArt" data-on={i === active || undefined} src={m.art} srcSet={`${m.art.replace('.webp', '-760.webp')} 760w, ${m.art} 1536w`} sizes="(max-width: 1023px) 90vw, 620px" width="1536" height="1024" alt="" loading="lazy" decoding="async" />
          ))}
          <div className={current.phone ? 'storyDevice phoneDevice' : 'storyDevice'}>
            {moments.map((m, i) => (
              <img key={m.id} data-on={i === active || undefined} src={m.screen} width={m.phone ? 390 : 1280} height={m.phone ? 844 : 800} alt="" loading="lazy" decoding="async" />
            ))}
          </div>
          {current.id === 'jam-1400' && <img className="storyCustomer" loading="lazy" src="/screens/self-order.webp" width="390" height="844" alt="" />}
          {current.id === 'jam-0700' && <Drawer />}
          <span className="storyClock num">{current.time}</span>
          <span className="shopSign" key={current.time === '21.00' ? 'tutup' : 'buka'}>{current.time === '21.00' ? 'Tutup' : 'Buka'}</span>
        </div>
      </div>

      <div className="storyText">
        <nav className="clockPicker" aria-label="Pilih waktu">
          {moments.map((m, i) => (
            <button key={m.id} type="button" className="num" aria-current={i === active ? 'step' : undefined} onClick={() => jump(i)}>
              {m.time}
            </button>
          ))}
        </nav>
        {moments.map((m, i) => (
          <article
            key={m.id}
            id={m.id}
            ref={(el) => { items.current[i] = el; }}
            data-index={i}
            className="moment"
            data-on={i === active || undefined}
          >
            <p className="momentTime num">{m.time}{m.pro && <span className="tag pro">Pro</span>}</p>
            <h3 tabIndex={-1}>{m.title}</h3>
            <p>{m.body}</p>
            {m.note && <p className="momentNote">{m.note}</p>}
            <figure className="momentFigure">
              <img src={m.art} srcSet={`${m.art.replace('.webp', '-760.webp')} 760w, ${m.art} 1536w`} sizes="(max-width: 1023px) 90vw, 620px" width="1536" height="1024" alt="" loading="lazy" decoding="async" />
              {m.id === 'jam-1400' && <img className="storyCustomer" loading="lazy" src="/screens/self-order.webp" width="390" height="844" alt="Permintaan di ponsel pelanggan" />}
              {m.id === 'jam-0700' && <Drawer />}
              <span className="shopSign">{m.phone ? 'Tutup' : 'Buka'}</span>
              <img className={m.phone ? 'momentScreen phone' : 'momentScreen'} src={m.screen} width={m.phone ? 390 : 1280} height={m.phone ? 844 : 800} alt={m.screenAlt} loading="lazy" decoding="async" />
            </figure>
            <a className="textLink" href={m.link.href}>{m.link.label}</a>
          </article>
        ))}
      </div>
    </div>
  );
}

function Drawer() {
  return (
    <svg className="openingDrawer" viewBox="0 0 180 174" aria-hidden="true" stroke="var(--service-ink)" strokeWidth="3" strokeLinejoin="round">
      <path d="M10 20L136 6L165 41L39 60Z" fill="var(--service-paper)" />
      <path d="M10 20L39 60L165 41V76L39 95L10 55Z" fill="var(--service-teal)" />
      <g className="drawerContents">
        <path d="M38 66L157 49L175 94L54 112Z" fill="var(--service-ink)" />
        {[0,1,2].map(i => <g key={i} transform={`translate(${i*37} ${i*-5})`}>
          <path d="M49 71L77 67L89 100L60 105Z" fill={i === 2 ? 'var(--service-coral)' : 'var(--service-mint)'} />
          <ellipse cx="69" cy="85" rx="7" ry="9" fill="var(--service-paper)" />
        </g>)}
        <path d="M54 112L175 94V115L54 134Z" fill="var(--service-teal)" />
        <path d="M96 114L134 108" stroke="var(--service-paper)" strokeWidth="6" strokeLinecap="round" />
        <path d="M99 174L105 144Q90 134 94 121L101 113Q107 110 109 115L108 125L143 121Q150 120 149 129L143 150L134 174" fill="var(--service-ochre)" />
        <path d="M86 173L94 150L139 163L136 174" fill="var(--lavender)" />
      </g>
    </svg>
  );
}
