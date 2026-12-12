'use client';

import { useEffect, useRef, useState } from 'react';
import { orderTypeLabel } from '@pos/contracts';
import { Button } from '../components/design-system';
import { Modal } from './components';
import { rupiah, type Row } from './lib';
import { playNotificationTone, useApp, useData } from './page';

import styles from './all-features.module.css';

const SOUND_KEY = 'posmivo-self-order-sound';
const SEEN_KEY = 'posmivo-self-order-seen';
export const SELF_ORDER_OPEN_KEY = 'posmivo-self-order-open';
export const SELF_ORDER_OPEN_EVENT = 'posmivo:self-order-open';

/** Minta halaman Pesanan membuka detail pesanan mandiri (halaman bisa belum termuat saat dipanggil). */
function requestDetail(id: string) {
  sessionStorage.setItem(SELF_ORDER_OPEN_KEY, id);
  window.dispatchEvent(new Event(SELF_ORDER_OPEN_EVENT));
}

export function usePendingSelfOrders(): Row[] {
  const { can } = useApp();
  // Kasir dan pelayan (konfirmasi di meja) menerima pesanan mandiri.
  const { data } = useData(can('sales.create') || can('orders.create') ? '/self-orders' : '', 10_000);
  return (data?.selfOrders ?? []).filter((row: Row) => row.status === 'pending_confirmation');
}

export function SelfOrderBadge() {
  const count = usePendingSelfOrders().length;
  if (!count) return null;
  return (
    <span className="v8-tabular absolute -top-1.5 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--color-critical-action)] px-1 text-[11px] font-semibold leading-none text-[var(--vd-ink-inverse)]" aria-label={`${count} pesanan mandiri menunggu`}>
      {count > 9 ? '9+' : count}
    </span>
  );
}

/* Popup saat pesanan mandiri baru masuk. Kode yang sudah ditampilkan disimpan per sesi tab. */
export function SelfOrderAlert() {
  const { goTo } = useApp();
  const pending = usePendingSelfOrders();
  const [fresh, setFresh] = useState<Row[]>([]);
  const [sound, setSound] = useState(true);
  const shown = useRef(new Set<string>());

  const [blocked, setBlocked] = useState(true);
  const [closing, setClosing] = useState(false);
  const timer = useRef(0);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setBlocked(!!document.querySelector('[aria-label="Memuat Posmivo"], #posmivo-app[inert], dialog[open]:not(.selfOrderAlert), [role="dialog"][aria-modal="true"]:not(.selfOrderAlert)')));
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['open','aria-modal','inert']});
    check();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); clearTimeout(timer.current); };
  }, []);
  useEffect(() => setSound(localStorage.getItem(SOUND_KEY) !== 'off'), []);

  useEffect(() => {
    const seen = new Set<string>(JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? '[]'));
    const incoming = pending.filter((row) => !seen.has(String(row.id)) && !shown.current.has(String(row.id)));
    if (!incoming.length) return;
    for (const row of incoming) shown.current.add(String(row.id));
    setFresh((current) => [...incoming, ...current]);
    if (localStorage.getItem(SOUND_KEY) !== 'off') {
      try {
        playNotificationTone('order');
      } catch {}
    }
  }, [pending]);

  // Tutup otomatis bila semua pesanan di popup sudah diproses dari perangkat lain.
  const open = fresh.filter((row) => pending.some((p) => p.id === row.id));
  if (blocked || !open.length) return null;
  // Ditandai sudah dilihat hanya saat kasir menutup popup, agar muat ulang tidak menyembunyikan pesanan baru.
  const close = () => {
    const seen = new Set<string>(JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? '[]'));
    for (const row of open) seen.add(String(row.id));
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-200)));
    setClosing(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setFresh(current => current.filter(row => !seen.has(String(row.id))));
      setClosing(false);
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150);
  };
  return (
    <Modal className={`selfOrderAlert ${closing ? styles.leaving : styles.entering}`} title={open.length > 1 ? `${open.length} pesanan mandiri masuk` : 'Pesanan mandiri masuk'} subtitle="Buka detail, datangi pelanggan untuk konfirmasi, lalu pilih bayar sekarang atau nanti." onClose={close}>
      <ul className="grid gap-3">
        {open.map((row) => (
          <li key={row.id} className="grid gap-2 rounded-2xl border border-[var(--color-border-subtle)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{row.orderCode} · {row.customerName}</strong>
              <span className="v8-tabular font-semibold">{rupiah(row.grandTotal)}</span>
            </div>
            <span className="text-sm text-[var(--vd-ink-2)]">
              {row.tableNumber ? `Meja ${row.tableNumber}` : orderTypeLabel(row.orderType)} · {row.items.reduce((sum: number, item: Row) => sum + Number(item.quantity), 0)} item
            </span>
            <Button variant="secondary" className="justify-self-start" onClick={() => { close(); goTo('orders'); requestDetail(String(row.id)); }}>Lihat detail</Button>
          </li>
        ))}
      </ul>
      <label className="mt-3 flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-5"
          checked={sound}
          onChange={(event) => {
            setSound(event.target.checked);
            localStorage.setItem(SOUND_KEY, event.target.checked ? 'on' : 'off');
          }}
        />
        Bunyikan notifikasi pesanan mandiri
      </label>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={close}>Nanti</Button>
        <Button onClick={() => { close(); goTo('orders'); }}>Buka pesanan masuk</Button>
      </div>
    </Modal>
  );
}
